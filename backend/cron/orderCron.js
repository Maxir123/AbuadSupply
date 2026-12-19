const cron = require('node-cron');
const axios = require('axios');
const Order = require('../models/orderModel');
const Product = require('../models/productModel');
const Sale = require('../models/saleModel');

/**
 * Verify a Paystack reference directly so we never auto-cancel an order that
 * was charged but whose webhook hasn't landed yet (e.g. network drop between
 * Paystack confirming and our server processing).
 *
 * Returns true  → Paystack says the charge succeeded; DO NOT cancel.
 * Returns false → not paid (or no reference on file); safe to cancel.
 */
async function isActuallyPaidOnPaystack(order) {
  const ref = order.paymentReference || order.paymentInfo?.reference;
  if (!ref) return false;
  try {
    const resp = await axios.get(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(ref)}`,
      {
        headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` },
        timeout: 8000,
      }
    );
    return resp.data?.data?.status === 'success';
  } catch (err) {
    console.warn(`[OrderCron] Paystack verify failed for ref ${ref} — skipping cancel:`, err.message);
    return true;
  }
}

/**
 * Auto-cancel stale payment_pending orders.
 *
 * Window: 90 minutes (Paystack's own retry window is ~30 min; using 90 min
 * gives the webhook ample time to land before we touch the order).
 *
 * Safety gate: before cancelling, verify with Paystack that the charge did NOT
 * succeed.  If Paystack says it was paid, we skip the cancel and log a warning
 * so operations can investigate the missing webhook.
 */
cron.schedule('*/15 * * * *', async () => {
  try {
    // 90-minute window — intentionally wider than Paystack's retry cycle.
    const ninetyMinutesAgo = new Date(Date.now() - 90 * 60 * 1000);

    const staleOrders = await Order.find({
      status: 'payment_pending',
      createdAt: { $lt: ninetyMinutesAgo }
    });

    if (staleOrders.length === 0) return;
    console.log(`[OrderCron] Found ${staleOrders.length} stale payment_pending orders. Checking with Paystack before cancelling…`);

    for (const order of staleOrders) {
      // ── Safety gate: confirm Paystack didn't charge this customer ───────────
      const paidOnPaystack = await isActuallyPaidOnPaystack(order);
      if (paidOnPaystack) {
        // Charge succeeded but webhook hasn't processed yet (or was lost).
        // Flag the order for the reconciliation cron rather than cancelling it.
        console.warn(
          `[OrderCron] ⚠️  Order ${order._id} (ref: ${order.paymentReference}) is ` +
          `payment_pending but Paystack says PAID — skipping auto-cancel. ` +
          `This should be caught by the reconciliation cron.`
        );
        order.statusHistory = order.statusHistory || [];
        order.statusHistory.push({
          status: 'payment_pending',
          timestamp: new Date(),
          note: '[OrderCron] Paystack says paid but order still payment_pending — possible lost webhook. Skipped auto-cancel.'
        });
        await order.save();
        continue;
      }

      // ── Safe to cancel — restore stock (including variant stock) ──────────
      for (const item of order.items) {
        if (item.variantSku) {
          await Product.updateOne(
            { _id: item.productId, 'variants.sku': item.variantSku },
            { $inc: { 'variants.$.quantity': item.quantity } }
          );
        }

        let updatedProduct = await Product.findByIdAndUpdate(
          item.productId,
          {
            $inc: {
              stock: item.quantity,
              totalSales: -item.quantity,
              totalRevenue: -(item.price * item.quantity),
            },
          },
          { new: true }
        );

        if (!updatedProduct) {
          await Sale.findByIdAndUpdate(
            item.productId,
            { $inc: { stock: item.quantity } },
            { new: true }
          );
        }
      }

      order.status = 'cancelled';
      order.parentStatus = 'cancelled';

      if (order.subOrders && order.subOrders.length > 0) {
        order.subOrders.forEach(sub => {
          sub.status = 'cancelled';
          sub.statusHistory.push({
            status: 'cancelled',
            changedByModel: 'System',
            timestamp: new Date(),
            note: 'Auto-cancelled: Paystack confirmed no charge, payment timeout exceeded (90 min).'
          });
        });
      }

      order.statusHistory = order.statusHistory || [];
      order.statusHistory.push({
        status: 'cancelled',
        timestamp: new Date(),
        note: 'Auto-cancelled: Paystack confirmed no charge, payment timeout exceeded (90 min).'
      });

      await order.save();
      console.log(`[OrderCron] Auto-cancelled order ${order._id} (no charge on Paystack)`);
    }
  } catch (error) {
    console.error('[OrderCron] Error auto-cancelling stale orders:', error);
  }
});

console.log('[Cron] Order cron jobs initialized.');
