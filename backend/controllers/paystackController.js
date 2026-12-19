// backend/controllers/paystackController.js
const expressAsyncHandler = require('express-async-handler');
const mongoose = require('mongoose');
const axios = require('axios');
const orderModel = require('../models/orderModel');
const Vendor = require('../models/vendorModel');
const VendorPayment = require('../models/vendorPaymentModel');
const Notification = require('../models/notificationModel');
const WebhookEvent = require('../models/webhookEventModel');
const paystackBankService = require('../services/paystackBankService');
const { verifyPaystackHmac } = require('../utils/security');
const { assertIntegerKobo, formatNairaFromKobo } = require('../core/money');
const { logAuditSafe } = require('../core/audit');
const {
  sendRegistrationPaymentEmails,
  sendSubscriptionPaymentEmails,
  sendBoostPaymentEmails,
} = require('../utils/vendorEmailHelper');

// Initialize Paystack transaction — server ALWAYS derives amount from DB Order
exports.initializePayment = expressAsyncHandler(async (req, res) => {
  const { orderId } = req.body;
  if (!orderId || !mongoose.isValidObjectId(orderId)) {
    return res.status(400).json({ success: false, error: 'Valid orderId is required' });
  }

  const order = await orderModel.findOne({ _id: orderId, user: req.user._id });
  if (!order) {
    return res.status(404).json({ success: false, error: 'Order not found' });
  }
  if (order.isPaid || order.paymentStatus === 'paid') {
    return res.status(400).json({ success: false, error: 'Order is already paid' });
  }

  const amountKobo = Math.round(Number(order.totalPrice));
  assertIntegerKobo(amountKobo, 'order.totalPrice');
  if (amountKobo <= 0) {
    return res.status(400).json({ success: false, error: 'Order payable amount must be positive' });
  }

  const email = req.user.email;
  if (!email) {
    return res.status(400).json({ success: false, error: 'User email is required for payment' });
  }

  try {
    const response = await axios.post(
      'https://api.paystack.co/transaction/initialize',
      {
        email,
        amount: amountKobo,
        currency: 'NGN',
        metadata: {
          orderId: order._id.toString(),
          userId: req.user._id.toString(),
          type: 'customer_order',
        },
      },
      {
        headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` },
        timeout: 15000,
      }
    );

    if (response.data?.data?.reference) {
      order.paymentReference = response.data.data.reference;
      await order.save();
    }

    res.json(response.data);
  } catch (err) {
    console.error('Paystack initialize error:', err.response?.data || err.message);
    res.status(500).json({ error: 'Failed to initialize payment' });
  }
});

// Handle Payment Callback (After vendor completes payment on Paystack redirect)
exports.handlePaymentCallback = expressAsyncHandler(async (req, res) => {
  let finalVendorId = null;
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
  try {
    const { reference, vendorId } = req.query;
    if (!reference) {
      return res.status(400).json({ error: 'Payment reference is required' });
    }

    const response = await axios.get(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      {
        headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` },
        timeout: 15000,
      }
    );

    const paymentData = response.data.data;
    if (paymentData.status !== 'success' || paymentData.currency !== 'NGN') {
      return res.redirect(`${frontendUrl}/vendor/dashboard?payment=failed&message=Payment+verification+failed`);
    }

    const { vendorId: metadataVendorId, type } = paymentData.metadata || {};
    finalVendorId = metadataVendorId || vendorId;

    if (!finalVendorId || !mongoose.isValidObjectId(finalVendorId)) {
      return res.redirect(`${frontendUrl}/vendor/dashboard?payment=failed&message=Vendor+ID+not+found`);
    }

    const vendor = await Vendor.findById(finalVendorId);
    if (!vendor) {
      return res.redirect(`${frontendUrl}/vendor/dashboard?payment=failed&message=Vendor+not+found`);
    }

    const amountKobo = Number(paymentData.amount);
    let vendorPayment = await VendorPayment.findOne({ paystackReference: reference });

    if (!vendorPayment) {
      vendorPayment = await VendorPayment.create({
        vendor: finalVendorId,
        type: type || 'registration_fee',
        amount: amountKobo,
        currency: paymentData.currency,
        paystackReference: reference,
        paymentStatus: 'completed',
        approvalStatus: 'pending',
        paystackResponse: paymentData,
        metadata: {
          vendorEmail: vendor.email,
          vendorName: vendor.name,
          paymentCycle: type === 'subscription' ? 'renewal' : 'registration',
        },
      });

      if (type === 'registration_fee') {
        await sendRegistrationPaymentEmails(vendor.email, vendor.name, amountKobo / 100).catch(() => {});
      } else {
        const VendorSubscription = require('../models/vendorSubscriptionModel');
        const vendorSub = await VendorSubscription.findOne({ vendor: finalVendorId }).populate('plan', 'name').lean();
        await sendSubscriptionPaymentEmails(
          vendor.email,
          vendor.name,
          vendorSub?.plan?.name || 'Subscription',
          amountKobo / 100
        ).catch(() => {});
      }
    } else {
      const wasPending = vendorPayment.paymentStatus !== 'completed';
      vendorPayment.paymentStatus = 'completed';
      vendorPayment.paystackResponse = paymentData;
      await vendorPayment.save();

      if (wasPending) {
        if (type === 'registration_fee') {
          await sendRegistrationPaymentEmails(vendor.email, vendor.name, amountKobo / 100).catch(() => {});
        } else {
          const VendorSubscription = require('../models/vendorSubscriptionModel');
          const vendorSub = await VendorSubscription.findOne({ vendor: finalVendorId }).populate('plan', 'name').lean();
          await sendSubscriptionPaymentEmails(
            vendor.email,
            vendor.name,
            vendorSub?.plan?.name || 'Subscription',
            amountKobo / 100
          ).catch(() => {});
        }
      }
    }

    if (type === 'registration_fee' || !type) {
      await Vendor.findByIdAndUpdate(
        finalVendorId,
        { registrationFeePaid: true, paystackReference: reference },
        { new: true, runValidators: false }
      );
    }

    await Notification.create({
      type: 'new_vendor',
      message: `Vendor ${vendor.name} (${vendor.email}) paid ${type === 'subscription' ? 'subscription' : 'registration fee'}. Awaiting approval.`,
    });

    return res.redirect(
      `${frontendUrl}/vendor/dashboard/${finalVendorId}?payment=success&message=Payment+verified+successfully.+Your+account+is+under+review.&reference=${encodeURIComponent(reference)}`
    );
  } catch (error) {
    console.error('Payment callback error:', error.message);
    const redirectId = finalVendorId || '';
    return res.redirect(
      `${frontendUrl}/vendor/dashboard${redirectId ? '/' + redirectId : ''}?payment=error&message=${encodeURIComponent(error.message)}`
    );
  }
});

