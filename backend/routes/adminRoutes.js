const express = require("express");
const { isAdmin } = require("../middleware/authMiddleware"); 
const path = require('path');
const multer = require('multer');
const { AUTH_MESSAGES } = require("../utils/errorMessages");
const {
     registerAdmin, 
    loginAdmin, 
    forgotPasswordAdmin,
    resetPasswordAdmin,
    getAdminProfile,
    updateAdminProfile,
    logoutAdmin,
    getAllUsers, 
    getUserById,
    updateUser, 
    deleteUser, 
    getAllVendors,
    getVendorById, 
    updateVendor, 
    deleteVendor, 
    blockVendor,
    unblockVendor,
    getAllProducts,
    createProduct,
    getProductById,
    editProduct,
    deleteProduct,
    archiveOfficialProduct,
    publishOfficialProduct,
    duplicateOfficialProduct,
    getOfficialProductAnalytics,
    getAllOrders,
    getOrderById,
    deleteOrder,
    updateOrderStatus,
    updateOrder,
    refundOrder,
    getUserOrders,
    getAllCategories,
    addCategory,
    getCategoryById,
    editCategory,
    deleteCategory,
    getAllSubCategories,
    createSubCategory,
    getSubCategoryById,
    updateSubCategory,
    deleteSubCategory,
    getAllSubSubCategories,
    createSubSubCategory,
    getSubSubCategoryById,
    updateSubSubCategory,
    deleteSubSubCategory,
    getAllCoupons,
    getCouponById,
    addCoupon,
    updateCoupon,
    deleteCoupon,
    createSale,
    getAllSales,
    getSaleById,
    updateSale,
    deleteSale,
    createBrand,
    getAllBrands,
    getBrandById,
    updateBrand,
    deleteBrand,
    adminRefundOrder,
    updateAdminSecurity,
    getAdminDashboardStats,
    getWeeklyTrends,
    getAdminNotificationCount,
    getAdminNotifications,
    markNotificationAsRead,
    deleteAdminNotification,
    getPendingVendorPayments,
    getAllVendorPayments,
    getVendorPaymentById,
    approveVendorPayment,
    rejectVendorPayment,
    getVendorPaymentStats,
    getVendorsPendingApproval,
    getCurrentAdmin,
    linkAdminClerkId,
 } = require("../controllers/adminController");

// Import conversation & message controllers for admin
const {
  getAdminConversations,
  startAdminVendorConversation,
  getAdminConversationById,
} = require("../controllers/conversationController");
const {
  createNewMessage,
  getAllMessagesWithConversation,
} = require("../controllers/messageController");

// Import admin subscription controller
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

const router = express.Router();

// ─── Clerk-synced admin endpoints ────────────────────────────────────────────
router.get("/me", isAdmin, getCurrentAdmin);
router.post("/link-clerk", linkAdminClerkId);

// ─── Existing admin routes ────────────────────────────────────────────────────
router.get("/profile", isAdmin, getAdminProfile); 
router.put("/profile", isAdmin, updateAdminProfile);

// User Management
router.get("/users", isAdmin, getAllUsers);
router.get("/users/:id", isAdmin, getUserById);
router.put("/users/:id", isAdmin, updateUser);
router.delete("/users/:id", isAdmin, deleteUser);

// Vendor Management
router.get("/vendors", isAdmin, getAllVendors);
router.get("/vendors/pending-approval", isAdmin, getVendorsPendingApproval);
router.get("/vendors/:id", isAdmin, getVendorById);
router.put("/vendors/:id", isAdmin, updateVendor);
router.delete("/vendors/:id", isAdmin, deleteVendor);
router.patch("/vendors/:id/block", isAdmin, blockVendor);  
router.patch("/vendors/:id/unblock", isAdmin, unblockVendor);  

// ========== ADMIN CONVERSATIONS & MESSAGES ==========
// Get all conversations for admin (inbox)
router.get("/conversations", isAdmin, getAdminConversations);
// Start a conversation with a specific vendor
router.post("/conversations/start", isAdmin, startAdminVendorConversation);
// Get a single conversation by ID (with messages)
router.get("/conversations/:id", isAdmin, getAdminConversationById);
// Get all messages in a conversation
router.get("/messages/:conversationId", isAdmin, getAllMessagesWithConversation);
// Send a new message in a conversation
router.post("/messages/:conversationId", isAdmin, createNewMessage);

// Order Management
router.get("/orders", isAdmin, getAllOrders);
router.get("/orders/:id", isAdmin, getOrderById);
router.get("/orders/user/:userId", isAdmin, getUserOrders);  
router.put("/orders/:id/status", isAdmin, updateOrderStatus);
router.put("/orders/:id", isAdmin, updateOrder);
router.patch("/orders/:id/refund", isAdmin, refundOrder);
router.delete("/orders/:id", isAdmin, deleteOrder);

