const mongoose = require('mongoose');
const Message = require('../models/messageModel');
const Conversation = require('../models/conversationModel');
const expressAsyncHandler = require('express-async-handler');
const cloudinary = require('../utils/cloudinary');
const { extractParticipantIds } = require('../core/socket');

function getRequestActorIds(req) {
  const ids = [];
  if (req.vendor?._id) ids.push(req.vendor._id.toString());
  if (req.user?._id) ids.push(req.user._id.toString());
  if (req.admin?._id) ids.push(req.admin._id.toString());
  return ids;
}

const createNewMessage = expressAsyncHandler(async (req, res) => {
  const conversationId = req.params.conversationId || req.body.conversationId;
  const { text, images } = req.body;
  const actorIds = getRequestActorIds(req);

  if (actorIds.length === 0) {
    return res.status(401).json({ success: false, message: 'Authentication required' });
  }
  if (!mongoose.Types.ObjectId.isValid(conversationId)) {
    return res.status(400).json({ success: false, message: 'Invalid conversation ID' });
  }

  const conversation = await Conversation.findById(conversationId).select('participants members').lean();
  if (!conversation) {
    return res.status(404).json({ success: false, message: 'Conversation not found' });
  }

  const memberSet = extractParticipantIds(conversation);
  const senderId = actorIds.find((id) => memberSet.has(id));
  if (!senderId) {
    return res.status(403).json({ success: false, message: 'Not authorized for this conversation' });
  }

  const cleanText = typeof text === 'string' ? text.trim().slice(0, 5000) : '';
  if (!cleanText && !images) {
    return res.status(400).json({ success: false, message: 'Message text or image is required' });
  }

  let imageData = null;
  if (typeof images === 'string' && images.startsWith('data:image/')) {
    const myCloud = await cloudinary.uploader.upload(images, {
      folder: 'messages',
      resource_type: 'image',
    });
    imageData = { public_id: myCloud.public_id, url: myCloud.secure_url };
  }

  const message = await Message.create({
    conversationId: String(conversationId),
    text: cleanText,
    sender: senderId,
    images: imageData,
    readBy: [senderId],
  });

  await Conversation.findByIdAndUpdate(conversationId, {
    lastMessage: cleanText || '[Image]',
    lastMessageId: String(message._id),
    updatedAt: new Date(),
  });

  return res.status(201).json({ success: true, message });
});

const getAllMessagesWithConversation = expressAsyncHandler(async (req, res) => {
  const id = req.params.conversationId || req.params.id;
  const actorIds = getRequestActorIds(req);

  if (actorIds.length === 0) {
    return res.status(401).json({ success: false, message: 'Authentication required' });
  }
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ success: false, message: 'Invalid conversation ID' });
  }

  const conversation = await Conversation.findById(id).select('participants members').lean();
  if (!conversation) {
    return res.status(404).json({ success: false, message: 'Conversation not found' });
  }

  const memberSet = extractParticipantIds(conversation);
  const authorized = req.admin || actorIds.some((actorId) => memberSet.has(actorId));
  if (!authorized) {
    return res.status(403).json({ success: false, message: 'Not authorized to view this conversation' });
  }

  const messages = await Message.find({ conversationId: String(id) }).sort({ createdAt: 1 }).lean();
  return res.status(200).json({ success: true, messages });
});

module.exports = { createNewMessage, getAllMessagesWithConversation };
