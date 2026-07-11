const mongoose = require('mongoose');

const customerWalletTransactionSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['credit', 'debit'],
    required: true,
  },
  source: {
    type: String,
    enum: ['refund', 'cashback', 'gift_card', 'promo_credit', 'referral_bonus', 'loyalty_reward', 'checkout_payment', 'manual_adjustment'],
    required: true,
  },
  amount: { type: Number, required: true },
  description: { type: String },
  relatedOrderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
  relatedReturnId: { type: mongoose.Schema.Types.ObjectId, ref: 'Return' },
  relatedDisputeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Dispute' },
  reference: { type: String },
  balance: { type: Number }, // balance after this transaction
  status: { type: String, enum: ['pending', 'completed', 'failed'], default: 'completed' },
  createdAt: { type: Date, default: Date.now },
});

const customerWalletSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
  balance: { type: Number, default: 0 },
  pendingBalance: { type: Number, default: 0 },
  totalCredited: { type: Number, default: 0 },
  totalDebited: { type: Number, default: 0 },
  currency: { type: String, default: 'NGN' },
  isActive: { type: Boolean, default: true },
  lastTransactionAt: { type: Date },
  transactions: [customerWalletTransactionSchema],
}, { timestamps: true });

module.exports = mongoose.model('CustomerWallet', customerWalletSchema);
