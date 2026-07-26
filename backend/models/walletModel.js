const mongoose = require("mongoose");

const walletSchema = new mongoose.Schema({
  vendor: { type: mongoose.Schema.Types.ObjectId, ref: "Vendor", required: true, unique: true },
  totalRevenue: { type: Number, default: 0 },
  pendingBalance: { type: Number, default: 0 }, // earnings not yet available
  availableBalance: { type: Number, default: 0 }, // earnings ready for withdrawal
  totalWithdrawn: { type: Number, default: 0 },
  refundClawbacks: { type: Number, default: 0 },
  totalCommissionDeducted: { type: Number, default: 0 },
  currency: { type: String, default: "NGN" },
  isActive: { type: Boolean, default: true },
  lastTransactionAt: { type: Date },
}, { timestamps: true });

// Update balance fields before save
walletSchema.pre("save", function (next) {
  // Compute available balance based strictly on accounting fields
  if (
    this.isModified("totalRevenue") || 
    this.isModified("totalWithdrawn") || 
    this.isModified("refundClawbacks") ||
    this.isModified("pendingBalance") ||
    this.isNew
  ) {
    this.availableBalance = Math.max(0, this.totalRevenue - this.totalWithdrawn - this.refundClawbacks - this.pendingBalance);
  }
  next();
});

const Wallet = mongoose.model("Wallet", walletSchema);

module.exports = Wallet;
