/**
 * paystackReconciliation.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Safety-net cron that catches payments confirmed on Paystack's side that have
 * no corresponding fulfilled Order in the database.
 *
 * Runs every 4 hours.  Looks back at the last 24 hours of successful Paystack
 * charges, then cross-references each reference against our Order collection.
 *
 * Outcomes per charge:
 *   ✅  Order exists and is paid           → skip (all good)
 *   ⚠️  Order is payment_pending/cancelled  → attempt auto-recovery
 *   ❌  No order found at all               → create a FailedWebhook record and log
 *
 * Auto-recovery reuses the same logic as the handleWebhook charge.success
 * branch so the behaviour is consistent.
 */

const cron = require('node-cron');
const axios = require('axios');
const Order = require('../models/orderModel');
const FailedWebhook = require('../models/failedWebhookModel');
const Notification = require('../models/notificationModel');
const Vendor = require('../models/vendorModel');

// ── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Fetch a page of successful Paystack transactions.
 * @param {number} page   – 1-indexed
 * @param {number} perPage
 * @param {string} from   – ISO date string (lower bound)
 */
async function fetchPaystackTransactions(page = 1, perPage = 100, from) {
  const params = new URLSearchParams({
    status: 'success',
    perPage: String(perPage),
    page: String(page),
  });
  if (from) params.set('from', from);

  const resp = await axios.get(
    `https://api.paystack.co/transaction?${params.toString()}`,
    {
      headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` },
      timeout: 15000,
    }
  );
  return resp.data; // { status, data: [...], meta: { total, skipped, perPage, page, pageCount } }
}

/**
 * Attempt to recover a charge.success event that the webhook missed.
 * This mirrors the handleWebhook charge.success order path and ensures
 * the order is resurrected, paid, and vendors notified.
 */
async function recoverOrphanedOrder(order, paystackTx, reference) {
  const VendorNotification = require('../models/vendorNotificationModel');
  const { processOrderPaymentCommission } = require('../services/commissionService');

  if (paystackTx.currency !== 'NGN') {
    console.error(`[Reconciliation] Currency mismatch for ref ${reference}: ${paystackTx.currency}`);
    return;
  }
  const paidKobo = Number(paystackTx.amount || 0);
  if (paidKobo < Math.round(Number(order.totalPrice || 0))) {
    console.error(
      `[Reconciliation] Underpayment for order ${order._id}: expected ${order.totalPrice} kobo, got ${paidKobo} kobo`
    );
    return;
  }

  // Atomic lock: only one worker/webhook can flip paymentStatus to 'paid'
  const lockedOrder = await Order.findOneAndUpdate(
    { _id: order._id, paymentStatus: { $ne: 'paid' } },
    {
      $set: {
        paymentStatus: 'paid',
        parentStatus: 'in_fulfillment',
        isPaid: true,
        paidAt: new Date(),
        paymentReference: reference,
        status: 'pending',
        'paymentInfo.transactionId': paystackTx.id,
        'paymentInfo.status': 'Completed',
        'paymentInfo.method': 'paystack',
        'paymentInfo.reference': reference,
        'paymentInfo.paidAmount': paidKobo,
        'paymentInfo.paidAt': new Date(),
      },
    },
    { new: true }
  );

  if (!lockedOrder) return;

  const wasCancelled = ['cancelled', 'payment_pending'].includes(order.status);
  lockedOrder.statusHistory = lockedOrder.statusHistory || [];
  lockedOrder.statusHistory.push({
    status: 'paid',
    timestamp: new Date(),
    note: `[Reconciliation] Payment confirmed via Paystack. Ref: ${reference}` +
      (wasCancelled ? ` — order was "${order.status}" before recovery.` : ''),
  });

  if (lockedOrder.subOrders && lockedOrder.subOrders.length > 0) {
    for (const sub of lockedOrder.subOrders) {
      if (sub.status !== 'pending_acceptance') {
        sub.status = 'pending_acceptance';
        sub.statusHistory.push({
          status: 'pending_acceptance',
          timestamp: new Date(),
          note: '[Reconciliation] Order recovered — awaiting vendor acceptance.',
        });
        await VendorNotification.create({
          vendor: sub.vendorId,
          type: 'new_order',
          message: `Recovered order: you have a new sub-order with ${sub.items.length} item(s)!`,
        }).catch((err) => console.error('[Reconciliation] VendorNotification error:', err.message));
      }
    }
  }

  await Notification.create({
    type: 'new_order',
    message: `[Reconciliation] Recovered paid order #${lockedOrder.orderNumber} with ${lockedOrder.items.length} item(s)!`,
    relatedEntityId: lockedOrder._id,
    relatedEntityType: 'order',
  }).catch((err) => console.error('[Reconciliation] Admin notification error:', err.message));

  await lockedOrder.save();

  await processOrderPaymentCommission(lockedOrder).catch((err) =>
    console.error('[Reconciliation] Commission processing error:', err.message)
  );

  // Confirmation email — atomic idempotency guard
  const emailFlagResult = await Order.findOneAndUpdate(
    { _id: lockedOrder._id, confirmationEmailSent: { $ne: true } },
    { $set: { confirmationEmailSent: true } },
    { new: false }
  );
  if (emailFlagResult) {
    const { sendOrderConfirmationEmails } = require('../utils/orderEmailHelper');
    sendOrderConfirmationEmails(lockedOrder._id).catch(err =>
      console.error('[Reconciliation] Email error:', err.message)
    );
  }

  console.log(`[Reconciliation] Recovered order ${lockedOrder._id} (was: ${order.status}, ref: ${reference})`);
}

