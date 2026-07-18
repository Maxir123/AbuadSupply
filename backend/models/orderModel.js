const mongoose = require("mongoose");

const orderItemSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
  variantId: { type: mongoose.Schema.Types.ObjectId, ref: "ProductVariant" },
  name: { type: String, required: true },
  quantity: { type: Number, required: true, min: 1 },
  price: { type: Number, required: true },
  total: { type: Number },
  image: { type: String },
  sku: { type: String },
  vendorId: { type: mongoose.Schema.Types.ObjectId, ref: "Vendor" },
  isDigital: { type: Boolean, default: false },
  digitalFile: {
    url: String,
    downloadLimit: Number,
    expiresAt: Date,
    licenseKey: String,
  },
  // For subscriptions
  subscriptionId: { type: mongoose.Schema.Types.ObjectId, ref: "Subscription" },
  // For rentals
  rentalStart: Date,
  rentalEnd: Date,
  // For auctions
  auctionId: { type: mongoose.Schema.Types.ObjectId, ref: "Bid" },
  // For crowdfunding
  rewardId: { type: mongoose.Schema.Types.ObjectId },
});

const orderSchema = new mongoose.Schema({
  orderNumber: { type: String, unique: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  vendorId: { type: mongoose.Schema.Types.ObjectId, ref: "Vendor", index: true },

  items: [orderItemSchema],

  // Shipping
  shippingAddress: {
    fullName: String,
    phone: String,
    address: String,
    city: String,
    state: String,
    country: String,
    zipCode: String,
    deliveryType: { type: String, enum: ["campus", "external", "pickup"] },
    hostelName: String,
    roomNumber: String,
    instructions: String,
  },
  shippingMethod: { type: String },
  shippingCost: { type: Number, default: 0 },
  handlingFee: { type: Number, default: 0 },

  // Pricing
  subtotal: { type: Number, required: true },
  taxAmount: { type: Number, default: 0 },
  taxBreakdown: [{
    name: String,
    rate: Number,
    amount: Number,
  }],
  discountAmount: { type: Number, default: 0 },
  couponCode: { type: String },
  couponDiscount: { type: Number, default: 0 },
  totalPrice: { type: Number, required: true },
  totalWeight: { type: Number },
  currency: { type: String, default: "NGN" },
  exchangeRate: { type: Number, default: 1 },

  // Status
  status: {
    type: String,
    enum: [
      "pending", "confirmed", "processing", "shipped", "in_transit",
      "delivered", "cancelled", "refunded", "partially_refunded",
      "on_hold", "return_requested", "returned", "failed",
      "refund_pending", "Processing refund", "refund_approved", "refund_rejected"
    ],
    default: "pending",
  },
  fulfillmentStatus: {
    type: String,
    enum: ["unfulfilled", "partially_fulfilled", "fulfilled"],
    default: "unfulfilled",
  },

  // Payment
  paymentInfo: {
    transactionId: String,
    status: { type: String, enum: ["Pending", "Completed", "Failed", "Refunded"], default: "Pending" },
    method: { type: String, enum: ["stripe", "paypal", "paystack", "flutterwave", "bank_transfer", "cod", "wallet"] },
    reference: String,
    currency: { type: String, default: "NGN" },
    paidAmount: Number,
    paidAt: Date,
    gatewayResponse: Object,
  },
  isPaid: { type: Boolean, default: false },
  paidAt: Date,

  // Escrow
  escrow: {
    isEnabled: { type: Boolean, default: false },
    status: { type: String, enum: ["held", "released", "partially_released", "disputed", "refunded"], default: "held" },
    releasedToVendor: { type: Boolean, default: false },
    releaseDate: Date,
    disputeReason: String,
    disputeFiledBy: { type: mongoose.Schema.Types.ObjectId },
  },

  // Commission & Payouts
  commission: {
    marketplaceFee: { type: Number, default: 0 },
    commissionRate: { type: Number },
    commissionAmount: { type: Number, default: 0 },
    vendorPayout: { type: Number, default: 0 },
    payoutStatus: { type: String, enum: ["pending", "processing", "paid", "failed"], default: "pending" },
    payoutDate: Date,
    payoutReference: String,
  },

  // Tracking
  trackingNumber: { type: String },
  trackingUrl: { type: String },
  carrier: { type: String },
  estimatedDelivery: Date,
  deliveredAt: Date,

  // Notes
  notes: { type: String },
  internalNotes: { type: String },
  cancellationReason: String,
  cancelledAt: Date,
  refundReason: String,
  refundedAt: Date,
  refundAmount: { type: Number, default: 0 },

  // Timelines
  timeline: [{
    status: String,
    date: { type: Date, default: Date.now },
    note: String,
    updatedBy: { type: mongoose.Schema.Types.ObjectId },
  }],
  createdAt: { type: Date, default: Date.now },

  // ── Campus delivery (spec §13.1) ────────────────────────────────────────────
  deliveryType: { type: String, enum: ['campus', 'external', 'pickup'], default: 'campus' },
  hostelName: { type: String, trim: true },
  roomNumber: { type: String, trim: true },
  deliveryNotes: { type: String },
  estimatedDeliveryAt: { type: Date },

  // ── Parent order status (spec §13.3) ────────────────────────────────────────
  parentStatus: {
    type: String,
    enum: [
      'awaiting_payment', 'payment_failed', 'paid', 'in_fulfillment',
      'partially_delivered', 'completed', 'cancelled', 'refunded', 'disputed',
    ],
    default: 'awaiting_payment',
  },

  // ── Status history for audit trail ──────────────────────────────────────────
  statusHistory: [{
    status: { type: String },
    changedBy: { type: mongoose.Schema.Types.ObjectId },
    changedByModel: { type: String, enum: ['User', 'Vendor', 'Admin'], default: 'User' },
    timestamp: { type: Date, default: Date.now },
    note: { type: String },
  }],

  // ── Sub-orders per vendor (embedded) ────────────────────────────────────────
  subOrders: [{
    vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', required: true },
    vendorName: { type: String },
    items: [{
      productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
      variantId: { type: mongoose.Schema.Types.ObjectId, ref: 'ProductVariant' },
      sku: { type: String },
      name: { type: String },
      quantity: { type: Number },
      price: { type: Number },
      total: { type: Number },
      image: { type: String },
    }],
    subtotal: { type: Number, default: 0 },
    status: {
      type: String,
      enum: [
        'pending_acceptance', 'accepted', 'processing', 'out_for_delivery',
        'delivered', 'completed', 'rejected_by_vendor', 'cancelled', 'returned', 'refunded',
        'refund_pending', 'Processing refund', 'refund_approved', 'refund_rejected'
      ],
      default: 'pending_acceptance',
    },
    statusHistory: [{
      status: { type: String },
      changedBy: { type: mongoose.Schema.Types.ObjectId },
      changedByModel: { type: String, default: 'Vendor' },
      timestamp: { type: Date, default: Date.now },
      note: { type: String },
    }],
    deliveryNotes: { type: String },
    estimatedDeliveryAt: { type: Date },
    rejectionReason: { type: String },
    refundHistory: [{
      action: { type: String, enum: ['refund_requested', 'refund_approved', 'refund_rejected'] },
      amount: { type: Number },
      actingUser: { type: mongoose.Schema.Types.ObjectId },
      actingUserModel: { type: String, enum: ['User', 'Vendor', 'Admin'] },
      timestamp: { type: Date, default: Date.now },
      note: { type: String },
      reason: { type: String }
    }],
  }],

  // ── Payment reference (Paystack) ─────────────────────────────────────────────
  paymentReference: { type: String, index: true, sparse: true },
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'failed', 'refunded'],
    default: 'pending',
  },
}, { timestamps: true });

// Indexes
orderSchema.index({ vendorId: 1, status: 1 });
orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ "paymentInfo.status": 1 });
orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ "escrow.status": 1 });
orderSchema.index({ paymentReference: 1 });
orderSchema.index({ parentStatus: 1, createdAt: -1 });

// Pre-save: auto-generate order number
orderSchema.pre("save", async function (next) {
  if (!this.orderNumber) {
    const date = new Date();
    const prefix = `ORD-${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, "0")}`;
    const count = await this.constructor.countDocuments();
    this.orderNumber = `${prefix}-${String(count + 1).padStart(6, "0")}`;
  }
  next();
});

module.exports = mongoose.model("Order", orderSchema);
