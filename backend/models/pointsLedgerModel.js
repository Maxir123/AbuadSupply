const mongoose = require('mongoose');

const pointsLedgerSchema = new mongoose.Schema(
  {
    // The user who earned the points
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    // The new vendor whose conversion triggered the reward (null for other point types)
    referredUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    pointsEarned: {
      type: Number,
      required: true,
    },
    // Human-readable reason for this credit/debit
    reason: {
      type: String,
      required: true,
      default: 'Vendor Onboarding Reward',
    },
    // Source of the transaction for filtering
    source: {
      type: String,
      enum: ['vendor_referral', 'admin_grant', 'redemption', 'other'],
      default: 'vendor_referral',
    },
  },
  {
    timestamps: true,
  }
);

pointsLedgerSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('PointsLedger', pointsLedgerSchema);
