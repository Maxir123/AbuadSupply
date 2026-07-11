const mongoose = require('mongoose');

const returnItemSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
  variantId: { type: mongoose.Schema.Types.ObjectId, ref: 'ProductVariant' },
  name: String,
  sku: String,
  quantity: { type: Number, required: true, min: 1 },
  price: Number,
  reason: String,
});

const returnSchema = new mongoose.Schema({
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
  subOrderVendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', index: true },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', required: true, index: true },
  items: [returnItemSchema],
  reason: {
    type: String,
    required: true,
    enum: ['defective', 'wrong_item', 'not_as_described', 'changed_mind', 'damaged_delivery', 'missing_parts', 'other'],
  },
  description: { type: String, trim: true },
  evidence: [{ url: String, public_id: String, uploadedAt: { type: Date, default: Date.now } }],
  refundAmount: { type: Number, default: 0 },
  refundType: { type: String, enum: ['full', 'partial'], default: 'full' },
  status: {
    type: String,
    enum: ['pending', 'vendor_review', 'approved', 'rejected', 'refunded', 'completed'],
    default: 'pending',
    index: true,
  },
  vendorResponse: { type: String },
  vendorDecision: { type: String, enum: ['approve', 'reject', null], default: null },
  vendorDecidedAt: { type: Date },
  adminDecision: { type: String, enum: ['approve', 'reject', null], default: null },
  adminNote: { type: String },
  adminDecidedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
  adminDecidedAt: { type: Date },
  walletRefundId: { type: mongoose.Schema.Types.ObjectId },
  statusHistory: [{
    status: String,
    changedBy: mongoose.Schema.Types.ObjectId,
    changedByModel: String,
    timestamp: { type: Date, default: Date.now },
    note: String,
  }],
}, { timestamps: true });

returnSchema.index({ orderId: 1, customerId: 1 });
returnSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('Return', returnSchema);
