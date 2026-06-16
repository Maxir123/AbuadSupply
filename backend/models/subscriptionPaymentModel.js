const mongoose = require("mongoose");

const subscriptionPaymentSchema = new mongoose.Schema(
  {
    vendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vendor",
      required: true,
    },
    subscription: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "VendorSubscription",
      required: true,
    },
    plan: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SubscriptionPlan",
      required: true,
    },
    planSlug: {
      type: String,
      required: true,
    },
    billingCycle: {
      type: String,
      enum: ["monthly", "yearly"],
      required: true,
    },
    amount: {
      type: Number,
      required: true,
    },
    currency: {
      type: String,
      default: "NGN",
    },
    paystackReference: {
      type: String,
      required: true,
      unique: true,
    },
    paymentStatus: {
      type: String,
      enum: ["pending", "completed", "failed", "refunded"],
      default: "pending",
    },
    paymentMethod: {
      type: String,
      default: "paystack",
    },
    paystackResponse: {
      type: Object,
      default: {},
    },
    metadata: {
      vendorEmail: String,
      vendorName: String,
      paymentCycle: {
        type: String,
        enum: ["new", "renewal", "upgrade", "downgrade"],
        default: "new",
      },
      previousPlan: String,
      newPlan: String,
    },
    invoiceNumber: {
      type: String,
      unique: true,
      sparse: true,
    },
    paidAt: {
      type: Date,
      default: null,
    },
    periodStart: {
      type: Date,
    },
    periodEnd: {
      type: Date,
    },
  },
  { timestamps: true }
);

subscriptionPaymentSchema.index({ vendor: 1, createdAt: -1 });
subscriptionPaymentSchema.index({ paystackReference: 1 });
subscriptionPaymentSchema.index({ paymentStatus: 1 });

module.exports = mongoose.model("SubscriptionPayment", subscriptionPaymentSchema);
