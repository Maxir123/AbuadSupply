const expressAsyncHandler = require('express-async-handler');
const Dispute = require('../models/disputeModel');
const Order = require('../models/orderModel');
const Wallet = require('../models/walletModel');
const WalletTransaction = require('../models/walletTransactionModel');
const { assertIntegerKobo, formatNairaFromKobo } = require('../core/money');
const { logAuditSafe } = require('../core/audit');
const { addToCustomerWallet } = require('./customerWalletController');
const { createUserNotification } = require('./userNotificationController');

// ── POST /api/disputes ────────────────────────────────────────────────────────
const createDispute = expressAsyncHandler(async (req, res) => {
  const { orderId, subOrderVendorId, vendorId, reason, description, evidence, claimAmount } = req.body;
  const customerId = req.user._id;

  if (!orderId || !vendorId || !reason || !description) {
    return res.status(400).json({ message: 'orderId, vendorId, reason, and description are required.' });
  }

  const order = await Order.findById(orderId);
  if (!order) return res.status(404).json({ message: 'Order not found.' });
  if (order.user.toString() !== customerId.toString()) {
    return res.status(403).json({ message: 'Unauthorized: this is not your order.' });
  }

  // Check for existing open dispute
  const existing = await Dispute.findOne({ orderId, customerId, vendorId, status: { $nin: ['closed', 'resolved_customer', 'resolved_vendor'] } });
  if (existing) {
    return res.status(409).json({ message: 'An open dispute already exists for this order/vendor.' });
  }

  const dispute = await Dispute.create({
    orderId,
    subOrderVendorId,
    customerId,
    vendorId,
    reason,
    description,
    evidence: evidence || [],
    claimAmount,
    deadlineAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7-day response deadline
  });

  await createUserNotification(customerId, 'dispute_update', `Your dispute for order #${order.orderNumber} has been submitted.`, orderId, 'order');
  res.status(201).json({ success: true, dispute });
});

// ── GET /api/disputes/my ──────────────────────────────────────────────────────
const getCustomerDisputes = expressAsyncHandler(async (req, res) => {
  const disputes = await Dispute.find({ customerId: req.user._id }).sort({ createdAt: -1 }).populate('orderId', 'orderNumber');
  res.status(200).json({ success: true, disputes });
});

// ── GET /api/disputes/vendor ──────────────────────────────────────────────────
const getVendorDisputes = expressAsyncHandler(async (req, res) => {
  const disputes = await Dispute.find({ vendorId: req.vendor._id }).sort({ createdAt: -1 }).populate('orderId', 'orderNumber');
  res.status(200).json({ success: true, disputes });
});

// ── GET /api/disputes/:id ─────────────────────────────────────────────────────
const getDisputeById = expressAsyncHandler(async (req, res) => {
  const dispute = await Dispute.findById(req.params.id).populate('orderId', 'orderNumber totalPrice');
  if (!dispute) return res.status(404).json({ message: 'Dispute not found.' });

  const userId = req.user?._id?.toString();
  const vendorId = req.vendor?._id?.toString();
  const isAdmin = !!req.admin;

  const isCustomer = userId && dispute.customerId.toString() === userId;
  const isVendorOwner = vendorId && dispute.vendorId.toString() === vendorId;

  if (!isCustomer && !isVendorOwner && !isAdmin) {
    return res.status(403).json({ message: 'Unauthorized.' });
  }

  res.status(200).json({ success: true, dispute });
});

