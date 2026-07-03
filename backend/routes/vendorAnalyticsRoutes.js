const express = require("express");
const router = express.Router();
const { getVendorDashboardAnalytics, getVendorSalesAnalytics } = require("../controllers/vendorAnalyticsController");
const { isVendor } = require("../middleware/authMiddleware");
const { requireFeature } = require("../middleware/subscriptionMiddleware");

router.get("/dashboard/analytics", isVendor, getVendorDashboardAnalytics);
router.get("/sales-analytics", isVendor, requireFeature('advancedAnalytics'), getVendorSalesAnalytics);

module.exports = router;