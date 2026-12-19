const mongoose = require("mongoose");

const vendorNotificationSchema = new mongoose.Schema(
  {
    vendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vendor",
      required: true,
    },
    type: {
      type: String,
      required: true,
      enum: [
        "new_order", "refund_request", "product_review", "account_approved",
        "payment_rejected", "payment_approved", "withdrawal_approved",
        "withdrawal_rejected", "subscription_expired", "subscription_activated", "system_alert",
      ],
    },
    message: {
      type: String,
      required: true,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

vendorNotificationSchema.index({ vendor: 1, isRead: 1, createdAt: -1 });

module.exports = mongoose.model("VendorNotification", vendorNotificationSchema);
