const mongoose = require("mongoose");
const Conversation = require("../models/conversationModel");
const User = require("../models/userModel");
const Vendor = require("../models/vendorModel");
const Message = require("../models/messageModel");
const Admin = require("../models/adminModel");
const expressAsyncHandler = require("express-async-handler");

// =============================================================================
// CONSTANT: How admin appears to ALL vendors regardless of which admin replies.
// Vendors always talk to one shared inbox — "AbuadSupply Admin".
// Never derive this from req.admin or any per-session account.
// =============================================================================
const ADMIN_DISPLAY_IDENTITY = {
  name: "AbuadSupply Admin",
  avatar: { url: "/logo.png" },
  email: "admin@abuadsupply.com",
  role: "Admin",
  participantType: "Admin",
  online: false, // will be overridden at runtime if admin is connected
};


// ─────────────────────────────────────────────────────────────────────────────
// Helper: resolve a participant's full record from any collection
// Checks Vendor → Admin → User in order (most common first for this app).
// Returns { _id, name, avatar, email, role } or a minimal fallback object.
// ─────────────────────────────────────────────────────────────────────────────
const resolveParticipant = async (idStr) => {
  if (!idStr) return null;

  // Vendor
  const vendor = await Vendor.findById(idStr)
    .select("name avatar email role")
    .lean();
  if (vendor) return { ...vendor, participantType: "Vendor" };

  // Admin
  const admin = await Admin.findById(idStr)
    .select("name avatar email role")
    .lean();
  if (admin) return { ...admin, participantType: "Admin" };

  // User (storefront customer – unlikely in admin↔vendor threads)
  const user = await User.findById(idStr)
    .select("name avatar email role")
    .lean();
  if (user) return { ...user, participantType: "User" };

  return { _id: idStr, name: "Unknown User", participantType: "Unknown" };
};

// ─────────────────────────────────────────────────────────────────────────────
// Helper: determine the ID string of the "other" member in a conversation,
// given the current user's ID.
//
// Strategy (in priority order):
//   1. Use the typed `participants` array if it exists (new documents).
//   2. Fall back to the legacy `members` plain-string array.
// ─────────────────────────────────────────────────────────────────────────────
const getOtherIdStr = (conv, currentUserIdStr) => {
  // 1. New typed participants array
  if (conv.participants && conv.participants.length > 0) {
    const other = conv.participants.find(
      (p) => p.participantId && p.participantId.toString() !== currentUserIdStr
    );
    return other ? other.participantId.toString() : null;
  }

  // 2. Legacy members array (plain strings or ObjectIds)
  if (conv.members && conv.members.length > 0) {
    const other = conv.members.find((m) => {
      const idStr = m && m._id ? m._id.toString() : m ? m.toString() : null;
      return idStr && idStr !== currentUserIdStr;
    });
    if (!other) return null;
    return other._id ? other._id.toString() : other.toString();
  }

  return null;
};

// ─────────────────────────────────────────────────────────────────────────────
// Main enrichment helper.
// Reads the onlineUsers Map exported from server.js (or an empty Map if the
// server module hasn't registered it yet — safe during unit tests / cold start).
// ─────────────────────────────────────────────────────────────────────────────
const enrichConversation = async (conv, currentUserId) => {
  const currentUserIdStr = currentUserId?.toString();

  // Guard: empty conversation
  if (
    (!conv.participants || conv.participants.length === 0) &&
    (!conv.members || conv.members.length === 0)
  ) {
    return {
      _id: conv._id,
      participants: conv.participants || [],
      otherParticipant: null,
      lastMessage: conv.lastMessage || "No messages yet",
      lastMessageTime: conv.updatedAt,
      unreadCount: 0,
      createdAt: conv.createdAt,
      updatedAt: conv.updatedAt,
    };
  }

  // Find the OTHER participant's ID
  const otherId = getOtherIdStr(conv, currentUserIdStr);

  // Resolve their full record
  const otherParticipant = otherId ? await resolveParticipant(otherId) : null;

  // Attach live online status from the socket server's onlineUsers Map
  let onlineUsers = new Map();
  try {
    onlineUsers = require("../core/socket").onlineUsers || new Map();
  } catch (_) {}
  if (otherParticipant && otherId) {
    otherParticipant.online = onlineUsers.has(otherId);
  }

  // Resolve last message text
  let lastMsgText = conv.lastMessage || "No messages yet";
  let lastMsgTime = conv.updatedAt;
  if (conv.lastMessageId) {
    try {
      const lastMsgObj = await Message.findById(conv.lastMessageId).lean();
      if (lastMsgObj) {
        lastMsgText = lastMsgObj.text || lastMsgText;
        lastMsgTime = lastMsgObj.createdAt || lastMsgTime;
      }
    } catch (_) {}
  }

  // Unread count for current user from the Map field
  let unreadCount = 0;
  if (conv.unreadCounts && currentUserIdStr) {
    const raw = conv.unreadCounts instanceof Map
      ? conv.unreadCounts.get(currentUserIdStr)
      : conv.unreadCounts[currentUserIdStr];
    unreadCount = raw || 0;
  }

  return {
    _id: conv._id,
    participants: conv.participants || [],
    otherParticipant,
    lastMessage: lastMsgText,
    lastMessageTime: lastMsgTime,
    unreadCount,
    createdAt: conv.createdAt,
    updatedAt: conv.updatedAt,
  };
};

