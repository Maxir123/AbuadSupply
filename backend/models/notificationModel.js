const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    // null = admin notification; set = user/vendor notification
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true, default: null },

    target: { type: String, enum: ["admin", "user", "vendor"], default: "admin" },

    type: {
      type: String,
      required: true,
      trim: true,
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
