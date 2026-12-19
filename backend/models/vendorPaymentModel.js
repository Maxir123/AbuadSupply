const mongoose = require('mongoose');
const { koboField } = require('../core/money');

const vendorPaymentSchema = new mongoose.Schema(
  {
    vendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      required: true,
    },
    
    type: {
      type: String,
      enum: ['registration_fee', 'subscription'],
      default: 'registration_fee',
    },

    amount: koboField({ required: true }),

    currency: {
      type: String,
      default: 'NGN',
    },

    paystackReference: {
      type: String,
      required: true,
      unique: true,
    },

    paymentStatus: {
      type: String,
      enum: ['pending', 'completed', 'failed'],
      default: 'pending',
    },

    approvalStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },

    rejectionReason: {
      type: String,
      default: null,
    },

    approvedAt: {
      type: Date,
      default: null,
    },

    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
      default: null,
    },
    subscription: {
      status: {
      type: String,
      enum: ['inactive', 'active', 'expired', 'cancelled'],
      default: 'inactive',
    },
    plan: {
      type: String,
      enum: ['intro-3-months', 'standard'],
      default: 'intro-3-months',
      },
    startDate: Date,
    expiresAt: Date,
    autoRenew: { type: Boolean, default: false },
  },

    paystackResponse: {
      type: Object,
      default: {},
    },

    metadata: {
      vendorEmail: String,
      vendorName: String,
      paymentCycle: String,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.models.VendorPayment || mongoose.model('VendorPayment', vendorPaymentSchema);