// ─────────────────────────────────────────────────────────────────────────────
// Helper: write both `members` (legacy) and `participants` (new) so old vendor-
// portal code keeps working and new admin code gets typed data.
// ─────────────────────────────────────────────────────────────────────────────
const buildConversationPayload = (idA, typeA, idB, typeB) => ({
  // Legacy: sorted string array used by vendor portal
  members: [idA.toString(), idB.toString()].sort(),
  // New: typed array used by admin-side enrichment
  participants: [
    { participantId: idA, participantType: typeA },
    { participantId: idB, participantType: typeB },
  ],
});

// =============================================================================
// 1. CREATE CONVERSATION (generic – vendor/user initiated)
// =============================================================================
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

  const sortedMembers = [currentUserId.toString(), participantId].sort();
  let conversation = await Conversation.findOne({
    members: { $all: sortedMembers, $size: 2 },
  });

  if (!conversation) {
    // Determine current user's type
    const currentType = req.vendor ? "Vendor" : req.admin ? "Admin" : "User";
    // Determine participant type (best-effort: check Vendor first, then Admin)
    let participantType = "User";
    if (await Vendor.exists({ _id: participantId })) participantType = "Vendor";
    else if (await Admin.exists({ _id: participantId })) participantType = "Admin";

    conversation = await Conversation.create({
      ...buildConversationPayload(currentUserId, currentType, participantId, participantType),
      groupTitle: `Conversation between ${currentUserId} and ${participantId}`,
    });
  }

  conversation = await Conversation.findById(conversation._id).lean();
  const enriched = await enrichConversation(conversation, currentUserId);
  res.status(200).json({ success: true, conversation: enriched });
});

// =============================================================================
// 2. GET ALL CONVERSATIONS FOR A STORE (vendor, by ID) — legacy endpoint (ownership verified)
// =============================================================================
const getAllStoreAllConversations = expressAsyncHandler(async (req, res) => {
  const vendorId = req.params.id;
  if (!mongoose.isValidObjectId(vendorId)) {
    return res.status(400).json({ success: false, message: "Invalid vendor ID" });
  }
  const actorVendorId = req.vendor?._id?.toString();
  if (!req.admin && (!actorVendorId || actorVendorId !== vendorId.toString())) {
    return res.status(403).json({ success: false, message: "Forbidden: cannot read another store's conversations" });
  }

  const conversations = await Conversation.find({
    $or: [{ members: { $in: [vendorId.toString()] } }, { "participants.participantId": vendorId }],
  })
    .sort({ updatedAt: -1 })
    .lean();
  const enriched = await Promise.all(
    conversations.map((conv) => enrichConversation(conv, vendorId))
  );
  res.status(200).json({ success: true, conversations: enriched });
});

// =============================================================================
// 3. GET ALL CONVERSATIONS FOR A USER (by ID) — legacy endpoint (ownership verified)
// =============================================================================
const getAllUserConversations = expressAsyncHandler(async (req, res) => {
  const userId = req.params.id;
  if (!mongoose.isValidObjectId(userId)) {
    return res.status(400).json({ success: false, message: "Invalid user ID" });
  }
  const actorId = req.actor?.id || req.user?._id?.toString();
  if (!req.admin && (!actorId || actorId !== userId.toString())) {
    return res.status(403).json({ success: false, message: "Forbidden: cannot read another user's conversations" });
  }

  const conversations = await Conversation.find({
    $or: [{ members: { $in: [userId.toString()] } }, { "participants.participantId": userId }],
  })
    .sort({ updatedAt: -1 })
    .lean();
  const enriched = await Promise.all(
    conversations.map((conv) => enrichConversation(conv, userId))
  );
  res.status(200).json({ success: true, conversations: enriched });
});

