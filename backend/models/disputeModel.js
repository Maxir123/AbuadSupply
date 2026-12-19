const mongoose = require('mongoose');
const { koboField } = require('../core/money');

const disputeMessageSchema = new mongoose.Schema({
  senderId: { type: mongoose.Schema.Types.ObjectId, required: true },
  senderModel: { type: String, enum: ['User', 'Vendor', 'Admin'], required: true },
  senderName: String,
  message: { type: String, required: true, trim: true },
  attachments: [{ url: String, public_id: String }],
  createdAt: { type: Date, default: Date.now },
});

const disputeSchema = new mongoose.Schema({
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
  subOrderVendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor' },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', required: true, index: true },
  reason: {
    type: String,
    required: true,
    enum: ['item_not_received', 'item_not_as_described', 'defective_item', 'wrong_item', 'seller_fraud', 'payment_issue', 'other'],
  },
  description: { type: String, required: true, trim: true },
  evidence: [{ url: String, public_id: String, uploadedAt: { type: Date, default: Date.now } }],
  claimAmount: koboField(),
  status: {
    type: String,
    enum: ['open', 'vendor_response_pending', 'under_review', 'resolved_customer', 'resolved_vendor', 'escalated', 'closed'],
    default: 'open',
    index: true,
  },
  messages: [disputeMessageSchema],
  vendorEvidence: [{ url: String, public_id: String }],
  vendorResponse: { type: String },
  adminDecision: {
    decision: { type: String, enum: ['favor_customer', 'favor_vendor', 'split', 'no_action', null], default: null },
    reasoning: String,
    refundAmount: koboField(),
    decidedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
    decidedAt: Date,
  },
  isFraudFlagged: { type: Boolean, default: false },
  fraudReason: String,
  resolvedAt: Date,
  escalatedAt: Date,
  deadlineAt: Date,
}, { timestamps: true });

disputeSchema.index({ status: 1, createdAt: -1 });
disputeSchema.index({ orderId: 1, customerId: 1 });

module.exports = mongoose.model('Dispute', disputeSchema);
