const mongoose = require("mongoose");
const { koboField } = require("../core/money");
const Counter = require("./counterModel");

const orderItemSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
  variantId: { type: mongoose.Schema.Types.ObjectId },
  name: { type: String, required: true },
  quantity: { type: Number, required: true, min: 1 },
  price: koboField({ required: true }),
  total: koboField(),
  image: { type: String },
  sku: { type: String },
  size: { type: String },
  color: { type: String },
  variantSku: { type: String },
  vendorId: { type: mongoose.Schema.Types.ObjectId, ref: "Vendor" },
  isDigital: { type: Boolean, default: false },
  digitalFile: {
    url: String,
    downloadLimit: Number,
    expiresAt: Date,
    licenseKey: String,
  },
  rentalStart: Date,
  rentalEnd: Date,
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
    deliveryType: { type: String, enum: ["delivery", "pickup", "campus", "external"] },
    instructions: String,
  },
  shippingMethod: { type: String },
  shippingCost: koboField({ defaultValue: 0 }),
  handlingFee: koboField({ defaultValue: 0 }),

  // Pricing (integer kobo)
  subtotal: koboField({ required: true }),
  taxAmount: koboField({ defaultValue: 0 }),
  taxBreakdown: [{
    name: String,
    rate: Number,
    amount: koboField(),
  }],
  discountAmount: koboField({ defaultValue: 0 }),
  couponCode: { type: String },
  couponDiscount: koboField({ defaultValue: 0 }),
  totalPrice: koboField({ required: true }),
  totalWeight: { type: Number },
  currency: { type: String, default: "NGN" },
  exchangeRate: { type: Number, default: 1 },

  // Status
  status: {
    type: String,
    enum: [
      "pending", "payment_pending", "confirmed", "processing", "shipped", "in_transit",
      "delivered", "cancelled", "refunded", "partially_refunded",
      "on_hold", "return_requested", "returned", "failed"
    ],
    default: "pending",
  },
  fulfillmentStatus: {
    type: String,
    enum: ["unfulfilled", "partially_fulfilled", "fulfilled"],
    default: "unfulfilled",
  },

  // Payment (integer kobo)
  paymentInfo: {
    transactionId: String,
    status: { type: String, enum: ["Pending", "Completed", "Failed", "Refunded"], default: "Pending" },
    method: { type: String, enum: ["paystack", "flutterwave", "bank_transfer", "cod", "wallet"] },
    reference: String,
    currency: { type: String, default: "NGN" },
    paidAmount: koboField(),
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

  // Commission & Payouts (integer kobo)
  commission: {
    marketplaceFee: koboField({ defaultValue: 0 }),
    commissionRate: { type: Number },
    commissionAmount: koboField({ defaultValue: 0 }),
    vendorEarnedAmount: koboField({ defaultValue: 0 }),
    vendorPayout: koboField({ defaultValue: 0 }),
    payoutStatus: {
      type: String,
      enum: ["pending", "processing", "cleared", "paid", "refunded", "failed"],
      default: "pending"
    },
    payoutDate: Date,
    payoutReference: String,
  },

  // Tracking
  trackingNumber: { type: String },
  trackingUrl: { type: String },
  carrier: { type: String },
  deliveryPerson: { type: mongoose.Schema.Types.ObjectId, ref: "DeliveryPerson" },
  deliveryAssignedAt: { type: Date },
  estimatedDelivery: Date,
  deliveredAt: Date,

  // Notes
  notes: { type: String },
  internalNotes: { type: String },
  cancellationReason: String,
  cancelledAt: Date,
  refundReason: String,
  refundedAt: Date,
  refundAmount: koboField({ defaultValue: 0 }),

  // Timelines
  timeline: [{
    status: String,
    date: { type: Date, default: Date.now },
    note: String,
    updatedBy: { type: mongoose.Schema.Types.ObjectId },
  }],
  createdAt: { type: Date, default: Date.now },

  // Delivery / pickup
  deliveryType: { type: String, enum: ['delivery', 'pickup', 'campus', 'external'], default: 'delivery' },
  deliveryNotes: { type: String },
  estimatedDeliveryAt: { type: Date },

  // Parent order status
  parentStatus: {
    type: String,
    enum: [
      'awaiting_payment', 'payment_failed', 'paid', 'in_fulfillment',
      'partially_delivered', 'completed', 'cancelled', 'disputed',
    ],
    default: 'awaiting_payment',
  },

  statusHistory: [{
    status: { type: String },
    changedBy: { type: mongoose.Schema.Types.ObjectId },
    changedByModel: { type: String, enum: ['User', 'Vendor', 'Admin', 'System'], default: 'User' },
    timestamp: { type: Date, default: Date.now },
    note: { type: String },
  }],

  // Sub-orders per vendor
  subOrders: [{
    vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', required: true },
    vendorName: { type: String },
    items: [{
      productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
      variantId: { type: mongoose.Schema.Types.ObjectId },
      sku: { type: String },
      variantSku: { type: String },
      name: { type: String },
      quantity: { type: Number },
      price: koboField(),
      total: koboField(),
      image: { type: String },
      size: { type: String },
      color: { type: String },
    }],
    subtotal: koboField({ defaultValue: 0 }),
    commissionAmount: koboField({ defaultValue: 0 }),
    vendorEarnedAmount: koboField({ defaultValue: 0 }),
    status: {
      type: String,
      enum: [
        'payment_pending', 'pending_acceptance', 'accepted', 'processing', 'out_for_delivery',
        'delivered', 'completed', 'rejected_by_vendor', 'cancelled',
        'returned', 'refunded', 'refund_pending', 'refund_approved', 'refund_rejected'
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
    rejectionReason: { type: String }
  }],

  paymentReference: { type: String, index: true, sparse: true },
  paymentStatus: {
    type: String,
    enum: ['unpaid', 'pending', 'paid', 'failed'],
    default: 'pending',
  },
  awaitingManualRefund: { type: Boolean, default: false },
  confirmationEmailSent: { type: Boolean, default: false },
}, { timestamps: true });

// Indexes
orderSchema.index({ vendorId: 1, status: 1 });
orderSchema.index({ 'subOrders.vendorId': 1, 'subOrders.status': 1 });
orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index(
  { user: 1, paymentReference: 1 },
  { unique: true, partialFilterExpression: { paymentReference: { $type: 'string' } } }
);
orderSchema.index({ 'paymentInfo.status': 1 });
orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ 'escrow.status': 1 });
orderSchema.index({ parentStatus: 1, createdAt: -1 });

// Atomic race-free orderNumber generation via Counter
orderSchema.pre('save', async function (next) {
  if (!this.orderNumber) {
    const date = new Date();
    const prefix = `ORD-${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}`;
    if (mongoose.connection.readyState === 1) {
      const seq = await Counter.nextSequence(`orderNumber:${prefix}`);
      this.orderNumber = `${prefix}-${String(seq).padStart(6, '0')}`;
    } else {
      this.orderNumber = `${prefix}-${Date.now().toString().slice(-6)}`;
    }
  }
  next();
});

module.exports = mongoose.model("Order", orderSchema);