// =============================================================================
// 4. UPDATE LAST MESSAGE IN A CONVERSATION (participant membership verified)
// =============================================================================
const updateLastMessage = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ success: false, message: "Invalid conversation ID" });
  }
  const actorIdStr = req.actor?.id || req.user?._id?.toString() || req.vendor?._id?.toString() || req.admin?._id?.toString();
  if (!actorIdStr) {
    return res.status(401).json({ success: false, message: "Authentication required" });
  }

  const { lastMessage, lastMessageId } = req.body;
  const cleanText = typeof lastMessage === "string" ? lastMessage.trim().slice(0, 2000) : undefined;
  const update = {};
  if (cleanText !== undefined) update.lastMessage = cleanText;
  if (lastMessageId && mongoose.isValidObjectId(lastMessageId)) update.lastMessageId = lastMessageId;

  const filter = req.admin
    ? { _id: id }
    : {
        _id: id,
        $or: [
          { members: { $in: [actorIdStr] } },
          { "participants.participantId": new mongoose.Types.ObjectId(actorIdStr) },
        ],
      };

  const conversation = await Conversation.findOneAndUpdate(filter, update, { new: true });

  if (!conversation) {
    return res.status(404).json({ success: false, message: "Conversation not found or access denied" });
  }
  res.status(200).json({ success: true, conversation });
});

// =============================================================================
// 5. VENDOR SELF CONVERSATIONS  GET /api/vendors/conversations
//    otherParticipant is always overridden with ADMIN_DISPLAY_IDENTITY so
//    vendors always see "AbuadSupply Admin" — never a personal admin name.
// =============================================================================
const getVendorConversations = expressAsyncHandler(async (req, res) => {
  if (!req.vendor?._id) {
    return res.status(401).json({ success: false, message: "Vendor not authenticated" });
  }
  const vendorId = req.vendor._id;
  const conversations = await Conversation.find({
    $or: [
      { members: { $in: [vendorId.toString()] } },
      { "participants.participantId": vendorId },
    ],
  })
    .sort({ updatedAt: -1 })
    .lean();

  // Compute online status of admin from the socket server's onlineUsers Map
  let onlineUsers = new Map();
  try { onlineUsers = require("../core/socket").onlineUsers || new Map(); } catch (_) {}

  const enriched = await Promise.all(
    conversations.map(async (conv) => {
      const base = await enrichConversation(conv, vendorId);
      // Find the admin participant ID (if stored in participants array)
      const adminEntry = (conv.participants || []).find(p => p.participantType === "Admin");
      const adminIdStr = adminEntry?.participantId?.toString();
      const isAdminOnline = adminIdStr ? onlineUsers.has(adminIdStr) : false;

      return {
        ...base,
        otherParticipant: {
          ...ADMIN_DISPLAY_IDENTITY,
          online: isAdminOnline,
          // preserve _id so receiverId resolves correctly on send
          _id: adminIdStr || base.otherParticipant?._id,
        },
      };
    })
  );
  res.status(200).json({ success: true, conversations: enriched });
});

// =============================================================================
// 6. GET CONVERSATION BY ID (vendor version — includes messages)
// =============================================================================
const getConversationById = expressAsyncHandler(async (req, res) => {
  if (!req.vendor?._id) {
    return res.status(401).json({ success: false, message: "Vendor not authenticated" });
  }
  const { id } = req.params;
  const vendorId = req.vendor._id;
  const vendorIdStr = vendorId.toString();

  const conversation = await Conversation.findOne({
    _id: id,
    $or: [
      { members: { $in: [vendorIdStr] } },
      { "participants.participantId": vendorId },
    ],
  }).lean();

  if (!conversation) {
    return res.status(404).json({ success: false, message: "Conversation not found" });
  }

  const messages = await Message.find({ conversationId: id })
    .sort({ createdAt: 1 })
    .lean();

  // Mark all messages as read for this vendor
  await Message.updateMany(
    { conversationId: id, readBy: { $ne: vendorIdStr } },
    { $addToSet: { readBy: vendorIdStr } }
  );
  // Reset vendor's unread count
  await Conversation.findByIdAndUpdate(id, {
    [`unreadCounts.${vendorIdStr}`]: 0,
  });

  // Compute admin online status
  let onlineUsers = new Map();
  try { onlineUsers = require("../core/socket").onlineUsers || new Map(); } catch (_) {}
  const adminEntry = (conversation.participants || []).find(p => p.participantType === "Admin");
  const adminIdStr2 = adminEntry?.participantId?.toString();

  // Always expose admin as ADMIN_DISPLAY_IDENTITY to the vendor
  const adminIdentity = {
    ...ADMIN_DISPLAY_IDENTITY,
    online: adminIdStr2 ? onlineUsers.has(adminIdStr2) : false,
    _id: adminIdStr2 || undefined,
  };

  res.status(200).json({ success: true, conversation: { ...conversation, otherParticipant: adminIdentity }, messages });
});