// ── Main reconciliation job ───────────────────────────────────────────────────

async function runReconciliation() {
  console.log('[Reconciliation] Starting Paystack charge reconciliation…');

  // Look back 24 h to catch any webhook that was delayed or lost
  const from = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  let page = 1;
  let totalChecked = 0;
  let orphanCount = 0;
  let recoveredCount = 0;

  try {
    while (true) {
      const result = await fetchPaystackTransactions(page, 100, from);
      if (!result.status || !Array.isArray(result.data) || result.data.length === 0) break;

      for (const tx of result.data) {
        try {
          const reference = tx.reference;
          const metadata = tx.metadata || {};
          const { orderId, type: payType, paymentType } = metadata;

          if (paymentType === 'product_boost') continue;
          if (!orderId && payType !== 'customer_order') continue;

          totalChecked++;

          let order = null;
          if (orderId) {
            order = await Order.findById(orderId);
          }
          if (!order) {
            order = await Order.findOne({ paymentReference: reference });
          }

          if (!order) {
            orphanCount++;
            console.error(
              `[Reconciliation] ORPHAN — Paystack ref ${reference} (₦${tx.amount / 100}) ` +
              `has no matching Order. orderId in metadata: "${orderId}".`
            );
            const existingFlag = await FailedWebhook.findOne({
              'payload.data.reference': reference,
              event: 'charge.success'
            });
            if (!existingFlag) {
              await FailedWebhook.create({
                event: 'charge.success',
                payload: { data: tx },
                error: `[Reconciliation] Orphaned payment — no Order found for ref "${reference}", orderId "${orderId}". Needs manual review.`,
              });
            }
            continue;
          }

          if (order.paymentStatus === 'paid') {
            continue;
          }

          orphanCount++;
          recoveredCount++;
          console.warn(
            `[Reconciliation] Order ${order._id} (status: ${order.status}, paymentStatus: ${order.paymentStatus}) ` +
            `matched Paystack ref ${reference} (₦${tx.amount / 100}) — initiating recovery.`
          );
          await recoverOrphanedOrder(order, tx, reference);
        } catch (txErr) {
          console.error(`[Reconciliation] Error processing charge ${tx?.reference}:`, txErr.message);
        }
      }

      // Check if there are more pages
      const meta = result.meta || {};
      if (page >= (meta.pageCount || 1)) break;
      page++;
    }
  } catch (err) {
    console.error('[Reconciliation] Fatal error during reconciliation run:', err.message);
  }

  console.log(
    `[Reconciliation] Done. Checked ${totalChecked} order-related charges. ` +
    `Orphans/mismatches: ${orphanCount}. Recovered: ${recoveredCount}.`
  );
}

// ── Schedule: every 4 hours ───────────────────────────────────────────────────
cron.schedule('0 */4 * * *', () => {
  runReconciliation().catch(err =>
    console.error('[Reconciliation] Uncaught error in scheduled run:', err)
  );
});

// Export for one-off manual runs: `node -e "require('./cron/paystackReconciliation')" `
// or call it from a management script.
module.exports = { runReconciliation };

console.log('[Cron] Paystack reconciliation cron initialized (runs every 4 hours).');