// Verify Vendor Payment (Authenticated ownership check + kobo)
exports.verifyVendorPayment = expressAsyncHandler(async (req, res) => {
  try {
    const { reference } = req.query;
    if (!reference) {
      return res.status(400).json({ error: 'Payment reference is required' });
    }

    const response = await axios.get(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      {
        headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` },
        timeout: 15000,
      }
    );

    const paymentData = response.data.data;
    if (paymentData.status !== 'success' || paymentData.currency !== 'NGN') {
      return res.status(400).json({ error: 'Payment verification failed' });
    }

    const { vendorId, type } = paymentData.metadata || {};
    if (!vendorId || !mongoose.isValidObjectId(vendorId)) {
      return res.status(400).json({ error: 'Vendor ID missing in payment metadata' });
    }

    const vendor = await Vendor.findById(vendorId);
    if (!vendor) {
      return res.status(404).json({ error: 'Vendor not found' });
    }

    const isOwner =
      (req.vendor && req.vendor._id.toString() === vendor._id.toString()) ||
      (req.user &&
        ((vendor.clerkUserId && req.user.clerkUserId === vendor.clerkUserId) ||
          (vendor.email && req.user.email && vendor.email.toLowerCase() === req.user.email.toLowerCase())));

    if (!isOwner && !req.admin) {
      return res.status(403).json({ error: 'Forbidden: payment reference does not belong to your vendor account' });
    }

    const amountKobo = Number(paymentData.amount);
    let vendorPayment = await VendorPayment.findOne({ paystackReference: reference });

    if (!vendorPayment) {
      vendorPayment = await VendorPayment.create({
        vendor: vendorId,
        type: type || 'registration_fee',
        amount: amountKobo,
        currency: paymentData.currency,
        paystackReference: reference,
        paymentStatus: 'completed',
        approvalStatus: 'pending',
        paystackResponse: paymentData,
        metadata: {
          vendorEmail: vendor.email,
          vendorName: vendor.name,
          paymentCycle: type === 'subscription' ? 'renewal' : 'registration',
        },
      });
      if (type === 'registration_fee') {
        await sendRegistrationPaymentEmails(vendor.email, vendor.name, amountKobo / 100).catch(() => {});
      } else {
        const VendorSubscription = require('../models/vendorSubscriptionModel');
        const vendorSub = await VendorSubscription.findOne({ vendor: vendorId }).populate('plan', 'name').lean();
        await sendSubscriptionPaymentEmails(
          vendor.email,
          vendor.name,
          vendorSub?.plan?.name || 'Subscription',
          amountKobo / 100
        ).catch(() => {});
      }
    } else {
      vendorPayment.paymentStatus = 'completed';
      vendorPayment.paystackResponse = paymentData;
      await vendorPayment.save();
    }

    if (type === 'registration_fee') {
      await Vendor.findByIdAndUpdate(
        vendorId,
        { registrationFeePaid: true, paystackReference: reference },
        { new: true, runValidators: false }
      );
    }

    await Notification.create({
      type: 'new_vendor',
      message: `Vendor ${vendor.name} (${vendor.email}) paid ${type === 'registration_fee' ? 'registration fee' : 'subscription'}. Awaiting approval.`,
    });

    res.status(200).json({
      success: true,
      message: 'Payment verified successfully. Awaiting admin approval.',
      vendorPayment,
    });
  } catch (error) {
    console.error('Payment verification error:', error.message);
    res.status(500).json({ error: 'Payment verification failed', details: error.message });
  }
});

// Shared idempotent order payment completion logic
async function markOrderPaidAtomic({ order, reference, transactionId, paidKobo, sourceLabel }) {
  const VendorNotification = require('../models/vendorNotificationModel');
  const { processOrderPaymentCommission } = require('../services/commissionService');

  if (paidKobo < Math.round(Number(order.totalPrice || 0))) {
    throw new Error(`Underpayment: expected ${order.totalPrice} kobo, got ${paidKobo} kobo`);
  }

  const wasCancelled = ['cancelled', 'payment_pending'].includes(order.status);
  const locked = await orderModel.findOneAndUpdate(
    { _id: order._id, paymentStatus: { $ne: 'paid' } },
    {
      $set: {
        paymentStatus: 'paid',
        parentStatus: 'in_fulfillment',
        isPaid: true,
        paidAt: new Date(),
        paymentReference: reference,
        status: 'pending',
        'paymentInfo.transactionId': transactionId,
        'paymentInfo.status': 'Completed',
        'paymentInfo.method': 'paystack',
        'paymentInfo.reference': reference,
        'paymentInfo.paidAmount': paidKobo,
        'paymentInfo.paidAt': new Date(),
      },
    },
    { new: true }
  );

  if (!locked) {
    return { alreadyProcessed: true, order };
  }

  locked.statusHistory = locked.statusHistory || [];
  locked.statusHistory.push({
    status: 'paid',
    timestamp: new Date(),
    note: `Payment confirmed via ${sourceLabel}. Ref: ${reference}${wasCancelled ? ' (order resurrected)' : ''}`,
  });

  if (locked.subOrders && locked.subOrders.length > 0) {
    for (const sub of locked.subOrders) {
      sub.status = 'pending_acceptance';
      sub.statusHistory.push({
        status: 'pending_acceptance',
        timestamp: new Date(),
        note: 'Order paid - awaiting vendor acceptance',
      });
      await VendorNotification.create({
        vendor: sub.vendorId,
        type: 'new_order',
        message: `You received a new sub-order with ${sub.items.length} item(s)!`,
      }).catch(() => {});
    }
  }

  await Notification.create({
    type: 'new_order',
    message: `New parent order #${locked.orderNumber || locked._id} paid (${formatNairaFromKobo(paidKobo)})!`,
    relatedEntityId: locked._id,
    relatedEntityType: 'order',
  }).catch(() => {});

  await locked.save();
  await processOrderPaymentCommission(locked);

  await Notification.create({
    userId: locked.user,
    target: 'user',
    type: 'payment_received',
    message: `Your order #${locked.orderNumber || locked._id} has been paid successfully and is now in fulfillment.`,
    relatedEntityId: locked._id,
    relatedEntityType: 'order',
    isRead: false,
  }).catch(() => {});

  const emailFlagResult = await orderModel.findOneAndUpdate(
    { _id: locked._id, confirmationEmailSent: { $ne: true } },
    { $set: { confirmationEmailSent: true } },
    { new: false }
  );
  if (emailFlagResult) {
    const { sendOrderConfirmationEmails } = require('../utils/orderEmailHelper');
    sendOrderConfirmationEmails(locked._id).catch((err) =>
      console.error('[markOrderPaidAtomic] Email error:', err.message)
    );
  }

  return { alreadyProcessed: false, order: locked };
}

// Handle Paystack webhook (rawBody HMAC + global WebhookEvent idempotency)
exports.handleWebhook = expressAsyncHandler(async (req, res) => {
  if (!verifyPaystackHmac(req)) {
    return res.status(401).send('Invalid signature');
  }

  const event = req.body;
  const eventName = event?.event || 'unknown';
  const ref = event?.data?.reference || event?.data?.id;
  if (!ref) {
    return res.sendStatus(200);
  }

  const eventId = `paystack:${eventName}:${ref}`;
  const duplicate = await WebhookEvent.findOneAndUpdate(
    { provider: 'paystack', eventId },
    {
      $setOnInsert: {
        provider: 'paystack',
        eventId,
        eventType: eventName,
        status: 'processed',
      },
    },
    { upsert: true, new: false }
  );
  if (duplicate) {
    return res.status(200).json({ received: true, duplicate: true });
  }

  if (eventName === 'charge.success') {
    const { reference, amount, currency, metadata, id: txId } = event.data;
    if (currency !== 'NGN') {
      return res.sendStatus(200);
    }

    const { orderId, vendorId, type, paymentType } = metadata || {};
    const paidKobo = Number(amount || 0);

    try {
      if (paymentType === 'product_boost') {
        const ProductBoost = require('../models/productBoostModel');
        const Product = require('../models/productModel');
        const Sale = require('../models/saleModel');
        const { productId, itemType, tier, rankingBonus, durationDays, label } = metadata;

        const existingBoost = await ProductBoost.findOne({ paystackReference: reference });
        if (!existingBoost) {
          const expiresAt = new Date();
          expiresAt.setDate(expiresAt.getDate() + parseInt(durationDays || 7, 10));

          await ProductBoost.create({
            vendorId,
            productId,
            tier,
            pricePaid: paidKobo,
            rankingBonus,
            paidWith: 'paystack',
            paystackReference: reference,
            expiresAt,
            status: 'active',
          });

          const product =
            itemType === 'sale'
              ? await Sale.findById(productId)
              : await Product.findById(productId);
          if (product) {
            product.activeBoost = { tier, label, rankingBonus, expiresAt, status: 'active' };
            await product.save();
          }

          const vendor = await Vendor.findById(vendorId);
          if (vendor) {
            await sendBoostPaymentEmails(vendor.email, vendor.name, paidKobo / 100).catch(() => {});
          }
        }
        return res.sendStatus(200);
      }

      if (orderId) {
        let targetOrder = mongoose.isValidObjectId(orderId) ? await orderModel.findById(orderId) : null;
        if (!targetOrder) {
          targetOrder = await orderModel.findOne({ paymentReference: reference });
        }

        if (targetOrder) {
          await markOrderPaidAtomic({
            order: targetOrder,
            reference,
            transactionId: txId,
            paidKobo,
            sourceLabel: 'Paystack webhook',
          });
        } else {
          const FailedWebhook = require('../models/failedWebhookModel');
          await FailedWebhook.create({
            event: eventName,
            payload: event,
            error: `Order not found by id "${orderId}" or paymentReference "${reference}"`,
          });
        }
      }

      if (vendorId && mongoose.isValidObjectId(vendorId)) {
        const vendor = await Vendor.findById(vendorId);
        if (vendor) {
          let vendorPayment = await VendorPayment.findOne({ paystackReference: reference });
          if (!vendorPayment) {
            vendorPayment = await VendorPayment.create({
              vendor: vendorId,
              type: type || 'registration_fee',
              amount: paidKobo,
              currency,
              paystackReference: reference,
              paymentStatus: 'completed',
              approvalStatus: 'pending',
              paystackResponse: event.data,
              metadata: {
                vendorEmail: vendor.email,
                vendorName: vendor.name,
                paymentCycle: type === 'subscription' ? 'renewal' : 'registration',
              },
            });
          } else {
            vendorPayment.paymentStatus = 'completed';
            vendorPayment.paystackResponse = event.data;
            await vendorPayment.save();
          }
        }
      }
    } catch (dbErr) {
      await WebhookEvent.deleteOne({ provider: 'paystack', eventId }).catch(() => {});
      const FailedWebhook = require('../models/failedWebhookModel');
      await FailedWebhook.create({
        event: eventName,
        payload: event,
        error: dbErr.message || dbErr.toString(),
      });
      return res.status(500).send('Webhook processing failed, flagged for retry');
    }

    return res.sendStatus(200);
  } else if (
    eventName === 'transfer.success' ||
    eventName === 'transfer.failed' ||
    eventName === 'transfer.reversed'
  ) {
    try {
      const { reference, reason } = event.data;
      const WithdrawalRequest = require('../models/withdrawalRequestModel');
      const WalletTransaction = require('../models/walletTransactionModel');
      const Wallet = require('../models/walletModel');

      if (eventName === 'transfer.success') {
        const withdrawal = await WithdrawalRequest.findOneAndUpdate(
          { reference, status: { $in: ['pending', 'processing', 'approved'] } },
          { $set: { status: 'paid', completedAt: new Date() } },
          { new: true }
        );
        if (withdrawal) {
          await WalletTransaction.updateMany(
            { referenceId: withdrawal._id.toString() },
            { $set: { status: 'completed' } }
          );
        }
      } else {
        // Atomic transition BEFORE refunding wallet prevents replay double-refund
        const withdrawal = await WithdrawalRequest.findOneAndUpdate(
          { reference, status: { $in: ['pending', 'processing', 'approved', 'paid'] } },
          {
            $set: {
              status: 'failed',
              adminNotes: `Transfer failed/reversed via Paystack: ${reason || 'Unknown reason'}`,
            },
          },
          { new: true }
        );

        if (withdrawal) {
          await WalletTransaction.updateMany(
            { referenceId: withdrawal._id.toString() },
            { $set: { status: 'failed' } }
          );

          const wallet = await Wallet.findOne({ vendor: withdrawal.vendorId });
          if (wallet) {
            wallet.totalWithdrawn = Math.max(0, wallet.totalWithdrawn - withdrawal.amount);
            await wallet.save();
          }

          await logAuditSafe({
            action: 'paystack_transfer_reversed',
            entity: 'Withdrawal',
            entityId: withdrawal._id,
            performedBy: { type: 'system', name: 'PaystackWebhook' },
            description: `Transfer ${reference} ${eventName}; restored ${formatNairaFromKobo(withdrawal.amount)} to vendor wallet`,
          });
        }
      }
    } catch (err) {
      await WebhookEvent.deleteOne({ provider: 'paystack', eventId }).catch(() => {});
      const FailedWebhook = require('../models/failedWebhookModel');
      await FailedWebhook.create({
        event: eventName,
        payload: event,
        error: err.message || err.toString(),
      });
      return res.status(500).send('Webhook processing failed, flagged for retry');
    }
  }

  res.sendStatus(200);
});

exports.verifyOrderPayment = expressAsyncHandler(async (req, res) => {
  try {
    const { reference, orderId } = req.body;
    if (!reference || !orderId || !mongoose.isValidObjectId(orderId)) {
      return res.status(400).json({ error: 'Valid reference and orderId are required' });
    }

    const existingOrder = await orderModel.findById(orderId);
    if (!existingOrder) {
      return res.status(404).json({ error: 'Order not found' });
    }
    if (existingOrder.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Forbidden: you cannot verify payment for another user order' });
    }

    if (existingOrder.paymentStatus === 'paid') {
      return res.status(200).json({ success: true, message: 'Payment verified (already processed)' });
    }

    const response = await axios.get(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      {
        headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` },
        timeout: 15000,
      }
    );

    const paymentData = response.data.data;
    if (paymentData.status !== 'success') {
      return res.status(400).json({ error: 'Payment not successful on Paystack' });
    }
    if (paymentData.currency !== 'NGN') {
      return res.status(400).json({ error: 'Invalid payment currency' });
    }

    const paidKobo = Number(paymentData.amount || 0);
    if (paidKobo < Math.round(Number(existingOrder.totalPrice || 0))) {
      return res.status(400).json({ error: 'Paid amount does not match order total' });
    }

    await markOrderPaidAtomic({
      order: existingOrder,
      reference,
      transactionId: paymentData.id,
      paidKobo,
      sourceLabel: 'Paystack API (Frontend verify)',
    });

    return res.status(200).json({ success: true, message: 'Payment verified and order updated' });
  } catch (error) {
    console.error('Verify Order Payment Error:', error.response?.data || error.message);
    return res.status(500).json({ error: 'Verification failed' });
  }
});

exports.verifyBoostPayment = expressAsyncHandler(async (req, res) => {
  try {
    const { reference } = req.query;
    if (!reference) return res.status(400).json({ error: 'Reference required' });

    const response = await axios.get(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      { headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` }, timeout: 15000 }
    );
    const paymentData = response.data.data;
    if (paymentData.status !== 'success' || paymentData.currency !== 'NGN') {
      return res.status(400).json({ error: 'Payment failed' });
    }

    const ProductBoost = require('../models/productBoostModel');
    const Product = require('../models/productModel');
    const Sale = require('../models/saleModel');
    const {
      productId,
      itemType,
      tier,
      pricePaid,
      rankingBonus,
      durationDays,
      label,
      vendorId,
      paymentType,
    } = paymentData.metadata || {};

    if (paymentType !== 'product_boost') return res.status(400).json({ error: 'Not a boost payment' });
    if (req.vendor && vendorId && vendorId.toString() !== req.vendor._id.toString()) {
      return res.status(403).json({ error: 'Forbidden: boost payment belongs to another vendor' });
    }

    const paidKobo = Number(paymentData.amount || pricePaid || 0);
    let existingBoost = await ProductBoost.findOne({ paystackReference: reference });
    const expiresAt = existingBoost
      ? existingBoost.expiresAt
      : new Date(Date.now() + parseInt(durationDays || 7, 10) * 24 * 60 * 60 * 1000);

    if (!existingBoost) {
      await ProductBoost.create({
        vendorId,
        productId,
        tier,
        pricePaid: paidKobo,
        rankingBonus,
        paidWith: 'paystack',
        paystackReference: reference,
        expiresAt,
        status: 'active',
      });

      const vendor = await Vendor.findById(vendorId);
      if (vendor) {
        await sendBoostPaymentEmails(vendor.email, vendor.name, paidKobo / 100).catch(() => {});
      }
    }

    const product =
      itemType === 'sale'
        ? await Sale.findById(productId)
        : await Product.findById(productId);
    if (product) {
      product.activeBoost = { tier, label, rankingBonus, expiresAt, status: 'active' };
      await product.save();
    }

    return res.status(200).json({ success: true, message: 'Boost payment verified' });
  } catch (error) {
    console.error('Verify Boost Error:', error.message);
    return res.status(500).json({ error: 'Verification failed' });
  }
});

// Bank resolution endpoints delegating to paystackBankService
exports.getBanks = expressAsyncHandler(async (req, res) => {
  try {
    const banks = await paystackBankService.getBanks();
    return res.status(200).json({ success: true, data: banks });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch banks' });
  }
});

exports.resolveAccountNumber = expressAsyncHandler(async (req, res) => {
  const { account_number, bank_code } = req.query;
  if (!account_number || !bank_code) {
    return res.status(400).json({ error: 'account_number and bank_code are required' });
  }
  try {
    const data = await paystackBankService.resolveAccount(account_number, bank_code);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return res.status(400).json({ error: error.message || 'Could not resolve account name' });
  }
});

exports.verifyAndCreateTransferRecipient = async (name, account_number, bank_code) => {
  try {
    const data = await paystackBankService.createTransferRecipient(name, account_number, bank_code);
    return data.recipient_code;
  } catch (error) {
    console.error('Create Transfer Recipient Error:', error.message);
    return null;
  }
};
