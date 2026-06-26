const mongoose = require("mongoose");
const slugify = require("slugify");

// ==========================================
// 1. VARIANT SCHEMA
// ==========================================
const variantSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Product",
    required: true,
  },
  sku: { type: String, unique: true, sparse: true },
  barcode: { type: String },
  price: { type: Number, required: true },
  compareAtPrice: { type: Number },
  costPrice: { type: Number },
  stock: { type: Number, required: true, default: 0 },
  weight: { type: Number },
  weightUnit: { type: String, enum: ["g", "kg", "lb", "oz"], default: "g" },
  isActive: { type: Boolean, default: true },
  images: [{ url: String, alt: String }],
  attributes: {
    type: Map,
    of: mongoose.Schema.Types.Mixed,
  },
  // For digital products
  digitalFile: {
    url: String,
    publicId: String,
    fileSize: Number,
    mimeType: String,
    downloadLimit: { type: Number, default: 0 },
    licenseKey: String,
  },
  // Shipping
  shipping: {
    width: Number,
    height: Number,
    length: Number,
    weight: Number,
    requiresShipping: { type: Boolean, default: true },
    shippingClass: String,
    freeShipping: { type: Boolean, default: false },
    flatRate: Number,
  },
  // Rental specific
  rentalPeriod: {
    type: String,
    enum: ["hourly", "daily", "weekly", "monthly"],
  },
  rentalPrice: Number,
  deposit: Number,
  // Subscription specific
  subscriptionInterval: { type: String, enum: ["day", "week", "month", "year"] },
  subscriptionIntervalCount: { type: Number, default: 1 },
  trialPeriodDays: { type: Number, default: 0 },
  // Auction specific
  reservePrice: Number,
  bidIncrement: Number,
  // Pre-order
  preOrderDate: Date,
  // Crowdfunding
  fundingGoal: Number,
  fundingCurrent: { type: Number, default: 0 },
  minFundingAmount: Number,
  maxFundingAmount: Number,
  // Affiliate
  affiliateCommission: { type: Number },
  affiliateCommissionType: { type: String, enum: ["percentage", "fixed"] },
}, { timestamps: true });

variantSchema.index({ product: 1, sku: 1 });
variantSchema.index({ barcode: 1 });
variantSchema.index({ "attributes.color": 1 });
variantSchema.index({ "attributes.size": 1 });

module.exports = mongoose.model("ProductVariant", variantSchema);