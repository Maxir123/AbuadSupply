const Conversation = require("../models/conversationModel");
const User = require("../models/userModel");
const Vendor = require("../models/vendorModel");
const Message = require("../models/messageModel");
const expressAsyncHandler = require("express-async-handler");

// ---------- Helper: enrich conversation with "otherParticipant" and last message ----------
const enrichConversation = async (conv, currentUserId) => {
  // Safety: ensure members is an array
  if (!conv.members || !Array.isArray(conv.members) || conv.members.length === 0) {
    return {
      _id: conv._id,
      participants: [],
      otherParticipant: null,
      lastMessage: conv.lastMessage || "No messages yet",
      lastMessageTime: conv.updatedAt,
      unreadCount: 0,
      createdAt: conv.createdAt,
      updatedAt: conv.updatedAt,
    };
  }

  const other = conv.members.find(m => m && m._id && m._id.toString() !== currentUserId?.toString());
  let lastMsgObj = null;
  if (conv.lastMessageId) {
    try {
      lastMsgObj = await Message.findById(conv.lastMessageId).lean();
    } catch (err) {
      console.error("Error fetching last message:", err.message);
    }
  }
  return {
    _id: conv._id,
    participants: conv.members,
    otherParticipant: other || null,
    lastMessage: lastMsgObj?.text || conv.lastMessage || "No messages yet",
    lastMessageTime: lastMsgObj?.createdAt || conv.updatedAt,
    unreadCount: 0,
    createdAt: conv.createdAt,
    updatedAt: conv.updatedAt,
  };
};

// ========== 1. CREATE CONVERSATION (generic – works for user, vendor, admin) ==========
const createNewConversation = expressAsyncHandler(async (req, res) => {
  const { participantId } = req.body;
  const currentUserId = req.user?._id || req.vendor?._id || req.admin?._id;

  if (!currentUserId) {
    return res.status(401).json({ success: false, message: "Authenticated user not found" });
  }
  if (!participantId) {
    return res.status(400).json({ success: false, message: "Participant ID required" });
  }
  if (currentUserId.toString() === participantId) {
    return res.status(400).json({ success: false, message: "Cannot create conversation with yourself" });
  }

  const members = [currentUserId, participantId].sort();
  let conversation = await Conversation.findOne({ members: { $all: members, $size: 2 } });

  if (!conversation) {
    conversation = await Conversation.create({
      members,
      groupTitle: `Conversation between ${currentUserId} and ${participantId}`,
    });
  }

  conversation = await Conversation.findById(conversation._id).populate("members", "name avatar email role");
  res.status(200).json({ success: true, conversation });
});

// ========== 2. GET ALL CONVERSATIONS FOR A STORE (vendor, by ID) ==========
const getAllStoreAllConversations = expressAsyncHandler(async (req, res) => {
  const vendorId = req.params.id;
  const conversations = await Conversation.find({ members: { $in: [vendorId] } })
    .sort({ updatedAt: -1 })
    .populate("members", "name avatar email role")
    .lean();
  res.status(200).json({ success: true, conversations });
});

// ========== 3. GET ALL CONVERSATIONS FOR A USER (by ID) ==========
const getAllUserConversations = expressAsyncHandler(async (req, res) => {
  const userId = req.params.id;
  const conversations = await Conversation.find({ members: { $in: [userId] } })
    .sort({ updatedAt: -1 })
    .populate("members", "name avatar email role")
    .lean();
  res.status(200).json({ success: true, conversations });
});

// ========== 4. UPDATE LAST MESSAGE IN A CONVERSATION ==========
const updateLastMessage = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;
  const { lastMessage, lastMessageId } = req.body;

  const conversation = await Conversation.findByIdAndUpdate(
    id,
    { lastMessage, lastMessageId },
    { new: true }
  );

  if (!conversation) {
    return res.status(404).json({ success: false, message: "Conversation not found" });
  }
  res.status(200).json({ success: true, conversation });
});

