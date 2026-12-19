const mongoose = require('mongoose');
const { koboField } = require('../core/money');

const customerWalletTransactionSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['credit', 'debit'],
    required: true,
  },
  source: {
    type: String,
    enum: ['refund', 'cashback', 'gift_card', 'promo_credit', 'checkout_payment', 'manual_adjustment'],
    required: true,
  },
  amount: koboField({ required: true }),
  description: { type: String },
  relatedOrderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
  relatedDisputeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Dispute' },
  reference: { type: String },
  balance: koboField(),
  status: { type: String, enum: ['pending', 'completed', 'failed'], default: 'completed' },
  createdAt: { type: Date, default: Date.now },
});

const customerWalletSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    balance: koboField({ defaultValue: 0 }),
    pendingBalance: koboField({ defaultValue: 0 }),
    totalCredited: koboField({ defaultValue: 0 }),
    totalDebited: koboField({ defaultValue: 0 }),
    currency: { type: String, default: 'NGN' },
    isActive: { type: Boolean, default: true },
    lastTransactionAt: { type: Date },
    transactions: [customerWalletTransactionSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model('CustomerWallet', customerWalletSchema);
