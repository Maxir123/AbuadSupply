const mongoose = require("mongoose");

const walletTransactionSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ["sale", "commission", "withdrawal", "refund", "adjustment", "sponsored_fee", "registration_fee"],
    required: true,
  },
  amount: { type: Number, required: true },
  fee: { type: Number, default: 0 },
  netAmount: { type: Number, required: true },
  reference: { type: String },
  description: { type: String },
  status: {
    type: String,
    enum: ["pending", "completed", "failed", "cancelled"],
    default: "completed",
  },
  order: { type: mongoose.Schema.Types.ObjectId, ref: "Order" },
  balance: { type: Number }, // balance after transaction
  metadata: { type: mongoose.Schema.Types.Mixed },
  createdAt: { type: Date, default: Date.now },
});

const withdrawalSchema = new mongoose.Schema({
  vendor: { type: mongoose.Schema.Types.ObjectId, ref: "Vendor", required: true },
  amount: { type: Number, required: true },
  fee: { type: Number, default: 0 },
  netAmount: { type: Number },
  accountName: { type: String },
  bankName: { type: String },
  accountNumber: { type: String },
  status: {
    type: String,
    enum: ["pending", "processing", "approved", "paid", "failed", "cancelled"],
    default: "pending",
  },
  adminNote: { type: String },
  processedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Admin" },
  processedAt: { type: Date },
  reference: { type: String },
  metadata: { type: mongoose.Schema.Types.Mixed },
}, { timestamps: true });

withdrawalSchema.index({ vendor: 1, status: 1 });
withdrawalSchema.index({ status: 1, createdAt: -1 });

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
  transactions: [walletTransactionSchema],
}, { timestamps: true });

walletSchema.index({ vendor: 1 });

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
const Withdrawal = mongoose.model("Withdrawal", withdrawalSchema);

module.exports = { Wallet, Withdrawal };
