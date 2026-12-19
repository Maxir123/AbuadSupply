const express = require('express');
const router = express.Router();
const { requireAnyActor } = require('../core/permissions');
const {
  createNewConversation,
  getAllStoreAllConversations,
  getAllUserConversations,
  updateLastMessage,
} = require('../controllers/conversationController');

router.post('/create-new-conversation', requireAnyActor, createNewConversation);
router.get('/get-all-store-conversations/:id', requireAnyActor, getAllStoreAllConversations);
router.get('/get-all-user-conversations/:id', requireAnyActor, getAllUserConversations);
router.put('/update-last-message/:id', requireAnyActor, updateLastMessage);

module.exports = router;