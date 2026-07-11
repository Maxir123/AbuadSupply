const expressAsyncHandler = require('express-async-handler');
const Return = require('../models/returnModel');
const Order = require('../models/orderModel');
const { addToCustomerWallet } = require('./customerWalletController');
const { createUserNotification } = require('./userNotificationController');

// ── POST /api/returns ─────────────────────────────────────────────────────────
const createReturn = expressAsyncHandler(async (req, res) => {
  const { orderId, subOrderVendorId, vendorId, items, reason, description, refundAmount, refundType } = req.body;
  const customerId = req.user._id;

  if (!orderId || !vendorId || !reason || !items || items.length === 0) {
    return res.status(400).json({ message: 'orderId, vendorId, reason, and items are required.' });
  }

  // Validate order exists and belongs to customer
  const order = await Order.findById(orderId);
  if (!order) return res.status(404).json({ message: 'Order not found.' });
  if (order.user.toString() !== customerId.toString()) {
    return res.status(403).json({ message: 'Unauthorized: this is not your order.' });
  }

  // Must be at least partially delivered
  const deliveredStatuses = ['delivered', 'completed', 'partially_delivered'];
  const hasDeliveredSubOrder = order.subOrders?.some(
    (so) => so.vendorId.toString() === vendorId.toString() && deliveredStatuses.includes(so.status)
  );
  if (!hasDeliveredSubOrder && !deliveredStatuses.includes(order.status)) {
    return res.status(400).json({ message: 'Returns can only be requested for delivered orders.' });
  }

  // No existing open return for same order + vendor
  const existingReturn = await Return.findOne({ orderId, customerId, vendorId, status: { $nin: ['rejected', 'completed'] } });
  if (existingReturn) {
    return res.status(409).json({ message: 'A return request already exists for this order/vendor.' });
  }

  const newReturn = await Return.create({
    orderId,
    subOrderVendorId,
    customerId,
    vendorId,
    items,
    reason,
    description,
    refundAmount: refundAmount || 0,
    refundType: refundType || 'full',
    statusHistory: [{ status: 'pending', changedBy: customerId, changedByModel: 'User', note: 'Return requested by customer' }],
  });

  await createUserNotification(customerId, 'return_update', `Your return request for order #${order.orderNumber} has been submitted.`, orderId, 'order');
  res.status(201).json({ success: true, return: newReturn });
});

// ── GET /api/returns/my ───────────────────────────────────────────────────────
const getCustomerReturns = expressAsyncHandler(async (req, res) => {
  const returns = await Return.find({ customerId: req.user._id }).sort({ createdAt: -1 }).populate('orderId', 'orderNumber');
  res.status(200).json({ success: true, returns });
});

// ── GET /api/returns/:id ──────────────────────────────────────────────────────
const getReturnById = expressAsyncHandler(async (req, res) => {
  const ret = await Return.findById(req.params.id).populate('orderId', 'orderNumber');
  if (!ret) return res.status(404).json({ message: 'Return not found.' });

  const userId = req.user?._id?.toString();
  const vendorId = req.vendor?._id?.toString();
  const isAdmin = !!req.admin;

  const isCustomer = userId && ret.customerId.toString() === userId;
  const isVendorOwner = vendorId && ret.vendorId.toString() === vendorId;

  if (!isCustomer && !isVendorOwner && !isAdmin) {
    return res.status(403).json({ message: 'Unauthorized.' });
  }

  res.status(200).json({ success: true, return: ret });
});