// =============================================================================
// 7. ADMIN SELF CONVERSATIONS  GET /api/admin/conversations
// =============================================================================
const getAdminConversations = expressAsyncHandler(async (req, res) => {
  if (!req.admin?._id) {
    return res.status(401).json({ success: false, message: "Admin not authenticated" });
  }
  const adminId = req.admin._id;
  const adminIdStr = adminId.toString();

  const conversations = await Conversation.find({
    $or: [
      { members: { $in: [adminIdStr] } },
      { "participants.participantId": adminId },
    ],
  })
    .sort({ updatedAt: -1 })
    .lean();

  const enriched = await Promise.all(
    conversations.map((conv) => enrichConversation(conv, adminId))
  );
  res.status(200).json({ success: true, conversations: enriched });
});

// =============================================================================
// 8. START OR GET CONVERSATION BETWEEN ADMIN AND VENDOR
//    POST /api/admin/conversations/start  { vendorId }
// =============================================================================
const startAdminVendorConversation = expressAsyncHandler(async (req, res) => {
  if (!req.admin?._id) {
    return res.status(401).json({ success: false, message: "Admin not authenticated" });
  }
  const adminId = req.admin._id;
  const adminIdStr = adminId.toString();
  const { vendorId } = req.body;

  if (!vendorId) {
    return res.status(400).json({ success: false, message: "Vendor ID required" });
  }

  // Confirm vendor exists
  const vendor = await Vendor.findById(vendorId).select("name avatar email role").lean();
  if (!vendor) {
    return res.status(404).json({ success: false, message: "Vendor not found" });
  }

  // Find existing or create new — search by both legacy members and typed participants
  let conversation = await Conversation.findOne({
    $or: [
      { members: { $all: [adminIdStr, vendorId.toString()].sort(), $size: 2 } },
      {
        "participants.participantId": { $all: [adminId, new mongoose.Types.ObjectId(vendorId)] },
      },
    ],
  }).lean();

  if (!conversation) {
    const created = await Conversation.create({
      ...buildConversationPayload(adminId, "Admin", vendorId, "Vendor"),
      groupTitle: "Admin-Vendor conversation",
    });
    conversation = await Conversation.findById(created._id).lean();
  } else if (!conversation.participants || conversation.participants.length === 0) {
    // Backfill participants on legacy doc
    await Conversation.findByIdAndUpdate(conversation._id, {
      participants: [
        { participantId: adminId, participantType: "Admin" },
        { participantId: vendorId, participantType: "Vendor" },
      ],
    });
    conversation = await Conversation.findById(conversation._id).lean();
  }

  const enriched = await enrichConversation(conversation, adminId);
  res.status(200).json({ success: true, conversation: enriched });
});

// =============================================================================
// 9. GET CONVERSATION BY ID (admin version — includes messages + marks as read)
//    GET /api/admin/conversations/:id
// =============================================================================
const getAdminConversationById = expressAsyncHandler(async (req, res) => {
  if (!req.admin?._id) {
    return res.status(401).json({ success: false, message: "Admin not authenticated" });
  }
  const { id } = req.params;
  const adminId = req.admin._id;
  const adminIdStr = adminId.toString();

  const conversation = await Conversation.findOne({
    _id: id,
    $or: [
      { members: { $in: [adminIdStr] } },
      { "participants.participantId": adminId },
    ],
  }).lean();

  if (!conversation) {
    return res.status(404).json({ success: false, message: "Conversation not found" });
  }

  const messages = await Message.find({ conversationId: id })
    .sort({ createdAt: 1 })
    .lean();

  // Mark all messages as read for this admin
  await Message.updateMany(
    { conversationId: id, readBy: { $ne: adminIdStr } },
    { $addToSet: { readBy: adminIdStr } }
  );
  // Reset admin's unread count for this conversation
  await Conversation.findByIdAndUpdate(id, {
    [`unreadCounts.${adminIdStr}`]: 0,
  });

  res.status(200).json({ success: true, conversation, messages });
});

