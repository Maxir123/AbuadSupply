const mongoose = require("mongoose");

const walletSchema = new mongoose.Schema({
  vendor: { type: mongoose.Schema.Types.ObjectId, ref: "Vendor", required: true, unique: true },
  balance: { type: Number, default: 0 },
  pendingBalance: { type: Number, default: 0 }, // earnings not yet available
  availableBalance: { type: Number, default: 0 }, // earnings ready for withdrawal
  totalEarned: { type: Number, default: 0 },
  totalWithdrawn: { type: Number, default: 0 },
  totalCommissionDeducted: { type: Number, default: 0 },
  currency: { type: String, default: "NGN" },
  isActive: { type: Boolean, default: true },
  lastTransactionAt: { type: Date },
}, { timestamps: true });

// Update balance fields before save
walletSchema.pre("save", function (next) {
  // Use getter-safe values. If this is a new doc with defaults, availableBalance 
  // computed here will be 0-0=0 which is correct.
  if (this.isModified("balance") || this.isModified("pendingBalance")) {
    this.availableBalance = Math.max(0, this.balance - this.pendingBalance);
  }
  next();
});

const Wallet = mongoose.model("Wallet", walletSchema);

module.exports = Wallet;
