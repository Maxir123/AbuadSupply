const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
  {
    conversationId: { type: String },
    sender: { type: String },
    text: { type: String },
    images: {
      public_id: { type: String },
      url: { type: String },
    },

    // ── Array of userId strings who have read this message ─────────────────
    // On delivery to a participant their id is pushed here.
    // Used to compute unread counts per conversation.
    readBy: {
      type: [String],
      default: [],
    },
  },
  { timestamps: true }
);

messageSchema.index({ conversationId: 1, createdAt: 1 });

module.exports = mongoose.model("Message", messageSchema);
