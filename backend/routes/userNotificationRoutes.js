const express = require('express');
const router = express.Router();
const { isAuthenticated } = require('../middleware/authMiddleware');
const {
  getUserNotifications,
  getNotificationCount,
  markNotificationRead,
  markAllRead,
  deleteNotification,
} = require('../controllers/userNotificationController');

router.get('/', isAuthenticated, getUserNotifications);
router.get('/count', isAuthenticated, getNotificationCount);
router.put('/read-all', isAuthenticated, markAllRead);
router.put('/:id/read', isAuthenticated, markNotificationRead);
router.delete('/:id', isAuthenticated, deleteNotification);

module.exports = router;
