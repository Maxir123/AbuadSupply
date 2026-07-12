const express = require("express");
const { clerkWebhookHandler } = require("../controllers/clerkWebhookController");

const router = express.Router();

// Clerk webhook expects raw body, which will be handled in server.js
router.post("/", clerkWebhookHandler);

module.exports = router;
