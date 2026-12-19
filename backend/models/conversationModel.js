const mongoose = require("mongoose");

const ConversationSchema = new mongoose.Schema(
  {
    groupTitle: {
      type: String,
    },

    // ── Legacy field kept for vendor-portal compatibility ──────────────────
    // Stored as plain sorted string IDs. Vendor portal reads this; don't remove.
    members: {
      type: Array,
    },

    // ── Typed participants (used by admin-side logic) ──────────────────────
    // Each entry carries the ObjectId AND the collection it belongs to so that
    // manual lookup (or future populate with refPath) works correctly.
    participants: [
      {
        participantId: {
          type: mongoose.Schema.Types.ObjectId,
          required: true,
        },
        participantType: {
          type: String,
          enum: ["Vendor", "Admin", "User"],
          required: true,
        },
        _id: false, // no sub-document _id noise
      },
    ],

    lastMessage: {
      type: String,
    },
    lastMessageId: {
      type: String,
    },

    // ── Per-user unread counts ─────────────────────────────────────────────
    // Key = userId string, value = number of unread messages for that user.
    unreadCounts: {
      type: Map,
      of: Number,
      default: {},
    },
  },
  { timestamps: true }
);

ConversationSchema.index({ members: 1 });
ConversationSchema.index({ 'participants.participantId': 1 });
ConversationSchema.index({ updatedAt: -1 });

module.exports = mongoose.model("Conversation", ConversationSchema);
