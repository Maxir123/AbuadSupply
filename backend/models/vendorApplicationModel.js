const mongoose = require("mongoose");
const { koboField } = require("../core/money");

const vendorApplicationSchema = new mongoose.Schema({
  vendorType: { 
    type: String, 
    enum: ["standard", "individual", "business", "student", "external", "company", "organization", "faculty"], 
    default: "standard" 
  },
  
  // Base fields
  clerkUserId: { type: String, sparse: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: false },
  fullName: { type: String, required: true },
  phoneNumber: { type: String, required: true },
  email: { type: String, unique: true, sparse: true, lowercase: true, trim: true },
  
  // Student Vendor fields
  matricNumber: { type: String, sparse: true },
  department: { type: String },
  level: { type: String },
  faculty: { type: String },
  studentIdCard: {
    url: { type: String },
    publicId: { type: String },
    mimeType: { type: String },
    originalName: { type: String },
    fileSize: { type: Number },
  },
  selfieHoldingId: {
    url: { type: String },
    publicId: { type: String },
    mimeType: { type: String },
    originalName: { type: String },
    fileSize: { type: Number },
  },

  // External Vendor fields
  businessName: { type: String },
  businessType: { type: String },
  address: { type: String },
  state: { type: String },
  city: { type: String },
  cacNumber: { type: String },
  socialMediaUrl: { type: String },
  governmentId: {
    url: { type: String },
    publicId: { type: String },
    mimeType: { type: String },
    originalName: { type: String },
    fileSize: { type: Number },
  },
  utilityBill: {
    url: { type: String },
    publicId: { type: String },
    mimeType: { type: String },
    originalName: { type: String },
    fileSize: { type: Number },
  },
  cacCertificate: {
    url: { type: String },
    publicId: { type: String },
    mimeType: { type: String },
    originalName: { type: String },
    fileSize: { type: Number },
  },
  
  // Application notes (why they should be trusted)
  applicationNote: { type: String },

  // Payment (integer kobo)
  registrationFee: {
    amount: koboField({ defaultValue: 0 }),
    currency: { type: String, default: "NGN" },
    paystackReference: { type: String },
    paidAt: { type: Date },
    status: { type: String, enum: ["pending", "paid", "failed", "refunded"], default: "pending" },
  },
    
  // Payout Details
  bankName: { type: String },
  bankCode: { type: String },
  accountNumber: { type: String },
  accountName: { type: String },

  // Status and Review
  status: {
    type: String,
    enum: ["pending_payment", "payment_received", "pending_verification", "needs_more_info", "approved", "rejected"],
    default: "pending_payment",
  },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Admin" },
  reviewedAt: { type: Date },
  rejectionReason: { type: String },
  adminNotes: { type: String },
  verificationNotes: { type: String }, // Used when asking for more info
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



module.exports = mongoose.model("VendorApplication", vendorApplicationSchema);
