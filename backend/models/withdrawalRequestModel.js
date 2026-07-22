const mongoose = require("mongoose");

const withdrawalRequestSchema = new mongoose.Schema({
  vendorId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: "Vendor", 
    required: true,
    index: true
  },
  amount: { type: Number, required: true },
  fee: { type: Number, default: 0 },
  netAmount: { type: Number },
  
  // Snapshot at time of request, do NOT just link in case they change it later
  bankAccountDetails: {
    accountName: { type: String },
    bankName: { type: String },
    accountNumber: { type: String },
    recipientCode: { type: String },
  },
  
  status: {
    type: String,
    enum: ["pending", "processing", "approved", "paid", "failed", "cancelled"],
    default: "pending",
  },
  paystackTransferId: { type: String },
  adminNotes: { type: String },
  
  processedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Admin" },
  processedAt: { type: Date },
  reference: { type: String },
  metadata: { type: mongoose.Schema.Types.Mixed },
}, { timestamps: true });

withdrawalRequestSchema.index({ vendorId: 1, status: 1 });
withdrawalRequestSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model("WithdrawalRequest", withdrawalRequestSchema);