// =============================================================================
// 10. HTTP SEND-MESSAGE FALLBACK (when socket is disconnected)
//     POST /api/admin/messages/:conversationId
// =============================================================================
const adminSendMessage = expressAsyncHandler(async (req, res) => {
  if (!req.admin?._id) {
    return res.status(401).json({ success: false, message: "Admin not authenticated" });
  }
  const adminIdStr = req.admin._id.toString();
  const { conversationId } = req.params;
  const { text } = req.body;

  if (!text?.trim()) {
    return res.status(400).json({ success: false, message: "Message text required" });
  }

  const conversation = await Conversation.findOne({
    _id: conversationId,
    $or: [
      { members: { $in: [adminIdStr] } },
      { "participants.participantId": req.admin._id },
    ],
  }).lean();

  if (!conversation) {
    return res.status(404).json({ success: false, message: "Conversation not found" });
  }

  // Resolve receiver (the non-admin participant)
  const receiverId = getOtherIdStr(conversation, adminIdStr);

  const message = await Message.create({
    conversationId,
    text: text.trim(),
    sender: adminIdStr,
    readBy: [adminIdStr], // sender has already "read" their own message
  });

  // Update conversation last message and increment receiver's unread count
  const updatePayload = {
    lastMessage: text.trim(),
    lastMessageId: message._id,
    updatedAt: new Date(),
  };
  if (receiverId) {
    updatePayload[`unreadCounts.${receiverId}`] = (
      (conversation.unreadCounts?.[receiverId] || 0) + 1
    );
  }
  await Conversation.findByIdAndUpdate(conversationId, updatePayload);

  res.status(201).json({ success: true, message });
});

// =============================================================================
// 11. HTTP GET MESSAGES  GET /api/admin/messages/:conversationId
// =============================================================================
const adminGetMessages = expressAsyncHandler(async (req, res) => {
  if (!req.admin?._id) {
    return res.status(401).json({ success: false, message: "Admin not authenticated" });
  }
  const adminIdStr = req.admin._id.toString();
  const { conversationId } = req.params;

  const conversation = await Conversation.findOne({
    _id: conversationId,
    $or: [
      { members: { $in: [adminIdStr] } },
      { "participants.participantId": req.admin._id },
    ],
  }).lean();

  if (!conversation) {
    return res.status(404).json({ success: false, message: "Conversation not found" });
  }

  const messages = await Message.find({ conversationId })
    .sort({ createdAt: 1 })
    .lean();

  // Mark messages as read and reset unread count
  await Message.updateMany(
    { conversationId, readBy: { $ne: adminIdStr } },
    { $addToSet: { readBy: adminIdStr } }
  );
  await Conversation.findByIdAndUpdate(conversationId, {
    [`unreadCounts.${adminIdStr}`]: 0,
  });

  res.status(200).json({ success: true, messages });
});

