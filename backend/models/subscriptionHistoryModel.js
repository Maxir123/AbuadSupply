const mongoose = require("mongoose");

const subscriptionHistorySchema = new mongoose.Schema(
  {
    vendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vendor",
      required: true,
    },
    subscription: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "VendorSubscription",
    },
    action: {
      type: String,
      enum: [
        "created",
        "activated",
        "renewed",
        "upgraded",
        "downgraded",
        "expired",
        "cancelled",
        "suspended",
        "reactivated",
        "payment_failed",
        "grace_period_started",
        "grace_period_ended",
        "downgrade_scheduled",
        "downgrade_applied",
        "auto_downgraded_free",
        "plan_updated_by_admin",
      ],
      required: true,
    },
    fromPlan: {
      slug: String,
      name: String,
    },
    toPlan: {
      slug: String,
      name: String,
    },
    fromStatus: String,
    toStatus: String,
    billingCycle: {
      type: String,
      enum: ["monthly", "yearly"],
    },
    amount: {
      type: Number,
    },
    paystackReference: {
      type: String,
    },
    reason: {
      type: String,
    },
    changedBy: {
      type: String,
      enum: ["vendor", "admin", "system"],
      default: "vendor",
    },
    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
    },
    metadata: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

subscriptionHistorySchema.index({ vendor: 1, createdAt: -1 });
subscriptionHistorySchema.index({ subscription: 1 });
subscriptionHistorySchema.index({ action: 1 });

module.exports = mongoose.model("SubscriptionHistory", subscriptionHistorySchema);
