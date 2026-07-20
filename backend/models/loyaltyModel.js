const mongoose = require('mongoose');

const loyaltyTransactionSchema = new mongoose.Schema({
  type: { type: String, enum: ['earn', 'redeem', 'expire', 'bonus', 'adjustment'], required: true },
  points: { type: Number, required: true },
  reason: { type: String, required: true },
  source: { type: String, enum: ['order_reward', 'vendor_referral', 'signup_bonus', 'redemption', 'other'], default: 'other' },
  referredUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  relatedOrderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
  expiresAt: { type: Date },
  balance: { type: Number }, // points balance after this transaction
  createdAt: { type: Date, default: Date.now },
});

const loyaltySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
  totalPoints: { type: Number, default: 0 },
  availablePoints: { type: Number, default: 0 },
  redeemedPoints: { type: Number, default: 0 },
  expiredPoints: { type: Number, default: 0 },
  vipLevel: {
    type: String,
    enum: ['standard', 'silver', 'gold', 'diamond'],
    default: 'standard',
  },
  vipThresholds: {
    silver: { type: Number, default: 500 },
    gold: { type: Number, default: 2000 },
    diamond: { type: Number, default: 5000 },
  },
  totalSpent: { type: Number, default: 0 }, // in kobo, for VIP calculation
  birthday: { type: Date },
  referralCode: { type: String, unique: true, sparse: true },
  transactions: [loyaltyTransactionSchema],
}, { timestamps: true });

loyaltySchema.methods.recalculateVip = function () {
  const p = this.totalPoints;
  if (p >= this.vipThresholds.diamond) this.vipLevel = 'diamond';
  else if (p >= this.vipThresholds.gold) this.vipLevel = 'gold';
  else if (p >= this.vipThresholds.silver) this.vipLevel = 'silver';
  else this.vipLevel = 'standard';
};

module.exports = mongoose.model('Loyalty', loyaltySchema);
