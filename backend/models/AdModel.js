const adSchema = new mongoose.Schema({
  vendor:    { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', required: true },
  product:   { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  package:   { type: String, enum: ['basic', 'featured', 'premium'], required: true },
  badge:     { type: String, default: 'Sponsored' },
  startDate: { type: Date },
  expiresAt: { type: Date },
  status:    { type: String, enum: ['active', 'expired', 'pending_payment'], default: 'pending_payment' },
  paystackReference: String,
}, { timestamps: true });

// config/adPackages.js
module.exports = {
  basic:    { label: "Basic",    durationDays: 7,  priceKobo: 500000  }, // ₦5,000
  featured: { label: "Featured", durationDays: 14, priceKobo: 1000000 }, // ₦10,000
  premium:  { label: "Premium",  durationDays: 30, priceKobo: 2000000 }, // ₦20,000
};