// Configure multer to use memory storage
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 5,
  },
  fileFilter: function (req, file, cb) {
    const filetypes = /jpeg|jpg|png/;
    const isValid = filetypes.test(path.extname(file.originalname).toLowerCase()) && filetypes.test(file.mimetype);
    cb(isValid ? null : new Error("Only images are allowed"), isValid);
  },
});

// Product Management
router.get("/products", isAdmin, getAllProducts);
router.post("/products", isAdmin, upload.array("images", 5), createProduct);
router.get("/products/:id", isAdmin, getProductById);
router.put("/products/:id", isAdmin, editProduct);
router.delete("/products/:id", isAdmin, deleteProduct);

// Phase 2: Official Product Management
router.get("/official-products/analytics", isAdmin, getOfficialProductAnalytics);
router.patch("/official-products/:id/archive", isAdmin, archiveOfficialProduct);
router.patch("/official-products/:id/publish", isAdmin, publishOfficialProduct);
router.post("/official-products/:id/duplicate", isAdmin, duplicateOfficialProduct);

// Phase 2: Dynamic Badge Management
const badgeService = require("../services/badgeService");
router.post("/products/:id/badges", isAdmin, async (req, res) => {
  const { badge } = req.body;
  if (!badge) return res.status(400).json({ message: "badge is required" });
  const product = await badgeService.addBadge(req.params.id, badge);
  if (!product) return res.status(404).json({ message: "Product not found" });
  res.json({ success: true, badges: product.badges });
});
router.delete("/products/:id/badges/:badge", isAdmin, async (req, res) => {
  const product = await badgeService.removeBadge(req.params.id, req.params.badge);
  if (!product) return res.status(404).json({ message: "Product not found" });
  res.json({ success: true, badges: product.badges });
});
router.post("/badges/refresh-all", isAdmin, async (req, res) => {
  const stats = await badgeService.refreshAllBadges();
  res.json({ success: true, ...stats });
});

// Category Management
router.get("/categories", isAdmin, getAllCategories);
router.post("/categories", isAdmin, addCategory);
router.get("/categories/:id", isAdmin, getCategoryById);
router.put("/categories/:id", isAdmin, editCategory);
router.delete("/categories/:id", isAdmin, deleteCategory);

// SubCategory Management
router.get("/subcategories", isAdmin, getAllSubCategories);
router.post("/subcategories", isAdmin, createSubCategory);
router.get("/subcategories/:id", isAdmin, getSubCategoryById);
router.put("/subcategories/:id", isAdmin, updateSubCategory);
router.delete("/subcategories/:id", isAdmin, deleteSubCategory);

// Sub-SubCategory Management
router.get("/subsubcategories", isAdmin, getAllSubSubCategories);
router.post("/subsubcategories", isAdmin, createSubSubCategory);
router.get("/subsubcategories/:id", isAdmin, getSubSubCategoryById);
router.put("/subsubcategories/:id", isAdmin, updateSubSubCategory); 
router.delete("/subsubcategories/:id", isAdmin, deleteSubSubCategory);

// Coupon Management
router.get("/coupons", isAdmin, getAllCoupons);
router.get("/coupons/:id", isAdmin, getCouponById);
router.post("/coupons", isAdmin, addCoupon);
router.put("/coupons/:id", isAdmin, updateCoupon);
router.delete("/coupons/:id", isAdmin, deleteCoupon);

// Sale Management
router.post("/sales", isAdmin, upload.array("images", 5), createSale);
router.get("/sales", isAdmin, getAllSales);
router.get("/sales/:id", isAdmin, getSaleById);
router.put("/sales/:id", isAdmin, updateSale);
router.delete("/sales/:id", isAdmin, deleteSale);

// Brand Routes (admin only)
router.post('/brands', isAdmin, createBrand);
router.get('/brands', isAdmin, getAllBrands);
router.get('/brands/:id', isAdmin, getBrandById);
router.put('/brands/:id', isAdmin, updateBrand);
router.delete('/brands/:id', isAdmin, deleteBrand);

// Refund Management
router.put("/orders/:id/refund", isAdmin, adminRefundOrder);
router.put("/security", isAdmin, updateAdminSecurity);

router.get("/dashboard", isAdmin, getAdminDashboardStats);

router.get("/analytics/weekly-trends", isAdmin, getWeeklyTrends);

