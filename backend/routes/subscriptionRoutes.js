const express = require("express");
const router = express.Router();
const { isVendor, isAdmin } = require("../middleware/authMiddleware");
const {
  getPlans,
  getPlan,
  getMySubscription,
  initiatePayment,
  paymentCallback,
  webhook,
  scheduleDowngrade,
  cancelSubscription,
  getPaymentHistory,
  getSubscriptionHistory,
  initPlans,
} = require("../controllers/subscriptionController");

// Public routes
router.get("/plans", getPlans);
router.get("/plans/:slug", getPlan);

// Vendor routes (protected)
router.get("/my-subscription", isVendor, getMySubscription);
router.post("/initiate-payment", isVendor, initiatePayment);
router.post("/schedule-downgrade", isVendor, scheduleDowngrade);
router.post("/cancel", isVendor, cancelSubscription);
router.get("/payments", isVendor, getPaymentHistory);
router.get("/history", isVendor, getSubscriptionHistory);

// Paystack callback & webhook (no auth — Paystack calls these)
router.get("/callback", paymentCallback);
router.post("/webhook", webhook);

// Admin: init plans
router.post("/init-plans", isAdmin, initPlans);

module.exports = router;
