const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    // null = admin notification; set = user/vendor notification
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true, default: null },

    target: { type: String, enum: ["admin", "user", "vendor"], default: "admin" },

    type: {
      type: String,
      required: true,
      enum: [
        // ── Admin-facing types ──────────────────────────────────────────
        "new_user",
        "new_vendor",
        "new_order",
        "refund_request",
        "vendor_payment",
        "vendor_approved",
        "vendor_rejected",
        "payment_rejected",
        "withdrawal_requested",
        "system_alert",
        // ── Customer/user-facing types ──────────────────────────────────
        "order_update",
        "sub_order_accepted",
        "sub_order_shipped",
        "sub_order_delivered",
        "sub_order_rejected",
        "payment_received",
        "vendor_approval",
        "vendor_rejection",
        "delivery_update",
        "low_stock",
        "withdrawal_update",
        "return_update",
        "dispute_update",
        "refund_issued",
        "loyalty_points",
        "referral_reward",
      ],
    },

    message: { type: String, required: true },
    isRead: { type: Boolean, default: false },

    // Contextual link-back
    relatedEntityId: { type: mongoose.Schema.Types.ObjectId },
    relatedEntityType: { type: String }, // 'order', 'product', 'vendor', 'return', 'dispute', …
  },
  { timestamps: true }
);

notificationSchema.index({ userId: 1, isRead: 1 });
notificationSchema.index({ target: 1, createdAt: -1 });

module.exports = mongoose.model("Notification", notificationSchema);
