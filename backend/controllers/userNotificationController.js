const expressAsyncHandler = require('express-async-handler');
const Notification = require('../models/notificationModel');

// ─── Internal helper: create a user-facing notification ──────────────────────
// Exported for use by other controllers (orderController, returnController, etc.)
const createUserNotification = async (userId, type, message, relatedEntityId, relatedEntityType) => {
  try {
    await Notification.create({
      userId,
      target: 'user',
      type,
      message,
      relatedEntityId: relatedEntityId || null,
      relatedEntityType: relatedEntityType || null,
      isRead: false,
    });
  } catch (err) {
    console.error('Failed to create user notification:', err.message);
  }
};

// ── GET /api/notifications ────────────────────────────────────────────────────
const getUserNotifications = expressAsyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const skip = (Number(page) - 1) * Number(limit);

  const [notifications, total] = await Promise.all([
    Notification.find({ userId: req.user._id, target: 'user' })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit)),
    Notification.countDocuments({ userId: req.user._id, target: 'user' }),
  ]);

  res.status(200).json({ success: true, notifications, total, page: Number(page) });
});

// ── GET /api/notifications/count ──────────────────────────────────────────────
const getNotificationCount = expressAsyncHandler(async (req, res) => {
  const unreadCount = await Notification.countDocuments({
    userId: req.user._id,
    target: 'user',
    isRead: false,
  });
  res.status(200).json({ success: true, unreadCount });
});

// ── PUT /api/notifications/:id/read ──────────────────────────────────────────
const markNotificationRead = expressAsyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    { isRead: true },
    { new: true }
  );
  if (!notification) return res.status(404).json({ message: 'Notification not found' });
  res.status(200).json({ success: true, notification });
});

// ── PUT /api/notifications/read-all ──────────────────────────────────────────
const markAllRead = expressAsyncHandler(async (req, res) => {
  await Notification.updateMany(
    { userId: req.user._id, target: 'user', isRead: false },
    { isRead: true }
  );
  res.status(200).json({ success: true, message: 'All notifications marked as read.' });
});

// ── DELETE /api/notifications/:id ────────────────────────────────────────────
const deleteNotification = expressAsyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  });
  if (!notification) return res.status(404).json({ message: 'Notification not found' });
  res.status(200).json({ success: true, message: 'Notification deleted.' });
});

module.exports = {
  createUserNotification,
  getUserNotifications,
  getNotificationCount,
  markNotificationRead,
  markAllRead,
  deleteNotification,
};