// ========== 5. VENDOR SELF CONVERSATIONS (used by /api/vendors/conversations) ==========
const getVendorConversations = expressAsyncHandler(async (req, res) => {
  if (!req.vendor || !req.vendor._id) {
    return res.status(401).json({ success: false, message: "Vendor not authenticated" });
  }
  const vendorId = req.vendor._id;
  const conversations = await Conversation.find({ members: { $in: [vendorId] } })
    .sort({ updatedAt: -1 })
    .populate("members", "name avatar email role")
    .lean();

  const enriched = await Promise.all(conversations.map(conv => enrichConversation(conv, vendorId)));
  res.status(200).json({ success: true, conversations: enriched });
});

// ========== 6. GET CONVERSATION BY ID (vendor version) ==========
const getConversationById = expressAsyncHandler(async (req, res) => {
  if (!req.vendor || !req.vendor._id) {
    return res.status(401).json({ success: false, message: "Vendor not authenticated" });
  }
  const { id } = req.params;
  const vendorId = req.vendor._id;
  const conversation = await Conversation.findOne({ _id: id, members: { $in: [vendorId] } })
    .populate("members", "name avatar email role");
  if (!conversation) {
    return res.status(404).json({ success: false, message: "Conversation not found" });
  }
  const messages = await Message.find({ conversationId: id }).sort({ createdAt: 1 }).lean();
  res.status(200).json({ success: true, conversation, messages });
});

// ========== 7. ADMIN SELF CONVERSATIONS (used by /api/admin/conversations) ==========
const getAdminConversations = expressAsyncHandler(async (req, res) => {
  if (!req.admin || !req.admin._id) {
    return res.status(401).json({ success: false, message: "Admin not authenticated" });
  }
  const adminId = req.admin._id;
  const conversations = await Conversation.find({ members: { $in: [adminId] } })
    .sort({ updatedAt: -1 })
    .populate("members", "name avatar email role")
    .lean();

  const enriched = await Promise.all(conversations.map(conv => enrichConversation(conv, adminId)));
  res.status(200).json({ success: true, conversations: enriched });
});

// ========== 8. START OR GET CONVERSATION BETWEEN ADMIN AND VENDOR ==========
const startAdminVendorConversation = expressAsyncHandler(async (req, res) => {
  if (!req.admin || !req.admin._id) {
    return res.status(401).json({ success: false, message: "Admin not authenticated" });
  }
  const adminId = req.admin._id;
  const { vendorId } = req.body;

  if (!vendorId) {
    return res.status(400).json({ success: false, message: "Vendor ID required" });
  }

  const members = [adminId, vendorId].sort();
  let conversation = await Conversation.findOne({ members: { $all: members, $size: 2 } });

  if (!conversation) {
    conversation = await Conversation.create({
      members,
      groupTitle: "Admin-Vendor conversation",
    });
  }

  conversation = await Conversation.findById(conversation._id).populate("members", "name avatar email role");
  const enriched = await enrichConversation(conversation, adminId);
  res.status(200).json({ success: true, conversation: enriched });
});

// ========== 9. GET CONVERSATION BY ID (admin version, includes messages) ==========
const getAdminConversationById = expressAsyncHandler(async (req, res) => {
  if (!req.admin || !req.admin._id) {
    return res.status(401).json({ success: false, message: "Admin not authenticated" });
  }
  const { id } = req.params;
  const adminId = req.admin._id;
  const conversation = await Conversation.findOne({ _id: id, members: { $in: [adminId] } })
    .populate("members", "name avatar email role");
  if (!conversation) {
    return res.status(404).json({ success: false, message: "Conversation not found" });
  }
  const messages = await Message.find({ conversationId: id }).sort({ createdAt: 1 }).lean();
  res.status(200).json({ success: true, conversation, messages });
});

// ========== EXPORT ALL FUNCTIONS ==========
module.exports = {
  createNewConversation,
  getAllStoreAllConversations,
  getAllUserConversations,
  updateLastMessage,
  getVendorConversations,
  getConversationById,
  getAdminConversations,
  startAdminVendorConversation,
  getAdminConversationById,
};