// =============================================================================
// 12. VENDOR → ADMIN: get-or-create the single persistent conversation thread
//     POST /api/vendors/conversations/ensure-admin
//     Idempotent — always returns the same conversation for this vendor,
//     never creates duplicates. No body params needed; the admin is the platform.
// =============================================================================
const ensureVendorAdminConversation = expressAsyncHandler(async (req, res) => {
  if (!req.vendor?._id) {
    return res.status(401).json({ success: false, message: "Vendor not authenticated" });
  }
  const vendorId = req.vendor._id;
  const vendorIdStr = vendorId.toString();

  // Find all admins to check against legacy members array
  const allAdmins = await Admin.find().select("_id").lean();
  const allAdminIdStrs = allAdmins.map(a => a._id.toString());
  const allAdminIdsObj = allAdmins.map(a => a._id);

  // Search by both legacy members and typed participants — covers all doc formats
  // We search for ANY admin, not a specific one, to avoid duplicate race conditions
  let conversation = await Conversation.findOne({
    $or: [
      {
        $and: [
          // Legacy arrays are untyped, so we must check both String and ObjectId forms
          { members: { $in: [vendorIdStr, vendorId] } },
          { members: { $in: [...allAdminIdStrs, ...allAdminIdsObj] } }
        ]
      },
      {
        $and: [
          { "participants.participantId": vendorId },
          { "participants.participantType": "Admin" },
        ],
      },
    ],
  }).lean();

  if (!conversation) {
    // If we must create one, pick any active admin to bind
    const anyAdmin = allAdmins[0];
    if (!anyAdmin) {
      return res.status(503).json({ success: false, message: "No admin account available" });
    }
    const adminId = anyAdmin._id;

    const created = await Conversation.create({
      ...buildConversationPayload(vendorId, "Vendor", adminId, "Admin"),
      groupTitle: "Vendor-Admin conversation",
    });
    conversation = await Conversation.findById(created._id).lean();
  } else if (!conversation.participants || conversation.participants.length === 0) {
    // Backfill participants on legacy doc
    // Find which admin was in the members array
    const adminIdStr = conversation.members.find(m => allAdminIdStrs.includes(m.toString()));
    const adminId = adminIdStr || allAdmins[0]._id;
    
    await Conversation.findByIdAndUpdate(conversation._id, {
      participants: [
        { participantId: vendorId, participantType: "Vendor" },
        { participantId: adminId, participantType: "Admin" },
      ],
    });
    conversation = await Conversation.findById(conversation._id).lean();
  }

  // Compute admin online status. We display ANY admin as online if AT LEAST ONE admin is online.
  let onlineUsers = new Map();
  try { onlineUsers = require("../core/socket").onlineUsers || new Map(); } catch (_) {}
  const isAnyAdminOnline = allAdminIdStrs.some(id => onlineUsers.has(id));

  const adminIdentity = {
    ...ADMIN_DISPLAY_IDENTITY,
    online: isAnyAdminOnline,
    _id: conversation.participants?.find(p => p.participantType === "Admin")?.participantId || allAdmins[0]._id,
  };

  const unreadRaw = conversation.unreadCounts instanceof Map
    ? conversation.unreadCounts.get(vendorIdStr)
    : conversation.unreadCounts?.[vendorIdStr];

  res.status(200).json({
    success: true,
    conversation: {
      _id: conversation._id,
      participants: conversation.participants || [],
      otherParticipant: adminIdentity,
      lastMessage: conversation.lastMessage || "No messages yet",
      lastMessageTime: conversation.updatedAt,
      unreadCount: unreadRaw || 0,
      createdAt: conversation.createdAt,
      updatedAt: conversation.updatedAt,
    },
  });
});

// =============================================================================
// 13. HTTP SEND MESSAGE (VENDOR)  POST /api/vendors/messages/:conversationId
// =============================================================================
const vendorSendMessage = expressAsyncHandler(async (req, res) => {
  if (!req.vendor?._id) {
    return res.status(401).json({ success: false, message: "Vendor not authenticated" });
  }
  const vendorIdStr = req.vendor._id.toString();
  const { conversationId } = req.params;
  const { text, receiverId } = req.body;

  if (!text?.trim()) {
    return res.status(400).json({ success: false, message: "Message text required" });
  }

  const conversation = await Conversation.findOne({
    _id: conversationId,
    $or: [
      { members: { $in: [vendorIdStr] } },
      { "participants.participantId": req.vendor._id },
    ],
  }).lean();

  if (!conversation) {
    return res.status(404).json({ success: false, message: "Conversation not found" });
  }

  // If receiverId isn't provided, try to find the admin
  const actualReceiverId = receiverId || getOtherIdStr(conversation, vendorIdStr);

  const message = await Message.create({
    conversationId,
    text: text.trim(),
    sender: vendorIdStr,
    readBy: [vendorIdStr], // sender has already "read" their own message
  });

  // Update conversation last message and increment receiver's unread count
  const updatePayload = {
    lastMessage: text.trim(),
    lastMessageId: message._id,
    updatedAt: new Date(),
  };
  if (actualReceiverId) {
    updatePayload[`unreadCounts.${actualReceiverId}`] = (
      (conversation.unreadCounts?.[actualReceiverId] || 0) + 1
    );
  }
  await Conversation.findByIdAndUpdate(conversationId, updatePayload);

  res.status(201).json({ success: true, message });
});

// =============================================================================
// EXPORTS
// =============================================================================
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
  adminSendMessage,
  adminGetMessages,
  ensureVendorAdminConversation,
  vendorSendMessage,
};