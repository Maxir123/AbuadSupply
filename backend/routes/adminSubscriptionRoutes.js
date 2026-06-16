const express = require("express");
const router = express.Router();
const { isAdmin } = require("../middleware/authMiddleware");
const {
  getAllPlans,
  createPlan,
  updatePlan,
  deletePlan,
  getAllVendorSubscriptions,
  getVendorSubscriptionById,
  adminUpdateVendorSubscription,
  forceDowngrade,
  suspendSubscription,
  getRevenueAnalytics,
  getSubscriptionHistory,
  getSubscriptionDashboardStats,
} = require("../controllers/adminSubscriptionController");

// Plan management
router.get("/plans", isAdmin, getAllPlans);
router.post("/plans", isAdmin, createPlan);
router.put("/plans/:id", isAdmin, updatePlan);
router.delete("/plans/:id", isAdmin, deletePlan);

// Vendor subscriptions
router.get("/vendor-subscriptions", isAdmin, getAllVendorSubscriptions);
router.get("/vendor-subscriptions/:id", isAdmin, getVendorSubscriptionById);
router.put("/vendor-subscriptions/:id", isAdmin, adminUpdateVendorSubscription);
router.post("/vendor-subscriptions/:id/force-downgrade", isAdmin, forceDowngrade);
router.post("/vendor-subscriptions/:id/suspend", isAdmin, suspendSubscription);

// Analytics
router.get("/revenue-analytics", isAdmin, getRevenueAnalytics);
router.get("/history", isAdmin, getSubscriptionHistory);
router.get("/dashboard-stats", isAdmin, getSubscriptionDashboardStats);

module.exports = router;
