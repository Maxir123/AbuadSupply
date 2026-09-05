// backend/controllers/paystackController.js
const expressAsyncHandler = require('express-async-handler');
const axios = require('axios');
const crypto = require('crypto');
const orderModel = require('../models/orderModel');
const Vendor = require('../models/vendorModel');
const VendorPayment = require('../models/vendorPaymentModel');
const Notification = require('../models/notificationModel');
const { sendRegistrationPaymentEmails, sendSubscriptionPaymentEmails, sendBoostPaymentEmails } = require('../utils/vendorEmailHelper');

// Initialize Paystack transaction
exports.initializePayment = expressAsyncHandler(async (req, res) => {
  const { email, amount, orderId } = req.body;
  try {
    const payload = {
      email,
      amount,
      metadata: { orderId },
    };

    const response = await axios.post(
      'https://api.paystack.co/transaction/initialize',
      payload,
      {
        headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` },
        timeout: 15000,
      }
    );

    // Send back Paystack response (includes authorization_url and reference)
    res.json(response.data);

  } catch (err) {
    console.error('Paystack initialize error:', err.response?.data || err.message);
    res.status(500).json({ error: 'Failed to initialize payment' });
  }
});

// Handle Payment Callback (After vendor completes payment on Paystack)
exports.handlePaymentCallback = expressAsyncHandler(async (req, res) => {
  // Declare finalVendorId here so the catch block can always reference it
  let finalVendorId = null;
  try {
    const { reference, vendorId } = req.query;

    if (!reference) {
      return res.status(400).json({ error: 'Payment reference is required' });
    }

    // Verify with Paystack
    const response = await axios.get(
      `https://api.paystack.co/transaction/verify/${reference}`,
      {
        headers: {
          Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
        },
      }
    );

    const paymentData = response.data.data;
    console.log('🔍 Payment Data:', paymentData);

    if (paymentData.status !== 'success') {
      console.log('❌ Payment failed:', paymentData.status);
      // Redirect to frontend with error
      return res.redirect(
        `${process.env.FRONTEND_URL}/vendor/dashboard?payment=failed&message=Payment+verification+failed`
      );

    }

    const { vendorId: metadataVendorId, type } = paymentData.metadata;
    finalVendorId = vendorId || metadataVendorId;

    if (!finalVendorId) {
      return res.redirect(
        `${process.env.FRONTEND_URL}/vendor/dashboard?payment=failed&message=Vendor+ID+not+found`
      );

    }

    const vendor = await Vendor.findById(finalVendorId);

    if (!vendor) {
      return res.redirect(
        `${process.env.FRONTEND_URL}/vendor-dashboard?payment=failed&message=Vendor+not+found`
      );
    }

    // Check if payment already exists
    let vendorPayment = await VendorPayment.findOne({ paystackReference: reference });

    if (!vendorPayment) {
      vendorPayment = await VendorPayment.create({
        vendor: finalVendorId,
        type: type || 'registration_fee',
        amount: paymentData.amount / 100, // Convert from kobo to Naira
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

      console.log('✅ VendorPayment created:', vendorPayment._id);
      
      // --- NEW: Send Vendor Payment Emails ---
      if (type === 'registration_fee') {
        await sendRegistrationPaymentEmails(vendor.email, vendor.name, paymentData.amount / 100).catch(err => console.error(err));
      } else {
        // Resolve actual plan name from the vendor's current subscription
        const VendorSubscription = require('../models/vendorSubscriptionModel');
        const vendorSub = await VendorSubscription.findOne({ vendor: finalVendorId }).populate('plan', 'name').lean();
        const resolvedPlanName = vendorSub?.plan?.name || 'Subscription';
        await sendSubscriptionPaymentEmails(vendor.email, vendor.name, resolvedPlanName, paymentData.amount / 100).catch(err => console.error(err));
      }
    } else {
      const wasPending = vendorPayment.paymentStatus !== 'completed';
      vendorPayment.paymentStatus = 'completed';
      vendorPayment.paystackResponse = paymentData;
      await vendorPayment.save();

      // --- NEW: Send Vendor Payment Emails ---
      if (wasPending) {
        if (type === 'registration_fee') {
          await sendRegistrationPaymentEmails(vendor.email, vendor.name, paymentData.amount / 100).catch(err => console.error(err));
        } else {
          const VendorSubscription = require('../models/vendorSubscriptionModel');
          const vendorSub = await VendorSubscription.findOne({ vendor: finalVendorId }).populate('plan', 'name').lean();
          const resolvedPlanName = vendorSub?.plan?.name || 'Subscription';
          await sendSubscriptionPaymentEmails(vendor.email, vendor.name, resolvedPlanName, paymentData.amount / 100).catch(err => console.error(err));
        }
      }
    }  console.log('✅ VendorPayment updated:', vendorPayment._id);

    // Update vendor registration fee status
    if (type === 'registration_fee' || !type) {
      await Vendor.findByIdAndUpdate(
        finalVendorId,
        {
          registrationFeePaid: true,
          paystackReference: reference,
        },
        { new: true, runValidators: false }
      );
      console.log('✅ Vendor marked as paid:', finalVendorId);
    }

    // Create admin notification
    await Notification.create({
      type: 'new_vendor',
      message: `💳 Vendor ${vendor.name} (${vendor.email}) paid ${type === 'subscription' ? 'subscription' : 'registration fee'}. Awaiting approval.`,
    });


    console.log('✅ Admin notification created');

    // Redirect vendor to success page
    return res.redirect(
      `${process.env.FRONTEND_URL}/vendor/dashboard/${finalVendorId}?payment=success&message=Payment+verified+successfully.+Your+account+is+under+review.&reference=${reference}`
    );
  } catch (error) {
    console.error('❌ Payment callback error:', error.message);
    const redirectId = finalVendorId || '';
    return res.redirect(
      `${process.env.FRONTEND_URL}/vendor/dashboard${redirectId ? '/' + redirectId : ''}?payment=error&message=${encodeURIComponent(error.message)}`
    );
  }

});

// Verify Vendor Payment (Registration Fee or Subscription)
exports.verifyVendorPayment = expressAsyncHandler(async (req, res) => {
  try {
    const { reference } = req.query;

    if (!reference) {
      return res.status(400).json({ error: 'Payment reference is required' });
    }

    // Verify with Paystack
    const response = await axios.get(
      `https://api.paystack.co/transaction/verify/${reference}`,
      {
        headers: {
          Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
        },
      }
    );

    const paymentData = response.data.data;

    if (paymentData.status !== 'success') {
      return res.status(400).json({ error: 'Payment verification failed' });
    }

    const { vendorId, type } = paymentData.metadata;
    const vendor = await Vendor.findById(vendorId);

    if (!vendor) {
      return res.status(404).json({ error: 'Vendor not found' });
    }

    // Create or update VendorPayment record
    let vendorPayment = await VendorPayment.findOne({ paystackReference: reference });

    if (!vendorPayment) {
      vendorPayment = await VendorPayment.create({
        vendor: vendorId,
        type: type || 'registration_fee',
        amount: paymentData.amount / 100, // Convert from kobo to Naira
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
      // --- NEW: Send Vendor Payment Emails ---
      if (type === 'registration_fee') {
        await sendRegistrationPaymentEmails(vendor.email, vendor.name, paymentData.amount / 100).catch(err => console.error(err));
      } else {
        const VendorSubscription = require('../models/vendorSubscriptionModel');
        const vendorSub = await VendorSubscription.findOne({ vendor: vendorId }).populate('plan', 'name').lean();
        const resolvedPlanName = vendorSub?.plan?.name || 'Subscription';
        await sendSubscriptionPaymentEmails(vendor.email, vendor.name, resolvedPlanName, paymentData.amount / 100).catch(err => console.error(err));
      }
    } else {
      // Update existing payment record if it wasn't already completed
      const wasPending = vendorPayment.paymentStatus !== 'completed';
      vendorPayment.paymentStatus = 'completed';
      vendorPayment.paystackResponse = paymentData;
      await vendorPayment.save();

      // --- NEW: Send Vendor Payment Emails ---
      if (wasPending) {
        if (type === 'registration_fee') {
          await sendRegistrationPaymentEmails(vendor.email, vendor.name, paymentData.amount / 100).catch(err => console.error(err));
        } else {
          const VendorSubscription = require('../models/vendorSubscriptionModel');
          const vendorSub = await VendorSubscription.findOne({ vendor: vendorId }).populate('plan', 'name').lean();
          const resolvedPlanName = vendorSub?.plan?.name || 'Subscription';
          await sendSubscriptionPaymentEmails(vendor.email, vendor.name, resolvedPlanName, paymentData.amount / 100).catch(err => console.error(err));
        }
      }
    }

    // Update vendor registration fee status
    if (type === 'registration_fee') {
      await Vendor.findByIdAndUpdate(
        vendorId,
        {
          registrationFeePaid: true,
          paystackReference: reference,
        },
        { new: true, runValidators: false }
      );
    }

    // Create admin notification
    await Notification.create({
      type: 'new_vendor',

      message: `💳 Vendor ${vendor.name} (${vendor.email}) paid ${type === 'registration_fee' ? 'registration fee' : 'subscription'}. Awaiting approval.`,
    });

    res.status(200).json({
      success: true,
      message: 'Payment verified successfully. Awaiting admin approval.',
      vendorPayment,
    });
  } catch (error) {
    console.error('Payment verification error:', error);
    res.status(500).json({ error: 'Payment verification failed', details: error.message });
  }
});

// Handle Paystack webhook
exports.handleWebhook = expressAsyncHandler(async (req, res) => {
  // Verify Paystack signature
  const hash = crypto
    .createHmac('sha512', process.env.PAYSTACK_SECRET_KEY)
    .update(JSON.stringify(req.body))
    .digest('hex');
  if (hash !== req.headers['x-paystack-signature']) {
    console.error('Invalid Paystack signature');
    return res.status(400).send('Invalid signature');
  }
  const event = req.body;
  if (event.event === 'charge.success') {
    const { reference, amount, currency, metadata } = event.data;
    const { orderId, vendorId, type, paymentType } = metadata;

    try {
      // Handle product boost payment
      if (paymentType === 'product_boost') {
        const ProductBoost = require('../models/productBoostModel');
        const Product = require('../models/productModel');
        const Sale = require('../models/saleModel');
        const { productId, itemType, tier, pricePaid, rankingBonus, durationDays, label } = metadata;
        
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + parseInt(durationDays, 10));

        // Idempotency check
        const existingBoost = await ProductBoost.findOne({ paystackReference: reference });
        if (!existingBoost) {
           await ProductBoost.create({
             vendorId,
             productId,
             tier,
             pricePaid,
             rankingBonus,
             paidWith: 'paystack',
             paystackReference: reference,
             expiresAt,
             status: 'active'
           });

           let product = null;
           if (itemType === 'sale') {
             product = await Sale.findById(productId);
           } else {
             product = await Product.findById(productId);
           }
           
           if (product) {
              product.activeBoost = { tier, label, rankingBonus, expiresAt, status: 'active' };
              await product.save();
           }
           console.log(`Product/Sale ${productId} boosted successfully via Paystack`);

           // Send Boost Payment Emails
           const vendor = await Vendor.findById(vendorId);
           if (vendor) {
             await sendBoostPaymentEmails(vendor.email, vendor.name, amount / 100).catch(err => console.error(err));
           }
        }
        return res.sendStatus(200);
      }

      // ── Handle order payment ─────────────────────────────────────────────────
      // Idempotency: keyed on paystackReference. We first try the orderId from
      // metadata; if that finds nothing (e.g. the order was auto-cancelled by the
      // stale-order cron before the webhook landed), we fall back to looking up
      // any order that already has this reference stored on it. This ensures a
      // paid-but-lost-webhook order is always recovered rather than silently dropped.
      if (orderId) {
        const VendorNotification = require('../models/vendorNotificationModel');

        // ── Primary lookup: by orderId from metadata ──────────────────────────
        let targetOrder = await orderModel.findById(orderId);

        // ── Fallback lookup: by paymentReference (handles auto-cancelled orders) ──
        // If the cron cancelled an order that was actually charged, we need to
        // resurrect it.  Look it up by reference and un-cancel it.
        if (!targetOrder || targetOrder.paymentStatus === 'paid') {
          if (!targetOrder) {
            // orderId was deleted or never existed — try reference lookup
            targetOrder = await orderModel.findOne({ paymentReference: reference });
          }
        }

        if (targetOrder && targetOrder.paymentStatus !== 'paid') {
          // ── Resurrect a cancelled-but-charged order ────────────────────────
          const wasCancelled = ['cancelled', 'payment_pending'].includes(targetOrder.status);
          if (wasCancelled) {
            console.warn(
              `[handleWebhook] ⚠️  Order ${targetOrder._id} was in status ` +
              `"${targetOrder.status}" but Paystack says charge ${reference} succeeded — ` +
              `resurrecting order.`
            );
          }

          targetOrder.paymentStatus = 'paid';
          targetOrder.parentStatus = 'in_fulfillment';
          targetOrder.isPaid = true;
          targetOrder.paidAt = new Date();
          targetOrder.paymentInfo = {
            ...targetOrder.paymentInfo,
            transactionId: event.data.id,
            status: 'Completed',
            method: 'paystack',
            reference: reference,
            paidAmount: amount / 100,
            paidAt: new Date(),
          };
          targetOrder.paymentReference = reference;
          targetOrder.status = 'pending';
          targetOrder.statusHistory = targetOrder.statusHistory || [];
          targetOrder.statusHistory.push({
            status: 'paid',
            timestamp: new Date(),
            note: `Payment confirmed via Paystack webhook. Ref: ${reference}${wasCancelled ? ' (order resurrected — was auto-cancelled before webhook landed)' : ''}`,
          });

          // Update sub-orders to pending_acceptance
          if (targetOrder.subOrders && targetOrder.subOrders.length > 0) {
            for (const sub of targetOrder.subOrders) {
              sub.status = 'pending_acceptance';
              sub.statusHistory.push({
                status: 'pending_acceptance',
                timestamp: new Date(),
                note: 'Order paid - awaiting vendor acceptance'
              });

              await VendorNotification.create({
                vendor: sub.vendorId,
                type: 'new_order',
                message: `📦 You received a new sub-order with ${sub.items.length} item(s)!`,
              });
            }
          }

          await Notification.create({
            type: 'new_order',
            message: `📦 New parent order paid with ${targetOrder.items.length} item(s)!`,
            relatedEntityId: targetOrder._id,
            relatedEntityType: 'order',
          });

          await targetOrder.save();

          // Commission / wallet credit
          const { processOrderPaymentCommission } = require('../services/commissionService');
          await processOrderPaymentCommission(targetOrder);

          // Customer notification
          await Notification.create({
            userId: targetOrder.user,
            target: 'user',
            type: 'payment_received',
            message: `Your order #${targetOrder.orderNumber} has been paid successfully and is now in fulfillment.`,
            relatedEntityId: targetOrder._id,
            relatedEntityType: 'order',
            isRead: false,
          });

          // ── Order confirmation email — atomic idempotency guard ──────────────
          // findOneAndUpdate ensures exactly one of webhook / verifyOrderPayment
          // sends the email even if both run concurrently.
          const emailFlagResult = await orderModel.findOneAndUpdate(
            { _id: targetOrder._id, confirmationEmailSent: { $ne: true } },
            { $set: { confirmationEmailSent: true } },
            { new: false }
          );
          if (emailFlagResult) {
            const { sendOrderConfirmationEmails } = require('../utils/orderEmailHelper');
            sendOrderConfirmationEmails(targetOrder._id).catch(err =>
              console.error('[handleWebhook] Confirmation email error:', err.message)
            );
          }

          console.log(`[handleWebhook] Order ${targetOrder._id} paid and moved to in_fulfillment (ref: ${reference})`);
        } else if (targetOrder && targetOrder.paymentStatus === 'paid') {
          // Already processed — idempotency: do nothing, still ack 200
          console.log(`[handleWebhook] Order ${targetOrder._id} already marked paid. Idempotency — no-op.`);
        } else {
          // Could not find order by id or by reference — log and flag
          console.error(
            `[handleWebhook] ❌ charge.success for ref ${reference} but could not find ` +
            `order by id "${orderId}" or by paymentReference. Payment may be orphaned.`
          );
          const FailedWebhook = require('../models/failedWebhookModel');
          await FailedWebhook.create({
            event: event.event,
            payload: event,
            error: `Order not found by id "${orderId}" or paymentReference "${reference}" — orphaned payment, needs manual review.`
          });
        }
      }

      // ── Handle vendor payment ────────────────────────────────────────────────
      if (vendorId) {
        const vendor = await Vendor.findById(vendorId);
        if (vendor) {
          let vendorPayment = await VendorPayment.findOne({ paystackReference: reference });

          if (!vendorPayment) {
            vendorPayment = await VendorPayment.create({
              vendor: vendorId,
              type: type || 'registration_fee',
              amount: amount / 100,
              currency: currency,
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

            if (type === 'registration_fee') {
              await sendRegistrationPaymentEmails(vendor.email, vendor.name, amount / 100).catch(err => console.error(err));
            } else {
              const VendorSubscription = require('../models/vendorSubscriptionModel');
              const vendorSub = await VendorSubscription.findOne({ vendor: vendorId }).populate('plan', 'name').lean();
              const resolvedPlanName = vendorSub?.plan?.name || 'Subscription';
              await sendSubscriptionPaymentEmails(vendor.email, vendor.name, resolvedPlanName, amount / 100).catch(err => console.error(err));
            }
          } else {
            const wasPending = vendorPayment.paymentStatus !== 'completed';
            vendorPayment.paymentStatus = 'completed';
            vendorPayment.paystackResponse = event.data;
            await vendorPayment.save();

            if (wasPending) {
              if (type === 'registration_fee') {
                await sendRegistrationPaymentEmails(vendor.email, vendor.name, amount / 100).catch(err => console.error(err));
              } else {
                const VendorSubscription = require('../models/vendorSubscriptionModel');
                const vendorSub = await VendorSubscription.findOne({ vendor: vendorId }).populate('plan', 'name').lean();
                const resolvedPlanName = vendorSub?.plan?.name || 'Subscription';
                await sendSubscriptionPaymentEmails(vendor.email, vendor.name, resolvedPlanName, amount / 100).catch(err => console.error(err));
              }
            }
          }

          console.log(`Vendor payment recorded for ${vendor.name}`);
        }
      }
    } catch (dbErr) {
      console.error('[handleWebhook] charge.success DB error:', dbErr);
      const FailedWebhook = require('../models/failedWebhookModel');
      await FailedWebhook.create({
        event: event.event,
        payload: event,
        error: dbErr.message || dbErr.toString()
      });
      return res.status(500).send('Webhook processing failed, flagged for retry');
    }

    return res.sendStatus(200);
  } else if (event.event === 'transfer.success' || event.event === 'transfer.failed' || event.event === 'transfer.reversed') {
    try {
      const { reference, status } = event.data;
      // We stored our internal reference on the transfer
      const WithdrawalRequest = require('../models/withdrawalRequestModel');
      const WalletTransaction = require('../models/walletTransactionModel');
      const Wallet = require('../models/walletModel');

      const withdrawal = await WithdrawalRequest.findOne({ reference });
      if (withdrawal) {
        if (event.event === 'transfer.success') {
          withdrawal.status = 'paid';
          
          const transaction = await WalletTransaction.findOne({ referenceId: withdrawal._id.toString() });
          if (transaction) {
            transaction.status = 'completed';
            await transaction.save();
          }
        } else if (event.event === 'transfer.failed' || event.event === 'transfer.reversed') {
          withdrawal.status = 'failed';
          withdrawal.adminNotes = `Transfer failed/reversed via Paystack: ${event.data.reason || 'Unknown reason'}`;

          const transaction = await WalletTransaction.findOne({ referenceId: withdrawal._id.toString() });
          if (transaction) {
            transaction.status = 'failed';
            await transaction.save();
          }

          // Refund the vendor's wallet (availableBalance will auto-recalculate)
          const wallet = await Wallet.findOne({ vendor: withdrawal.vendorId });
          if (wallet) {
            wallet.totalWithdrawn -= withdrawal.amount;
            await wallet.save();
          }
        }
        await withdrawal.save();
        console.log(`Withdrawal ${reference} updated to ${withdrawal.status} via Webhook`);
      }
    } catch (err) {
      console.error('Transfer webhook error:', err);
      const FailedWebhook = require('../models/failedWebhookModel');
      await FailedWebhook.create({
        event: event.event,
        payload: event,
        error: err.message || err.toString()
      });
      return res.status(500).send('Webhook processing failed, flagged for retry');
    }
  }

  // Acknowledge receipt of webhook
  res.sendStatus(200);
});

exports.verifyOrderPayment = expressAsyncHandler(async (req, res) => {
  try {
    const { reference, orderId } = req.body;
    if (!reference) {
      return res.status(400).json({ error: 'Payment reference is required' });
    }

    const response = await axios.get(
      `https://api.paystack.co/transaction/verify/${reference}`,
      {
        headers: {
          Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
        },
      }
    );

    const paymentData = response.data.data;
    if (paymentData.status === 'success') {
      const existingOrder = await orderModel.findById(orderId);
      if (existingOrder && existingOrder.paymentStatus !== 'paid') {
        existingOrder.paymentStatus = 'paid';
        existingOrder.parentStatus = 'in_fulfillment';
        existingOrder.isPaid = true;
        existingOrder.paidAt = new Date();
        existingOrder.paymentInfo = {
          ...existingOrder.paymentInfo,
          transactionId: paymentData.id,
          status: 'Completed',
          method: 'paystack',
          reference: reference,
          paidAmount: paymentData.amount / 100,
          paidAt: new Date(),
        };
        existingOrder.paymentReference = reference;
        existingOrder.statusHistory = existingOrder.statusHistory || [];
        existingOrder.statusHistory.push({
          status: 'paid',
          timestamp: new Date(),
          note: `Payment confirmed via Paystack API (Frontend verify). Ref: ${reference}`,
        });

        existingOrder.status = 'pending';

        // Update sub-orders and send vendor notifications
        const VendorNotification = require('../models/vendorNotificationModel');
        if (existingOrder.subOrders && existingOrder.subOrders.length > 0) {
          for (const sub of existingOrder.subOrders) {
            sub.status = 'pending_acceptance';
            sub.statusHistory.push({ status: 'pending_acceptance', timestamp: new Date(), note: 'Order paid - awaiting vendor acceptance' });
            
            await VendorNotification.create({
              vendor: sub.vendorId,
              type: "new_order",
              message: `📦 You received a new sub-order with ${sub.items.length} item(s)!`,
            });
          }
        }
        await Notification.create({
          type:    "new_order",
          message: `📦 New parent order paid with ${existingOrder.items.length} item(s)!`,
          relatedEntityId: existingOrder._id,
          relatedEntityType: 'order',
        });

        await existingOrder.save();

        const { processOrderPaymentCommission } = require('../services/commissionService');
        await processOrderPaymentCommission(existingOrder);

        // --- Send Confirmation Emails (idempotency-guarded) ---
        // Uses the same atomic flag as handleWebhook. Whichever path runs
        // first wins; the other finds the flag already set and skips.
        const { sendOrderConfirmationEmails } = require('../utils/orderEmailHelper');
        const emailFlagResult = await orderModel.findOneAndUpdate(
          { _id: existingOrder._id, confirmationEmailSent: { $ne: true } },
          { $set: { confirmationEmailSent: true } },
          { new: false }
        );
        if (emailFlagResult) {
          sendOrderConfirmationEmails(existingOrder._id).catch(err =>
            console.error('[verifyOrderPayment] Email error:', err.message)
          );
        }

        return res.status(200).json({ success: true, message: 'Payment verified and order updated' });
      }
      return res.status(200).json({ success: true, message: 'Payment verified (already processed)' });
    } else {
      return res.status(400).json({ error: 'Payment not successful on Paystack' });
    }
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
      `https://api.paystack.co/transaction/verify/${reference}`,
      { headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` } }
    );
    const paymentData = response.data.data;
    if (paymentData.status !== 'success') return res.status(400).json({ error: 'Payment failed' });

    const ProductBoost = require('../models/productBoostModel');
    const Product = require('../models/productModel');
    const Sale = require('../models/saleModel');
    const { productId, itemType, tier, pricePaid, rankingBonus, durationDays, label, vendorId, paymentType } = paymentData.metadata;
    if (paymentType !== 'product_boost') return res.status(400).json({ error: 'Not a boost payment' });
    
    let existingBoost = await ProductBoost.findOne({ paystackReference: reference });
    if (!existingBoost) {
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + parseInt(durationDays || 7, 10));

      await ProductBoost.create({
        vendorId, productId, tier, pricePaid, rankingBonus,
        paidWith: 'paystack', paystackReference: reference, expiresAt, status: 'active'
      });
      // --- NEW: Send Boost Payment Emails ---
      const vendor = await Vendor.findById(vendorId);
      if (vendor) {
        await sendBoostPaymentEmails(vendor.email, vendor.name, pricePaid).catch(err => console.error(err));
      }
    }

    const expiresAt = existingBoost ? existingBoost.expiresAt : new Date(Date.now() + parseInt(durationDays || 7, 10) * 24 * 60 * 60 * 1000);

    let product = null;
    if (itemType === 'sale') {
      product = await Sale.findById(productId);
    } else {
      product = await Product.findById(productId);
    }
    
    if (product) {
      product.activeBoost = { tier, label, rankingBonus, expiresAt, status: 'active' };
      await product.save();
    }
    return res.status(200).json({ success: true, message: 'Boost payment verified' });
  } catch (error) {
    console.error('Verify Boost Error:', error);
    return res.status(500).json({ error: 'Verification failed' });
  }
});

// --- Bank Resolution & Payout Logic ---

let cachedBanks = null;
let banksCacheTime = 0;

exports.getBanks = expressAsyncHandler(async (req, res) => {
  try {
    const CACHE_TTL = 24 * 60 * 60 * 1000; // 24 hours
    if (cachedBanks && (Date.now() - banksCacheTime < CACHE_TTL)) {
      return res.status(200).json({ success: true, data: cachedBanks });
    }

    const response = await axios.get('https://api.paystack.co/bank?country=nigeria&perPage=100', {
      headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` }
    });

    cachedBanks = response.data.data;
    banksCacheTime = Date.now();
    return res.status(200).json({ success: true, data: cachedBanks });
  } catch (error) {
    console.error('Fetch Banks Error:', error.response?.data || error.message);
    return res.status(500).json({ error: 'Failed to fetch banks' });
  }
});

exports.resolveAccountNumber = expressAsyncHandler(async (req, res) => {
  const { account_number, bank_code } = req.query;
  
  if (!account_number || !bank_code) {
    return res.status(400).json({ error: 'account_number and bank_code are required' });
  }

  try {
    const response = await axios.get(`https://api.paystack.co/bank/resolve?account_number=${account_number}&bank_code=${bank_code}`, {
      headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` }
    });
    return res.status(200).json({ success: true, data: response.data.data });
  } catch (error) {
    return res.status(400).json({ error: error.response?.data?.message || 'Could not resolve account name' });
  }
});

exports.verifyAndCreateTransferRecipient = async (name, account_number, bank_code) => {
  try {
    const response = await axios.post('https://api.paystack.co/transferrecipient', {
      type: 'nuban',
      name,
      account_number,
      bank_code,
      currency: 'NGN'
    }, {
      headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` }
    });
    
    return response.data.data.recipient_code;
  } catch (error) {
    console.error('Create Transfer Recipient Error:', error.response?.data || error.message);
    return null;
  }
};
