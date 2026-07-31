const express = require("express");
const router = express.Router();
const { getArcjet, getArcjetModule, arcjetMiddleware } = require('../config/arcjet');

// Escalated protection for order creation (checkout):
// blocks automated bots and enforces a tighter rate limit
// to deter automated bulk-order abuse and card-testing attacks.
const protectOrderCreate = arcjetMiddleware(() => {
  const mode = process.env.ARCJET_KEY ? 'LIVE' : 'DRY_RUN';
  const { detectBot, slidingWindow } = getArcjetModule();
  return getArcjet()
    .withRule(detectBot({ mode, deny: ['AUTOMATED', 'SCRIPTING'] }))
    .withRule(slidingWindow({ mode, interval: 60, max: 15 }));
});
const { 
  getVendorOrders, 
  getMyOrderById, 
  getSingleOrder, 
  updateOrderStatus, 
  deleteOrder, 
  createOrder, 
  getUserOrders,
  getSubOrdersForVendor,
  cancelPendingOrder,
} = require("../controllers/orderController");
const { isVendor, isAuthenticated } = require("../middleware/authMiddleware");

router.post("/", isAuthenticated, protectOrderCreate, createOrder);
router.put("/:orderId/cancel", isAuthenticated, cancelPendingOrder);
router.get("/vendor-orders/:vendorId", isVendor, getVendorOrders);
// Customer route
router.get("/my/:orderId", isAuthenticated, getMyOrderById);
// Vendor route
router.put("/update-status/:orderId", isVendor, updateOrderStatus);
router.get("/:orderId", isVendor, getSingleOrder);
router.delete("/:orderId", isVendor, deleteOrder);
router.get("/user-orders/:userId", isAuthenticated, getUserOrders);

// ── Sub-order management (spec §13) ──────────────────────────────────────────
// Vendor: Get all sub-orders across all parent orders (for vendor order dashboard)
router.get("/vendor-suborders/all", isVendor, getSubOrdersForVendor);

module.exports = router;

