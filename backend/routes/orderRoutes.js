const express = require("express");
const router = express.Router();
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

router.post("/", isAuthenticated, createOrder);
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

