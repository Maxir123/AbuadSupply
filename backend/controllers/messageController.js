const Message = require("../models/messageModel");
const Conversation = require("../models/conversationModel");
const expressAsyncHandler = require("express-async-handler");
const cloudinary = require("cloudinary").v2;

const createNewMessage = expressAsyncHandler(async (req, res) => {
  const { conversationId } = req.params;
  const { text, images } = req.body;
  const senderId = req.vendor?._id || req.user?._id;

  let imageData = null;
  if (images) {
    const myCloud = await cloudinary.uploader.upload(images, { folder: "messages" });
    imageData = { public_id: myCloud.public_id, url: myCloud.url };
  }

  const message = await Message.create({
    conversationId,
    text,
    sender: senderId,
    images: imageData,
  });

  await Conversation.findByIdAndUpdate(conversationId, {
    lastMessage: text,
    lastMessageId: message._id,
    updatedAt: new Date(),
  });

  res.status(201).json({ success: true, message });
});

const getAllMessagesWithConversation = expressAsyncHandler(async (req, res) => {
  const id = req.params.conversationId || req.params.id;
  const messages = await Message.find({ conversationId: id }).sort({ createdAt: 1 });
  res.status(200).json({ success: true, messages });
});

module.exports = { createNewMessage, getAllMessagesWithConversation };