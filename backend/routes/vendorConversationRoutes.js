const express = require("express");
const router = express.Router();
const { isVendor } = require("../middleware/authMiddleware");

const conversationCtrl = require("../controllers/conversationController");
const messageCtrl = require("../controllers/messageController");

const {
  getVendorConversations,   // ✅ correct exported name
  updateLastMessage,
  getConversationById,
  createNewConversation,
  ensureVendorAdminConversation,
  vendorSendMessage,
} = conversationCtrl;

const {
  createNewMessage,
  getAllMessagesWithConversation,
} = messageCtrl;

// Routes
router.get("/conversations", isVendor, getVendorConversations);
// Idempotent get-or-create the single vendor↔admin thread (never creates duplicates)
router.post("/conversations/ensure-admin", isVendor, ensureVendorAdminConversation);
// Generic create (for future user-vendor threads)
router.post("/conversations", isVendor, createNewConversation);
router.get("/conversations/:id", isVendor, getConversationById);
// Send message endpoint via HTTP fallback
router.post("/messages/:conversationId", isVendor, vendorSendMessage);
router.put("/conversations/:id/last-message", isVendor, updateLastMessage);
router.get("/messages/:conversationId", isVendor, getAllMessagesWithConversation);

module.exports = router;