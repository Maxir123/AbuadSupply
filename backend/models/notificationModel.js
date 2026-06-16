const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      required: true,
      enum: [
        "new_user", "new_vendor", "new_order", "refund_request",
        "vendor_payment", "vendor_approved", "vendor_rejected",
        "payment_rejected", "withdrawal_requested", "system_alert",
      ],
    },
    message: { type: String, required: true },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Notification", notificationSchema);
