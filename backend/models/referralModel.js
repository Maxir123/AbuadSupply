const mongoose = require('mongoose');

const referralSchema = new mongoose.Schema({
  referrerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  refereeId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  referralCode: { type: String, required: true, unique: true, index: true },
  status: {
    type: String,
    enum: ['pending', 'registered', 'first_purchase', 'rewarded', 'expired', 'fraud_flagged'],
    default: 'pending',
    index: true,
  },
  referrerReward: {
    type: { type: String, enum: ['points', 'wallet_credit', 'discount'] },
    amount: Number,
    issued: { type: Boolean, default: false },
    issuedAt: Date,
  },
  refereeReward: {
    type: { type: String, enum: ['points', 'wallet_credit', 'discount'] },
    amount: Number,
    issued: { type: Boolean, default: false },
    issuedAt: Date,
  },
  fraudFlags: [{ flag: String, detectedAt: Date }],
  registeredAt: Date,
  firstPurchaseAt: Date,
  expiresAt: Date,
}, { timestamps: true });

referralSchema.index({ referrerId: 1, status: 1 });

module.exports = mongoose.model('Referral', referralSchema);
