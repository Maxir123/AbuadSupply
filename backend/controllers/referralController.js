const expressAsyncHandler = require('express-async-handler');
const crypto = require('crypto');
const Referral = require('../models/referralModel');
const { addToCustomerWallet } = require('./customerWalletController');
const { earnPoints } = require('./loyaltyController');

// Helper: generate a unique 8-char referral code
const generateUniqueCode = async () => {
  let code, exists;
  do {
    code = crypto.randomBytes(4).toString('hex').toUpperCase();
    exists = await Referral.findOne({ referralCode: code });
  } while (exists);
  return code;
};

// ── POST /api/referrals/generate ──────────────────────────────────────────────
const generateReferralCode = expressAsyncHandler(async (req, res) => {
  const userId = req.user._id;

  // Check if user already has an active referral
  const existing = await Referral.findOne({ referrerId: userId, status: { $in: ['pending', 'registered', 'first_purchase'] } });
  if (existing) {
    return res.status(200).json({ success: true, referralCode: existing.referralCode, referral: existing });
  }

  const referralCode = await generateUniqueCode();
  const referral = await Referral.create({
    referrerId: userId,
    referralCode,
    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
    referrerReward: { type: 'points', amount: 200 },
    refereeReward: { type: 'wallet_credit', amount: 500 },
  });

  res.status(201).json({ success: true, referralCode, referral });
});

// ── GET /api/referrals/my ─────────────────────────────────────────────────────
const getReferralStats = expressAsyncHandler(async (req, res) => {
  const referrals = await Referral.find({ referrerId: req.user._id })
    .populate('refereeId', 'name email')
    .sort({ createdAt: -1 });

  const stats = {
    total: referrals.length,
    rewarded: referrals.filter((r) => r.status === 'rewarded').length,
    pending: referrals.filter((r) => r.status === 'pending').length,
  };

  res.status(200).json({ success: true, stats, referrals });
});

// ── GET /api/referrals/validate/:code ─────────────────────────────────────────
const validateReferralCode = expressAsyncHandler(async (req, res) => {
  const referral = await Referral.findOne({ referralCode: req.params.code, status: 'pending' });
  if (!referral) return res.status(404).json({ valid: false, message: 'Invalid or expired referral code.' });
  if (referral.expiresAt && referral.expiresAt < new Date()) {
    await Referral.findByIdAndUpdate(referral._id, { status: 'expired' });
    return res.status(400).json({ valid: false, message: 'This referral code has expired.' });
  }
  res.status(200).json({ valid: true, refereeReward: referral.refereeReward });
});

// ── POST /api/referrals/apply ─────────────────────────────────────────────────
const applyReferral = expressAsyncHandler(async (req, res) => {
  const { referralCode } = req.body;
  const refereeId = req.user._id;

  if (!referralCode) return res.status(400).json({ message: 'referralCode is required.' });

  const referral = await Referral.findOne({ referralCode });
  if (!referral) return res.status(404).json({ message: 'Invalid referral code.' });
  if (referral.status !== 'pending') return res.status(400).json({ message: 'This referral code has already been used or expired.' });
  if (referral.referrerId.toString() === refereeId.toString()) {
    return res.status(400).json({ message: 'You cannot use your own referral code.' });
  }

  referral.refereeId = refereeId;
  referral.status = 'registered';
  referral.registeredAt = new Date();
  await referral.save();

  // Issue referee reward (wallet credit)
  if (referral.refereeReward?.amount > 0) {
    await addToCustomerWallet(refereeId, referral.refereeReward.amount, 'referral_bonus', null, `Welcome bonus from referral code ${referralCode}`);
    referral.refereeReward.issued = true;
    referral.refereeReward.issuedAt = new Date();
  }

  // Issue referrer reward (points)
  if (referral.referrerReward?.amount > 0) {
    await earnPoints(referral.referrerId, referral.referrerReward.amount, `Referral reward — ${req.user.name || refereeId} joined`, null);
    referral.referrerReward.issued = true;
    referral.referrerReward.issuedAt = new Date();
    referral.status = 'rewarded';
  }

  await referral.save();
  res.status(200).json({ success: true, message: 'Referral applied successfully!', referral });
});

// ── GET /api/admin/referrals ──────────────────────────────────────────────────
const adminGetReferrals = expressAsyncHandler(async (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  const filter = {};
  if (status) filter.status = status;

  const skip = (Number(page) - 1) * Number(limit);
  const [referrals, total] = await Promise.all([
    Referral.find(filter)
      .populate('referrerId', 'name email')
      .populate('refereeId', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit)),
    Referral.countDocuments(filter),
  ]);

  res.status(200).json({ success: true, referrals, total });
});

module.exports = {
  generateReferralCode,
  getReferralStats,
  validateReferralCode,
  applyReferral,
  adminGetReferrals,
};
