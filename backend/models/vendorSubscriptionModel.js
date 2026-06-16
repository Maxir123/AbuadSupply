const mongoose = require("mongoose");

const vendorSubscriptionSchema = new mongoose.Schema(
  {
    vendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vendor",
      required: true,
      unique: true,
    },
    plan: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SubscriptionPlan",
      required: true,
    },
    planSlug: {
      type: String,
      required: true,
      enum: ["free", "starter", "growth", "business", "premium"],
      default: "free",
    },
    status: {
      type: String,
      enum: ["active", "inactive", "expired", "cancelled", "suspended", "grace_period"],
      default: "inactive",
    },
    billingCycle: {
      type: String,
      enum: ["monthly", "yearly"],
      default: "monthly",
    },
    startDate: {
      type: Date,
      default: null,
    },
    expiresAt: {
      type: Date,
      default: null,
    },
    gracePeriodEndsAt: {
      type: Date,
      default: null,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    autoRenew: {
      type: Boolean,
      default: true,
    },
    paystackSubscriptionCode: {
      type: String,
      default: null,
    },
    lastPaymentReference: {
      type: String,
      default: null,
    },
    lastPaymentDate: {
      type: Date,
      default: null,
    },
    usage: {
      currentProducts: {
        type: Number,
        default: 0,
      },
      currentSponsored: {
        type: Number,
        default: 0,
      },
      totalSpent: {
        type: Number,
        default: 0,
      },
    },
    productLimits: {
      maxProducts: { type: Number, default: 10 },
      maxSponsoredSlots: { type: Number, default: 0 },
    },
    features: {
      sponsoredEligibility: { type: Boolean, default: false },
      homepageVisibility: { type: Boolean, default: false },
      advancedAnalytics: { type: Boolean, default: false },
      prioritySearch: { type: Boolean, default: false },
      dedicatedSupport: { type: Boolean, default: false },
      earlyAccess: { type: Boolean, default: false },
      featuredSlotGuaranteed: { type: Boolean, default: false },
      permanentSponsored: { type: Boolean, default: false },
    },
    previousPlan: {
      slug: { type: String, default: null },
      name: { type: String, default: null },
    },
    downgradeScheduled: {
      toPlan: { type: String, default: null },
      atDate: { type: Date, default: null },
    },
    metadata: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

vendorSubscriptionSchema.index({ vendor: 1 });
vendorSubscriptionSchema.index({ status: 1, expiresAt: 1 });
vendorSubscriptionSchema.index({ planSlug: 1, status: 1 });

module.exports = mongoose.model("VendorSubscription", vendorSubscriptionSchema);
