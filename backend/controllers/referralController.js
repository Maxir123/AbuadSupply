const expressAsyncHandler = require('express-async-handler');
const crypto = require('crypto');
const Referral = require('../models/referralModel');
const User = require('../models/userModel');
const Loyalty = require('../models/loyaltyModel');
const SiteSetting = require('../models/siteSettingModel');
const { earnPoints } = require('./loyaltyController');

// ── Helper: generate a unique 8-char referral code attached to the USER record ──
const generateUniqueUserCode = async () => {
  let code, exists;
  do {
    code = crypto.randomBytes(4).toString('hex').toUpperCase();
    exists = await User.findOne({ referralCode: code });
  } while (exists);
  return code;
};

// Ensure a user has a referral code (idempotent — safe to call on every login)
const ensureUserHasReferralCode = async (userId) => {
  const user = await User.findById(userId);
  if (!user || user.referralCode) return user;
  const code = await generateUniqueUserCode();
  user.referralCode = code;
  await User.findByIdAndUpdate(userId, { referralCode: code });
  return user;
};

// ── GET /api/referrals/my ─────────────────────────────────────────────────────
const getReferralStats = expressAsyncHandler(async (req, res) => {
  // Ensure the caller always has a code
  const user = await ensureUserHasReferralCode(req.user._id);

  // Find all users who were referred by this user
  const referredUsers = await User.find({ referredBy: req.user._id }).select('name email createdAt role');

  // Fetch loyalty transactions for this user that are referral-related
  const loyalty = await Loyalty.findOne({ userId: req.user._id });
  const allTransactions = loyalty ? loyalty.transactions : [];
  
  // Filter for referral ledger entries to preserve UI backward compatibility
  const ledger = allTransactions
    .filter(t => t.source === 'vendor_referral')
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const stats = {
    total: referredUsers.length,
    vendorConversions: referredUsers.filter((u) => u.role === 'vendor').length,
    pointsBalance: loyalty ? loyalty.availablePoints : 0, // Master balance
    totalPointsEarned: ledger.reduce((sum, e) => sum + (e.points || 0), 0),
  };

  // Build referral list that the existing UI can consume
  const referrals = referredUsers.map((ru) => {
    const ledgerEntry = ledger.find(
      (l) => l.referredUserId?.toString() === ru._id.toString()
    );
    return {
      refereeId: ru,
      registeredAt: ru.createdAt,
      status: ru.role === 'vendor' ? 'rewarded' : 'registered',
      referrerReward: ledgerEntry
        ? { type: 'points', amount: ledgerEntry.points, issued: true, issuedAt: ledgerEntry.createdAt }
        : { type: 'points', amount: 0, issued: false },
    };
  });

  res.status(200).json({
    success: true,
    referralCode: user.referralCode,
    stats,
    referrals,
    ledger, // Sending back filtered referral ledger for UI
  });
});

// ── POST /api/referrals/generate ──────────────────────────────────────────────
// Kept for backwards-compat; getReferralStats now does this automatically
const generateReferralCode = expressAsyncHandler(async (req, res) => {
  const user = await ensureUserHasReferralCode(req.user._id);
  res.status(200).json({ success: true, referralCode: user.referralCode });
});

// ── GET /api/referrals/validate/:code ─────────────────────────────────────────
const validateReferralCode = expressAsyncHandler(async (req, res) => {
  const owner = await User.findOne({ referralCode: req.params.code });
  if (!owner) return res.status(404).json({ valid: false, message: 'Invalid referral code.' });
  res.status(200).json({ valid: true, ownerName: owner.name });
});

// ── POST /api/referrals/apply ─────────────────────────────────────────────────
// Called after a new user registers to link them to a referrer
const applyReferral = expressAsyncHandler(async (req, res) => {
  const { referralCode } = req.body;
  const newUserId = req.user._id;

  if (!referralCode) return res.status(400).json({ message: 'referralCode is required.' });

  const referrer = await User.findOne({ referralCode });
  if (!referrer) return res.status(404).json({ message: 'Invalid referral code.' });
  if (referrer._id.toString() === newUserId.toString()) {
    return res.status(400).json({ message: 'You cannot use your own referral code.' });
  }

  const newUser = await User.findById(newUserId);
  if (newUser.referredBy) {
    return res.status(400).json({ message: 'A referral has already been applied to your account.' });
  }

  newUser.referredBy = referrer._id;
  await newUser.save();

  // Give referee a signup bonus for using the code! (50 points)
  await earnPoints(newUserId, 50, 'Referral Signup Bonus', null, 'signup_bonus', referrer._id);

  res.status(200).json({ success: true, message: 'Referral applied successfully!' });
});

