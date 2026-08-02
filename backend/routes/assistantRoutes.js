const express = require("express");
const router = express.Router();
const { requireAssistantToken } = require("../middleware/assistantAuth");
const {
  getSalesSummary,
  getTopVendors,
  getRecentOrders,
} = require("../controllers/assistantController");
const { getArcjet, getArcjetModule, arcjetMiddleware } = require('../config/arcjet');

const protectAssistant = arcjetMiddleware(() => {
  const mode = process.env.ARCJET_KEY ? 'LIVE' : 'DRY_RUN';
  const { tokenBucket } = getArcjetModule();
  return getArcjet().withRule(
    tokenBucket({
      mode,
      characteristics: ['ip.src'],
      refillRate: 10,
      interval: 60, // 10 requests per 60 seconds
      capacity: 50, // Burst up to 50
    })
  );
});

/**
 * All routes are protected by requireAssistantToken.
 * This is intentionally NOT isAdmin — the assistant uses a simple shared
 * secret (X-Assistant-Token header) rather than a Clerk session cookie.
 */

// GET /api/assistant/sales-summary?period=today|week|month|all
router.get("/sales-summary", requireAssistantToken, protectAssistant, getSalesSummary);

// GET /api/assistant/top-vendors?limit=5
router.get("/top-vendors", requireAssistantToken, protectAssistant, getTopVendors);

// GET /api/assistant/recent-orders?status=pending&limit=10
router.get("/recent-orders", requireAssistantToken, protectAssistant, getRecentOrders);

module.exports = router;
