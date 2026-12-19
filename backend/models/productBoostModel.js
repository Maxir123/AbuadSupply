const mongoose = require('mongoose');
const { koboField } = require('../core/money');

const productBoostSchema = new mongoose.Schema(
  {
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      required: true,
    },
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    tier: {
      type: String,
      enum: ['basic', 'standard', 'premium'],
      required: true,
    },
    pricePaid: koboField({ required: true }),
    rankingBonus: {
      type: Number,
      required: true,
    },
    paidWith: {
      type: String,
      enum: ['paystack', 'promo_credit'],
      required: true,
    },
    paystackReference: {
      type: String,
      default: null,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: ['active', 'expired', 'cancelled'],
      default: 'active',
    },
  },
  { timestamps: true }
);

productBoostSchema.index({ productId: 1, status: 1 });
productBoostSchema.index({ status: 1, expiresAt: 1 });
productBoostSchema.index(
  { paystackReference: 1 },
  { unique: true, partialFilterExpression: { paystackReference: { $type: 'string' } } }
);

module.exports = mongoose.model('ProductBoost', productBoostSchema);
