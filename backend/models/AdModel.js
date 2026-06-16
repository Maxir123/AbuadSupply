const mongoose = require("mongoose");

const adPackageSchema = new mongoose.Schema({
  vendor: { type: mongoose.Schema.Types.ObjectId, ref: "Vendor", required: true },
  product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
  package: { type: String, enum: ["bronze", "silver", "gold", "platinum"], required: true },
  badge: { type: String, default: "Sponsored" },
  startDate: { type: Date, default: Date.now },
  expiresAt: { type: Date, required: true },
  status: { type: String, enum: ["active", "expired", "pending_payment", "cancelled"], default: "pending_payment" },
  paystackReference: String,
  amountPaid: { type: Number },
  autoRenew: { type: Boolean, default: false },
  impressions: { type: Number, default: 0 },
  clicks: { type: Number, default: 0 },
  dailyBudget: { type: Number },
  totalBudget: { type: Number },
}, { timestamps: true });

adPackageSchema.index({ vendor: 1, status: 1 });
adPackageSchema.index({ product: 1 });
adPackageSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const Ad = mongoose.model("Ad", adPackageSchema);

// Package pricing configuration
const adPackages = {
  bronze: { label: "Bronze", durationDays: 7, priceKobo: 500000, priority: 1 },
  silver: { label: "Silver", durationDays: 14, priceKobo: 1000000, priority: 2 },
  gold: { label: "Gold", durationDays: 30, priceKobo: 2000000, priority: 3 },
  platinum: { label: "Platinum", durationDays: 60, priceKobo: 5000000, priority: 4 },
};

module.exports = { Ad, adPackages };
