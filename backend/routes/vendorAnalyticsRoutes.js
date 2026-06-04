const express = require("express");
const router = express.Router();
const { getVendorDashboardAnalytics, getVendorSalesAnalytics } = require("../controllers/vendorAnalyticsController");
const { isVendor } = require("../middleware/authMiddleware");

router.get("/dashboard/analytics", isVendor, getVendorDashboardAnalytics);
router.get("/sales-analytics", isVendor, getVendorSalesAnalytics);

module.exports = router;