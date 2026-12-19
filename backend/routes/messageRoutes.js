const express = require('express')
const router = express.Router()
const { requireAnyActor } = require('../core/permissions')
const { createNewMessage, getAllMessagesWithConversation } = require('../controllers/messageController')

router.post('/create-new-message', requireAnyActor, createNewMessage )
router.get('/get-all-messages/:id', requireAnyActor, getAllMessagesWithConversation)

module.exports = router
