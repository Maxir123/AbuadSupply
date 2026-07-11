const mongoose = require('mongoose');

const productBoostSchema = new mongoose.Schema({
  vendorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vendor',
    required: true
  },
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true
  },
  tier: {
    type: String,
    enum: ['basic', 'standard', 'premium'],
    required: true
  },
  pricePaid: {
    type: Number,
    required: true
  },
  rankingBonus: {
    type: Number,
    required: true // snapshotted at purchase time
  },
  paidWith: {
    type: String,
    enum: ['paystack', 'promo_credit'],
    required: true
  },
  paystackReference: {
    type: String,
    default: null
  },
  expiresAt: {
    type: Date,
    required: true
  },
  status: {
    type: String,
    enum: ['active', 'expired', 'cancelled'],
    default: 'active'
  }
}, { timestamps: true });

module.exports = mongoose.model('ProductBoost', productBoostSchema);
