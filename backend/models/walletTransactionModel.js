const mongoose = require("mongoose");

const walletTransactionSchema = new mongoose.Schema({
  walletId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Wallet",
    required: true,
    index: true,
  },
  type: {
    type: String,
    enum: ["sale", "commission", "withdrawal", "refund", "adjustment", "sponsored_fee", "registration_fee", "payout", "order_credit", "escrow_release", "withdrawal_requested", "withdrawal_paid", "withdrawal_failed", "refund_clawback", "reconciliation_adjustment"],
    required: true,
  },
  amount: { type: Number, required: true }, // Negative for deductions, positive for additions
  fee: { type: Number, default: 0 },
  netAmount: { type: Number, required: true },
  referenceId: { type: String, index: true }, // Order ID, Withdrawal ID, etc.
  description: { type: String },
  status: {
    type: String,
    enum: ["pending", "processing", "cleared", "failed", "cancelled", "completed"],
    default: "pending", 
  },
  balanceAfter: { type: Number }, // Snapshot of balance after transaction
  metadata: { type: mongoose.Schema.Types.Mixed },
}, { timestamps: true });

walletTransactionSchema.index({ walletId: 1, createdAt: -1 });
walletTransactionSchema.index({ type: 1 });
walletTransactionSchema.index({ status: 1 });

module.exports = mongoose.model("WalletTransaction", walletTransactionSchema);