//Notifications
router.get("/notifications/count", isAdmin, getAdminNotificationCount);
router.get("/notifications", isAdmin, getAdminNotifications);
router.put("/notifications/:id/read", isAdmin, markNotificationAsRead);
router.delete("/notifications/:id", isAdmin, deleteAdminNotification);

// ---------- VENDOR PAYMENT MANAGEMENT ----------
// Get all pending vendor payments
router.get("/vendor-payments/pending", isAdmin, getPendingVendorPayments);

// Get all vendor payments with filters
router.get("/vendor-payments", isAdmin, getAllVendorPayments);

// Get vendor payment statistics
router.get("/vendor-payments/stats", isAdmin, getVendorPaymentStats);

// Get single vendor payment
router.get("/vendor-payments/:id", isAdmin, getVendorPaymentById);

// Approve vendor payment (also approves vendor account)
router.post("/vendor-payments/:id/approve", isAdmin, approveVendorPayment);

// Reject vendor payment
router.post("/vendor-payments/:id/reject", isAdmin, rejectVendorPayment);

// ========== ADMIN SUBSCRIPTION MANAGEMENT ==========

// Subscription Dashboard & Analytics
router.get("/subscription-stats", isAdmin, getSubscriptionDashboardStats);
router.get("/subscription-analytics", isAdmin, getRevenueAnalytics);
router.get("/subscription-history", isAdmin, getSubscriptionHistory);

// Subscription Plans
router.get("/subscription-plans", isAdmin, getAllPlans);
router.post("/subscription-plans", isAdmin, createPlan);
router.put("/subscription-plans/:id", isAdmin, updatePlan);
router.delete("/subscription-plans/:id", isAdmin, deletePlan);

// Vendor Subscriptions
router.get("/vendor-subscriptions", isAdmin, getAllVendorSubscriptions);
router.get("/vendor-subscriptions/:id", isAdmin, getVendorSubscriptionById);
router.put("/vendor-subscriptions/:id", isAdmin, adminUpdateVendorSubscription);
router.post("/vendor-subscriptions/:id/force-downgrade", isAdmin, forceDowngrade);
router.post("/vendor-subscriptions/:id/suspend", isAdmin, suspendSubscription);

// ── Review Moderation (spec §14.3) ──────────────────────────────────────────
const { adminGetAllReviews, adminModerateReview } = require('../controllers/productController');
router.get("/reviews", isAdmin, adminGetAllReviews);
router.put("/reviews/:productId/:reviewId", isAdmin, adminModerateReview);

// ========== NEW FEATURE ADMIN ROUTES ==========

// Import new controllers
const { adminGetAllReports, adminGetReportById, adminReviewReport } = require('../controllers/reportController');
const { adminGetAllReturns, adminDecideReturn } = require('../controllers/returnController');
const { adminGetAllDisputes, adminDecideDispute, adminEscalateDispute } = require('../controllers/disputeController');
const { adminGetAllCustomerWallets, adminAdjustCustomerWallet } = require('../controllers/customerWalletController');
const { adminGetAllLoyalty, adminAdjustLoyalty } = require('../controllers/loyaltyController');
const { adminGetReferrals } = require('../controllers/referralController');
const {
  createService,
  updateService,
  deleteService,
  toggleServiceStatus,
  getAllServicesAdmin,
} = require('../controllers/adminServiceController');

// Reports (Trust & Safety)
router.get('/reports', isAdmin, adminGetAllReports);
router.get('/reports/:id', isAdmin, adminGetReportById);
router.put('/reports/:id', isAdmin, adminReviewReport);

// Returns
router.get('/returns', isAdmin, adminGetAllReturns);
router.put('/returns/:id', isAdmin, adminDecideReturn);

// Disputes
router.get('/disputes', isAdmin, adminGetAllDisputes);
router.put('/disputes/:id/decide', isAdmin, adminDecideDispute);
router.put('/disputes/:id/escalate', isAdmin, adminEscalateDispute);

// Customer Wallets
router.get('/customer-wallets', isAdmin, adminGetAllCustomerWallets);
router.put('/customer-wallets/:id/adjust', isAdmin, adminAdjustCustomerWallet);

// Loyalty
router.get('/loyalty', isAdmin, adminGetAllLoyalty);
router.put('/loyalty/:id/adjust', isAdmin, adminAdjustLoyalty);

// Referrals
router.get('/referrals', isAdmin, adminGetReferrals);

// Campus Services
router.get('/services', isAdmin, getAllServicesAdmin);
router.post('/services', isAdmin, upload.array('images', 5), createService);
router.put('/services/:id', isAdmin, upload.array('images', 5), updateService);
router.delete('/services/:id', isAdmin, deleteService);
router.patch('/services/:id/toggle', isAdmin, toggleServiceStatus);

module.exports = router;