// ── Internal: called by vendor approval flow ──────────────────────────────────
// Awards points to the referrer when the referred user becomes a vendor
const rewardVendorConversion = async (newVendorUserId) => {
  try {
    const newVendor = await User.findById(newVendorUserId);
    if (!newVendor || !newVendor.referredBy) return; // Not a referred user

    const referrer = await User.findById(newVendor.referredBy);
    if (!referrer) return;

    // Check we haven't already rewarded this conversion via the unified loyalty ledger
    const referrerLoyalty = await Loyalty.findOne({ userId: referrer._id });
    if (referrerLoyalty) {
      const alreadyRewarded = referrerLoyalty.transactions.some(
        (t) => t.source === 'vendor_referral' && t.referredUserId?.toString() === newVendorUserId.toString()
      );
      if (alreadyRewarded) return;
    }

    // Pull reward amount from site settings (default 100)
    const settings = await SiteSetting.findOne().lean();
    const points = settings?.featureFlags?.vendorConversionPoints ?? 100;

    // Credit points via unified loyalty ledger
    await earnPoints(
      referrer._id, 
      points, 
      `Vendor Onboarding Reward — ${newVendor.name || newVendorUserId} became a vendor`, 
      null, 
      'vendor_referral', 
      newVendorUserId
    );

    console.log(`[Referral] Awarded ${points} points to user ${referrer._id} for vendor conversion of ${newVendorUserId}`);
  } catch (err) {
    // Non-fatal — log and continue
    console.error('[Referral] rewardVendorConversion error:', err.message);
  }
};

// ── GET /api/admin/referrals ──────────────────────────────────────────────────
const adminGetReferrals = expressAsyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const skip = (Number(page) - 1) * Number(limit);

  // We need to aggregate loyalty transactions that are vendor_referrals
  const matchStage = { $match: { "transactions.source": "vendor_referral" } };
  const unwindStage = { $unwind: "$transactions" };
  const matchAgainStage = { $match: { "transactions.source": "vendor_referral" } };
  
  const pipeline = [
    unwindStage,
    matchAgainStage,
    { $sort: { "transactions.createdAt": -1 } },
    { $skip: skip },
    { $limit: Number(limit) },
    {
      $lookup: {
        from: "users",
        localField: "userId",
        foreignField: "_id",
        as: "referrerUser"
      }
    },
    {
      $lookup: {
        from: "users",
        localField: "transactions.referredUserId",
        foreignField: "_id",
        as: "referredUser"
      }
    },
    { $unwind: { path: "$referrerUser", preserveNullAndEmptyArrays: true } },
    { $unwind: { path: "$referredUser", preserveNullAndEmptyArrays: true } },
    {
      $project: {
        _id: "$transactions._id",
        userId: { _id: "$referrerUser._id", name: "$referrerUser.name", email: "$referrerUser.email", referralCode: "$referrerUser.referralCode" },
        referredUserId: { _id: "$referredUser._id", name: "$referredUser.name", email: "$referredUser.email" },
        pointsEarned: "$transactions.points",
        reason: "$transactions.reason",
        source: "$transactions.source",
        createdAt: "$transactions.createdAt"
      }
    }
  ];

  const ledger = await Loyalty.aggregate(pipeline);

  // Count total using a simpler pipeline
  const countPipeline = [
    unwindStage,
    matchAgainStage,
    { $count: "total" }
  ];
  const countResult = await Loyalty.aggregate(countPipeline);
  const total = countResult.length > 0 ? countResult[0].total : 0;

  res.status(200).json({ success: true, ledger, total });
});

module.exports = {
  generateReferralCode,
  getReferralStats,
  validateReferralCode,
  applyReferral,
  rewardVendorConversion,
  adminGetReferrals,
  ensureUserHasReferralCode,
};
