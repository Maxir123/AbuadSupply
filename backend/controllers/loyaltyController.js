const expressAsyncHandler = require('express-async-handler');
const Loyalty = require('../models/loyaltyModel');
const { addToCustomerWallet } = require('./customerWalletController');

// ─── Internal helper: earn loyalty points ────────────────────────────────────
// Exported so orderController and others can call after purchases.
const earnPoints = async (userId, points, reason, orderId = null, source = 'earn', referredUserId = null) => {
  if (!userId || !points || points <= 0) return null;

  let loyalty = await Loyalty.findOne({ userId });
  if (!loyalty) {
    loyalty = await Loyalty.create({ userId });
  }

  loyalty.totalPoints += points;
  loyalty.availablePoints += points;
  loyalty.transactions.push({
    type: 'earn',
    points,
    reason: reason || 'Purchase reward',
    source,
    referredUserId,
    relatedOrderId: orderId || null,
    balance: loyalty.availablePoints,
  });

  loyalty.recalculateVip();
  await loyalty.save();
  return loyalty;
};

// ── GET /api/loyalty ──────────────────────────────────────────────────────────
const getLoyaltyAccount = expressAsyncHandler(async (req, res) => {
  let loyalty = await Loyalty.findOne({ userId: req.user._id });
  if (!loyalty) {
    loyalty = await Loyalty.create({ userId: req.user._id });
  }
  const { transactions, ...loyaltyData } = loyalty.toObject();
  res.status(200).json({ success: true, loyalty: loyaltyData });
});

// ── GET /api/loyalty/transactions ─────────────────────────────────────────────
const getLoyaltyTransactions = expressAsyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const skip = (Number(page) - 1) * Number(limit);

  const loyalty = await Loyalty.findOne({ userId: req.user._id });
  if (!loyalty) return res.status(200).json({ success: true, transactions: [], total: 0 });

  const allTx = loyalty.transactions.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const total = allTx.length;
  const paginated = allTx.slice(skip, skip + Number(limit));

  res.status(200).json({ success: true, transactions: paginated, total, page: Number(page) });
});

// ── POST /api/loyalty/redeem ──────────────────────────────────────────────────
// Convert points → wallet credit. Rate: 100 points = ₦100
const redeemPoints = expressAsyncHandler(async (req, res) => {
  const { points } = req.body;
  if (!points || points <= 0) {
    return res.status(400).json({ message: 'points must be a positive number.' });
  }

  const loyalty = await Loyalty.findOne({ userId: req.user._id });
  if (!loyalty || loyalty.availablePoints < points) {
    return res.status(400).json({ message: 'Insufficient loyalty points.' });
  }

  const POINTS_TO_NAIRA = 1; // 1 point = ₦1
  const creditAmount = points * POINTS_TO_NAIRA;

  loyalty.availablePoints -= points;
  loyalty.redeemedPoints += points;
  loyalty.transactions.push({
    type: 'redeem',
    points: -points,
    reason: `Redeemed ${points} points for ₦${creditAmount} wallet credit`,
    balance: loyalty.availablePoints,
  });
  loyalty.recalculateVip();
  await loyalty.save();

  // Credit customer wallet
  await addToCustomerWallet(req.user._id, creditAmount, 'loyalty_reward', null, `Loyalty redemption: ${points} points → ₦${creditAmount}`);

  res.status(200).json({ success: true, message: `Successfully redeemed ${points} points for ₦${creditAmount} wallet credit.`, creditAmount });
});

// ── GET /api/admin/loyalty ────────────────────────────────────────────────────
const adminGetAllLoyalty = expressAsyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const skip = (Number(page) - 1) * Number(limit);
  const [accounts, total] = await Promise.all([
    Loyalty.find()
      .populate('userId', 'name email')
      .select('-transactions')
      .sort({ totalPoints: -1 })
      .skip(skip)
      .limit(Number(limit)),
    Loyalty.countDocuments(),
  ]);
  res.status(200).json({ success: true, accounts, total });
});

// ── PUT /api/admin/loyalty/:id/adjust ────────────────────────────────────────
const adminAdjustLoyalty = expressAsyncHandler(async (req, res) => {
  const { points, type, reason } = req.body;
  if (!points || points <= 0 || !['earn', 'redeem', 'adjustment'].includes(type)) {
    return res.status(400).json({ message: 'Valid points and type (earn|redeem|adjustment) are required.' });
  }

  const loyalty = await Loyalty.findById(req.params.id);
  if (!loyalty) return res.status(404).json({ message: 'Loyalty account not found.' });

  if (type === 'redeem') {
    if (loyalty.availablePoints < points) return res.status(400).json({ message: 'Insufficient points.' });
    loyalty.availablePoints -= points;
    loyalty.redeemedPoints += points;
  } else {
    loyalty.totalPoints += points;
    loyalty.availablePoints += points;
  }

  loyalty.transactions.push({
    type: type === 'earn' ? 'earn' : type === 'redeem' ? 'redeem' : 'adjustment',
    points: type === 'redeem' ? -points : points,
    reason: reason || 'Admin adjustment',
    balance: loyalty.availablePoints,
  });

  loyalty.recalculateVip();
  await loyalty.save();
  res.status(200).json({ success: true, loyalty });
});

module.exports = {
  earnPoints,
  getLoyaltyAccount,
  getLoyaltyTransactions,
  redeemPoints,
  adminGetAllLoyalty,
  adminAdjustLoyalty,
};