// ── POST /api/disputes/:id/message ────────────────────────────────────────────
const addDisputeMessage = expressAsyncHandler(async (req, res) => {
  const { message, attachments } = req.body;
  if (!message) return res.status(400).json({ message: 'message is required.' });

  const dispute = await Dispute.findById(req.params.id);
  if (!dispute) return res.status(404).json({ message: 'Dispute not found.' });

  let senderId, senderModel, senderName;
  if (req.admin) {
    senderId = req.admin._id;
    senderModel = 'Admin';
    senderName = req.admin.name;
  } else if (req.vendor && dispute.vendorId?.toString() === req.vendor._id.toString()) {
    senderId = req.vendor._id;
    senderModel = 'Vendor';
    senderName = req.vendor.name;
  } else if (req.user && dispute.customerId?.toString() === req.user._id.toString()) {
    senderId = req.user._id;
    senderModel = 'User';
    senderName = req.user.name;
  } else if (req.user || req.vendor) {
    return res.status(403).json({ message: 'Unauthorized: you are not a participant in this dispute.' });
  } else {
    return res.status(401).json({ message: 'Unauthorized.' });
  }

  dispute.messages.push({ senderId, senderModel, senderName, message, attachments: attachments || [] });

  if (senderModel === 'Admin' && dispute.status === 'vendor_response_pending') {
    dispute.status = 'under_review';
  }

  await dispute.save();
  res.status(200).json({ success: true, messages: dispute.messages });
});

// ── PUT /api/disputes/:id/vendor-respond ──────────────────────────────────────
const vendorRespondToDispute = expressAsyncHandler(async (req, res) => {
  const { vendorResponse, vendorEvidence } = req.body;
  if (!vendorResponse) return res.status(400).json({ message: 'vendorResponse is required.' });

  const dispute = await Dispute.findById(req.params.id);
  if (!dispute) return res.status(404).json({ message: 'Dispute not found.' });
  if (dispute.vendorId.toString() !== req.vendor._id.toString()) {
    return res.status(403).json({ message: 'Unauthorized.' });
  }

  dispute.vendorResponse = vendorResponse;
  if (vendorEvidence) dispute.vendorEvidence = vendorEvidence;
  dispute.status = 'under_review';

  dispute.messages.push({
    senderId: req.vendor._id,
    senderModel: 'Vendor',
    senderName: req.vendor.name,
    message: vendorResponse,
  });

  await dispute.save();
  await createUserNotification(dispute.customerId, 'dispute_update', 'The vendor has responded to your dispute. An admin will review shortly.', dispute.orderId, 'order');
  res.status(200).json({ success: true, dispute });
});

