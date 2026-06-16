const mongoose = require("mongoose");

const vendorApplicationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  fullName: { type: String, required: true },
  matricNumber: { type: String, required: true, unique: true },
  department: { type: String, required: true },
  phoneNumber: { type: String, required: true },
  studentIdCard: {
    url: { type: String, required: true },
    publicId: { type: String },
    mimeType: { type: String },
    originalName: { type: String },
    fileSize: { type: Number },
  },
  // AI Verification Results
  aiVerification: {
    status: {
      type: String,
      enum: ["pending", "processing", "completed", "failed"],
      default: "pending",
    },
    isIdDetected: { type: Boolean, default: false },
    isFakeDetected: { type: Boolean, default: false },
    confidenceScore: { type: Number, default: 0 },
    extractedMatricNumber: { type: String },
    matricNumberMatch: { type: Boolean, default: false },
    isDuplicateId: { type: Boolean, default: false },
    isPreviouslyVerified: { type: Boolean, default: false },
    fraudFlags: [{ type: String }],
    ocrRaw: { type: String },
    ocrConfidence: { type: Number },
    processingTime: { type: Number }, // ms
    modelVersion: { type: String },
    errors: [{ message: String, code: String }],
  },
  // Payment
  registrationFee: {
    amount: { type: Number, default: 2500 }, // ₦2,500
    currency: { type: String, default: "NGN" },
    paystackReference: { type: String },
    paidAt: { type: Date },
    status: { type: String, enum: ["pending", "paid", "failed", "refunded"], default: "pending" },
  },
  // Status and Review
  status: {
    type: String,
    enum: ["draft", "submitted", "under_review", "approved", "rejected"],
    default: "draft",
  },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Admin" },
  reviewedAt: { type: Date },
  rejectionReason: { type: String },
  adminNotes: { type: String },
  // Timelines
  statusHistory: [{
    status: String,
    changedBy: { type: mongoose.Schema.Types.ObjectId, refPath: "statusHistory.changedByModel" },
    changedByModel: { type: String, enum: ["Admin", "User", "System"] },
    note: String,
    changedAt: { type: Date, default: Date.now },
  }],
  submittedAt: { type: Date },
  createdAt: { type: Date, default: Date.now },
}, { timestamps: true });

vendorApplicationSchema.index({ status: 1, createdAt: -1 });
vendorApplicationSchema.index({ matricNumber: 1 }, { unique: true });
vendorApplicationSchema.index({ "aiVerification.status": 1 });

module.exports = mongoose.model("VendorApplication", vendorApplicationSchema);
