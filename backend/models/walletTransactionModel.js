const mongoose = require('mongoose');
const { koboField } = require('../core/money');

const walletTransactionSchema = new mongoose.Schema(
  {
    walletId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Wallet',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: [
        'sale',
        'commission',
        'withdrawal',
        'refund',
        'adjustment',
        'sponsored_fee',
        'registration_fee',
        'payout',
        'order_credit',
        'escrow_release',
        'withdrawal_requested',
        'withdrawal_paid',
        'withdrawal_failed',
        'refund_clawback',
        'reconciliation_adjustment',
      ],
      required: true,
    },
    amount: koboField({ required: true, allowNegative: true }),
    fee: koboField({ defaultValue: 0 }),
    netAmount: koboField({ required: true, allowNegative: true }),
    referenceId: { type: String, index: true },
    description: { type: String },
    status: {
      type: String,
      enum: ['pending', 'processing', 'cleared', 'failed', 'cancelled', 'completed'],
      default: 'pending',
    },
    balanceAfter: koboField({ allowNegative: true }),
    metadata: { type: mongoose.Schema.Types.Mixed },
  },
  { timestamps: true }
);

walletTransactionSchema.index({ walletId: 1, createdAt: -1 });
walletTransactionSchema.index({ walletId: 1, type: 1, referenceId: 1 });
walletTransactionSchema.index({ type: 1 });
walletTransactionSchema.index({ status: 1 });

module.exports = mongoose.model('WalletTransaction', walletTransactionSchema);
