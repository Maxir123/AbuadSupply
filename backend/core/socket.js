const { Server } = require('socket.io');
const { verifyToken } = require('@clerk/express');
const mongoose = require('mongoose');
const Vendor = require('../models/vendorModel');
const Admin = require('../models/adminModel');
const User = require('../models/userModel');
const Message = require('../models/messageModel');
const Conversation = require('../models/conversationModel');

const onlineUsers = new Map();

function extractParticipantIds(conversation) {
  const ids = new Set();
  if (Array.isArray(conversation?.participants)) {
    conversation.participants.forEach((p) => {
      if (p?.participantId) ids.add(String(p.participantId));
    });
  }
  if (Array.isArray(conversation?.members)) {
    conversation.members.forEach((m) => {
      if (m) ids.add(String(m));
    });
  }
  return ids;
}

function initSocket(httpServer, allowedOrigins = []) {
  const io = new Server(httpServer, {
    cors: {
      origin: allowedOrigins,
      credentials: true,
    },
  });

  // Authenticate all three roles (Admin, Vendor, User) strictly via Clerk JWT
  io.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        (typeof socket.handshake.headers?.authorization === 'string' &&
        /^Bearer\s+/i.test(socket.handshake.headers.authorization)
          ? socket.handshake.headers.authorization.replace(/^Bearer\s+/i, '').trim()
          : null);

      if (!token) {
        return next(new Error('Authentication token required'));
      }
      if (!process.env.CLERK_SECRET_KEY) {
        return next(new Error('Server authentication not configured'));
      }

      const decoded = await verifyToken(token, { secretKey: process.env.CLERK_SECRET_KEY });
      const clerkUserId = decoded?.sub;
      if (!clerkUserId) {
        return next(new Error('Invalid authentication token'));
      }

      const [admin, vendor, user] = await Promise.all([
        Admin.findOne({ clerkUserId, isActive: { $ne: false } }).select('_id name').lean(),
        Vendor.findOne({ clerkUserId, status: 'approved', isBlocked: { $ne: true } }).select('_id name').lean(),
        User.findOne({ clerkUserId, isBlocked: { $ne: true }, isDeleted: { $ne: true } }).select('_id name').lean(),
      ]);

      const actors = [];
      if (admin) actors.push({ id: admin._id.toString(), role: 'admin', name: admin.name });
      if (vendor) actors.push({ id: vendor._id.toString(), role: 'vendor', name: vendor.name });
      if (user) actors.push({ id: user._id.toString(), role: 'user', name: user.name });

      if (actors.length === 0) {
        return next(new Error('User not found or suspended'));
      }

      // Primary socket actor (if caller specifies preferredRole, match only if authorized)
      const preferredRole = socket.handshake.auth?.role;
      const primary =
        (preferredRole && actors.find((a) => a.role === preferredRole)) || actors[0];

      socket.user = {
        ...primary,
        actorIds: actors.map((a) => a.id),
      };
      return next();
    } catch (err) {
      return next(new Error('Authentication failed'));
    }
  });

  io.on('connection', (socket) => {
    for (const actorId of socket.user.actorIds) {
      onlineUsers.set(actorId, socket.id);
      io.emit('user-online', { userId: actorId });
    }

    socket.on('join-conversation', async (conversationId) => {
      try {
        if (!mongoose.Types.ObjectId.isValid(conversationId)) {
          return socket.emit('message-error', { error: 'Invalid conversation ID' });
        }
        const conv = await Conversation.findById(conversationId).select('participants members').lean();
        if (!conv) {
          return socket.emit('message-error', { error: 'Conversation not found' });
        }
        const memberSet = extractParticipantIds(conv);
        const authorizedActor = socket.user.actorIds.find((id) => memberSet.has(id));
        if (!authorizedActor) {
          return socket.emit('message-error', { error: 'Not authorized to join this conversation' });
        }
        socket.join(String(conversationId));
      } catch (err) {
        socket.emit('message-error', { error: 'Failed to join conversation' });
      }
    });

    socket.on('leave-conversation', (conversationId) => {
      if (mongoose.Types.ObjectId.isValid(conversationId)) {
        socket.leave(String(conversationId));
      }
    });

    socket.on('send-message', async (data) => {
      try {
        const { conversationId, text } = data || {};
        if (!mongoose.Types.ObjectId.isValid(conversationId)) {
          return socket.emit('message-error', { error: 'Invalid conversation ID' });
        }
        const cleanText = typeof text === 'string' ? text.trim().slice(0, 5000) : '';
        if (!cleanText) {
          return socket.emit('message-error', { error: 'Message text is required' });
        }

        const conv = await Conversation.findById(conversationId).select('participants members').lean();
        if (!conv) {
          return socket.emit('message-error', { error: 'Conversation not found' });
        }

        const memberSet = extractParticipantIds(conv);
        const senderId = socket.user.actorIds.find((id) => memberSet.has(id));
        if (!senderId) {
          return socket.emit('message-error', { error: 'Not authorized to send to this conversation' });
        }

        const message = await Message.create({
          conversationId: String(conversationId),
          text: cleanText,
          sender: senderId,
          readBy: [senderId],
        });

        // Increment unreadCounts strictly for verified peer participants (never client-supplied receiverId)
        const incOps = {};
        const peerIds = [...memberSet].filter((id) => id !== senderId);
        for (const peerId of peerIds) {
          if (mongoose.Types.ObjectId.isValid(peerId)) {
            incOps[`unreadCounts.${peerId}`] = 1;
          }
        }

        await Conversation.findByIdAndUpdate(conversationId, {
          $set: {
            lastMessage: cleanText,
            lastMessageId: String(message._id),
            updatedAt: new Date(),
          },
          ...(Object.keys(incOps).length > 0 ? { $inc: incOps } : {}),
        });

        const messageData = {
          _id: message._id,
          conversationId: String(conversationId),
          text: cleanText,
          sender: senderId,
          createdAt: message.createdAt,
        };

        io.to(String(conversationId)).emit('new-message', messageData);

        for (const peerId of peerIds) {
          const receiverSocketId = onlineUsers.get(peerId);
          if (receiverSocketId) {
            io.to(receiverSocketId).emit('message-notification', {
              conversationId: String(conversationId),
              senderName: socket.user.name,
              text: cleanText,
            });
          }
        }
      } catch (err) {
        console.error('Error sending message:', err.message);
        socket.emit('message-error', { error: 'Failed to send message' });
      }
    });

    socket.on('typing', async ({ conversationId, isTyping, senderName } = {}) => {
      if (!mongoose.Types.ObjectId.isValid(conversationId)) return;
      if (!socket.rooms.has(String(conversationId))) return;
      socket.to(String(conversationId)).emit('user-typing', {
        senderName: socket.user.name || senderName,
        isTyping: Boolean(isTyping),
      });
    });

    socket.on('disconnect', () => {
      for (const actorId of socket.user.actorIds) {
        if (onlineUsers.get(actorId) === socket.id) {
          onlineUsers.delete(actorId);
          io.emit('user-offline', { userId: actorId });
        }
      }
    });
  });

  return io;
}

module.exports = { initSocket, onlineUsers, extractParticipantIds };