// ── PUT /api/admin/disputes/:id/decide ────────────────────────────────────────
const adminDecideDispute = expressAsyncHandler(async (req, res) => {
  const { decision, reasoning, refundAmount } = req.body;
  const validDecisions = ['favor_customer', 'favor_vendor', 'split', 'no_action'];
  if (!decision || !validDecisions.includes(decision)) {
    return res.status(400).json({ message: `decision must be one of: ${validDecisions.join(', ')}` });
  }

  const dispute = await Dispute.findById(req.params.id);
  if (!dispute) return res.status(404).json({ message: 'Dispute not found.' });

  if (['resolved_customer', 'resolved_vendor', 'closed'].includes(dispute.status)) {
    return res.status(400).json({ message: `Dispute is already resolved (${dispute.status}).` });
  }

  const order = await Order.findById(dispute.orderId);
  if (!order) return res.status(404).json({ message: 'Order not found.' });

  const subOrder = order.subOrders.find((s) => s.vendorId.toString() === dispute.vendorId.toString());
  if (!subOrder) return res.status(404).json({ message: 'Suborder not found for this dispute.' });

  const amount = Math.round(Number(refundAmount !== undefined ? refundAmount : dispute.claimAmount || 0));
  assertIntegerKobo(amount, 'refundAmount');
  if (amount > subOrder.subtotal) {
    return res.status(400).json({
      message: `Refund amount (${formatNairaFromKobo(amount)}) cannot exceed suborder subtotal (${formatNairaFromKobo(subOrder.subtotal)}).`,
    });
  }

  dispute.adminDecision = {
    decision,
    reasoning,
    refundAmount: amount,
    decidedBy: req.admin._id,
    decidedAt: new Date(),
  };

  if (decision === 'favor_customer' || decision === 'split') {
    dispute.status = 'resolved_customer';
    dispute.resolvedAt = new Date();
    // Save dispute status FIRST / lock before financial transfer so concurrent retries cannot double-refund
    await dispute.save();

    if (amount > 0) {
      await addToCustomerWallet(
        dispute.customerId,
        amount,
        'refund',
        dispute.orderId,
        `Dispute resolved in your favor`
      );

      const wallet = await Wallet.findOne({ vendor: dispute.vendorId });
      if (wallet) {
        // Compute vendor clawback proportionally using exact stored subOrder vendorEarnedAmount
        const vendorNetTotal =
          typeof subOrder.vendorEarnedAmount === 'number' && subOrder.vendorEarnedAmount > 0
            ? subOrder.vendorEarnedAmount
            : Math.round(subOrder.subtotal * 0.95);
        const deduction =
          subOrder.subtotal > 0 ? Math.round((vendorNetTotal * amount) / subOrder.subtotal) : 0;

        wallet.refundClawbacks += deduction;
        await wallet.save();

        await WalletTransaction.create({
          walletId: wallet._id,
          type: 'refund_clawback',
          amount: -deduction,
          fee: 0,
          netAmount: -deduction,
          referenceId: order._id.toString(),
          description: `Refund clawback for dispute ${dispute._id}`,
          status: 'completed',
          balanceAfter: wallet.availableBalance,
        });
      }

      subOrder.status = amount >= subOrder.subtotal ? 'refunded' : 'partially_refunded';
      subOrder.statusHistory.push({
        status: subOrder.status,
        changedBy: req.admin._id,
        changedByModel: 'Admin',
        note: `Dispute resolved: ${decision}`,
      });
      await order.save();
    }
  } else {
    dispute.status = 'resolved_vendor';
    dispute.resolvedAt = new Date();
    await dispute.save();
  }

  await logAuditSafe({
    action: 'admin_dispute_decided',
    entity: 'Dispute',
    entityId: dispute._id,
    performedBy: req.admin,
    req,
    description: `Resolved dispute ${dispute._id} with decision "${decision}" (${formatNairaFromKobo(amount)})`,
    changes: { after: { decision, refundAmount: amount, status: dispute.status } },
  });

  await createUserNotification(
    dispute.customerId,
    'dispute_update',
    decision === 'favor_customer'
      ? 'Your dispute has been resolved in your favor. Refund issued.'
      : `Your dispute has been reviewed. Decision: ${decision.replace(/_/g, ' ')}.`,
    dispute.orderId,
    'order'
  );

  res.status(200).json({ success: true, dispute });
});

// ── GET /api/admin/disputes ───────────────────────────────────────────────────
const adminGetAllDisputes = expressAsyncHandler(async (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  const filter = {};
  if (status) filter.status = status;

  const skip = (Number(page) - 1) * Number(limit);
  const [disputes, total] = await Promise.all([
    Dispute.find(filter).populate('customerId', 'name email').populate('orderId', 'orderNumber').select('-messages').sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
    Dispute.countDocuments(filter),
  ]);
  res.status(200).json({ success: true, disputes, total });
});

// ── PUT /api/admin/disputes/:id/escalate ──────────────────────────────────────
const adminEscalateDispute = expressAsyncHandler(async (req, res) => {
  const { fraudReason } = req.body;
  const dispute = await Dispute.findById(req.params.id);
  if (!dispute) return res.status(404).json({ message: 'Dispute not found.' });

  dispute.status = 'escalated';
  dispute.escalatedAt = new Date();
  if (fraudReason) {
    dispute.isFraudFlagged = true;
    dispute.fraudReason = fraudReason;
  }

  await dispute.save();
  res.status(200).json({ success: true, dispute });
});

module.exports = {
  createDispute,
  getCustomerDisputes,
  getVendorDisputes,
  getDisputeById,
  addDisputeMessage,
  vendorRespondToDispute,
  adminDecideDispute,
  adminGetAllDisputes,
  adminEscalateDispute,
};