// ── PUT /api/returns/:id/vendor-respond ───────────────────────────────────────
const vendorRespondToReturn = expressAsyncHandler(async (req, res) => {
  const { decision, vendorResponse, refundAmount } = req.body;
  if (!decision || !['approve', 'reject'].includes(decision)) {
    return res.status(400).json({ message: 'decision must be "approve" or "reject".' });
  }

  const ret = await Return.findById(req.params.id);
  if (!ret) return res.status(404).json({ message: 'Return not found.' });
  if (ret.vendorId.toString() !== req.vendor._id.toString()) {
    return res.status(403).json({ message: 'Unauthorized.' });
  }
  if (ret.status !== 'pending') {
    return res.status(400).json({ message: `Cannot respond to a return with status "${ret.status}".` });
  }

  const newStatus = decision === 'approve' ? 'approved' : 'rejected';
  ret.vendorDecision = decision;
  ret.vendorResponse = vendorResponse;
  ret.vendorDecidedAt = new Date();
  ret.status = newStatus;
  if (refundAmount) ret.refundAmount = refundAmount;

  ret.statusHistory.push({ status: newStatus, changedBy: req.vendor._id, changedByModel: 'Vendor', note: `Vendor ${decision}d the return` });

  // Auto-credit wallet if approved
  if (decision === 'approve' && ret.refundAmount > 0) {
    const wallet = await addToCustomerWallet(ret.customerId, ret.refundAmount, 'refund', ret.orderId, `Refund for return request`);
    ret.walletRefundId = wallet._id;
    ret.status = 'refunded';
    ret.statusHistory.push({ status: 'refunded', changedBy: req.vendor._id, changedByModel: 'Vendor', note: 'Wallet credited' });
  }

  await ret.save();

  await createUserNotification(
    ret.customerId,
    'return_update',
    decision === 'approve'
      ? `Your return request has been approved. ₦${ret.refundAmount} has been credited to your wallet.`
      : `Your return request has been rejected. Reason: ${vendorResponse || 'No reason provided'}`,
    ret.orderId,
    'order'
  );

  res.status(200).json({ success: true, return: ret });
});

// ── GET /api/admin/returns ────────────────────────────────────────────────────
const adminGetAllReturns = expressAsyncHandler(async (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  const filter = {};
  if (status) filter.status = status;

  const skip = (Number(page) - 1) * Number(limit);
  const [returns, total] = await Promise.all([
    Return.find(filter).populate('customerId', 'name email').populate('orderId', 'orderNumber').sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
    Return.countDocuments(filter),
  ]);
  res.status(200).json({ success: true, returns, total });
});

// ── PUT /api/admin/returns/:id ────────────────────────────────────────────────
const adminDecideReturn = expressAsyncHandler(async (req, res) => {
  const { decision, adminNote, refundAmount } = req.body;
  if (!decision || !['approve', 'reject'].includes(decision)) {
    return res.status(400).json({ message: 'decision must be "approve" or "reject".' });
  }

  const ret = await Return.findById(req.params.id);
  if (!ret) return res.status(404).json({ message: 'Return not found.' });

  ret.adminDecision = decision;
  ret.adminNote = adminNote;
  ret.adminDecidedBy = req.admin._id;
  ret.adminDecidedAt = new Date();
  if (refundAmount) ret.refundAmount = refundAmount;

  const newStatus = decision === 'approve' ? 'approved' : 'rejected';
  ret.status = newStatus;
  ret.statusHistory.push({ status: newStatus, changedBy: req.admin._id, changedByModel: 'Admin', note: `Admin ${decision}d the return` });

  if (decision === 'approve' && ret.refundAmount > 0) {
    await addToCustomerWallet(ret.customerId, ret.refundAmount, 'refund', ret.orderId, 'Admin-approved refund');
    ret.status = 'refunded';
    ret.statusHistory.push({ status: 'refunded', changedBy: req.admin._id, changedByModel: 'Admin', note: 'Wallet credited by admin' });
  }

  await ret.save();

  await createUserNotification(
    ret.customerId,
    'return_update',
    decision === 'approve' ? `Admin approved your return. ₦${ret.refundAmount} credited.` : `Admin rejected your return. Note: ${adminNote || ''}`,
    ret.orderId,
    'order'
  );

  res.status(200).json({ success: true, return: ret });
});

// ── POST /api/returns/:id/evidence ───────────────────────────────────────────
const uploadReturnEvidence = expressAsyncHandler(async (req, res) => {
  const { url, public_id } = req.body;
  if (!url) return res.status(400).json({ message: 'url is required.' });

  const ret = await Return.findOne({ _id: req.params.id, customerId: req.user._id });
  if (!ret) return res.status(404).json({ message: 'Return not found or unauthorized.' });

  ret.evidence.push({ url, public_id, uploadedAt: new Date() });
  await ret.save();

  res.status(200).json({ success: true, evidence: ret.evidence });
});

module.exports = {
  createReturn,
  getCustomerReturns,
  getReturnById,
  vendorRespondToReturn,
  adminGetAllReturns,
  adminDecideReturn,
  uploadReturnEvidence,
};
