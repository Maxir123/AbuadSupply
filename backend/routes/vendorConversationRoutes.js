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
} = conversationCtrl;

const {
  createNewMessage,
  getAllMessagesWithConversation,
} = messageCtrl;

// Routes
router.get("/conversations", isVendor, getVendorConversations);
router.post("/conversations", isVendor, createNewConversation);
router.get("/conversations/:id", isVendor, getConversationById);
router.put("/conversations/:id/last-message", isVendor, updateLastMessage);
router.get("/messages/:conversationId", isVendor, getAllMessagesWithConversation);
router.post("/messages/:conversationId", isVendor, createNewMessage);

module.exports = router;