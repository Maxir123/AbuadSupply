const mongoose = require('mongoose');
const { koboField } = require('../core/money');

const walletSchema = new mongoose.Schema(
  {
    vendor: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', required: true, unique: true },
    totalRevenue: koboField({ defaultValue: 0 }),
    pendingBalance: koboField({ defaultValue: 0 }),
    availableBalance: koboField({ defaultValue: 0 }),
    totalWithdrawn: koboField({ defaultValue: 0 }),
    refundClawbacks: koboField({ defaultValue: 0 }),
    totalCommissionDeducted: koboField({ defaultValue: 0 }),
    currency: { type: String, default: 'NGN' },
    isActive: { type: Boolean, default: true },
    lastTransactionAt: { type: Date },
  },
  { timestamps: true }
);

// Recompute availableBalance deterministically from integer kobo ledgers before save
walletSchema.pre('save', function (next) {
  if (
    this.isModified('totalRevenue') ||
    this.isModified('totalWithdrawn') ||
    this.isModified('refundClawbacks') ||
    this.isModified('pendingBalance') ||
    this.isNew
  ) {
    this.availableBalance = Math.max(
      0,
      Math.round(this.totalRevenue - this.totalWithdrawn - this.refundClawbacks - this.pendingBalance)
    );
  }
  next();
});

const Wallet = mongoose.model('Wallet', walletSchema);

module.exports = Wallet;
