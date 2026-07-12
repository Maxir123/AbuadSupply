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
  refundOrder, 
  getVendorRefundedOrders,
  updateSubOrderStatus,
  getSubOrdersForVendor,
} = require("../controllers/orderController");
const { isVendor, isAuthenticated } = require("../middleware/authMiddleware");

router.post("/", isAuthenticated, createOrder);
router.get("/vendor-orders/:vendorId", isVendor, getVendorOrders);
// Customer route
router.get("/my/:orderId", isAuthenticated, getMyOrderById);
// Vendor route (unchanged)
router.get("/:orderId", isVendor, getSingleOrder);
router.put("/update-status/:orderId", isVendor, updateSubOrderStatus);
router.put("/:orderId/sub-orders/:subOrderId/status", isVendor, updateSubOrderStatus);
router.delete("/:orderId", isVendor, deleteOrder);
router.get("/user-orders/:userId", isAuthenticated, getUserOrders);
router.put("/refund/:orderId", isAuthenticated, refundOrder);
router.get("/vendor-refunds/:vendorId", isVendor, getVendorRefundedOrders);

// ── Sub-order management (spec §13) ──────────────────────────────────────────
// Vendor: Get all sub-orders across all parent orders (for vendor order dashboard)
router.get("/vendor-suborders/all", isVendor, getSubOrdersForVendor);
// Vendor: Update sub-order status (accept/reject/ship/deliver)
router.put("/:orderId/sub-orders/:subOrderId/status", isVendor, updateSubOrderStatus);

module.exports = router;

