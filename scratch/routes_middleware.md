

# FILE: routes\adminFinanceRoutes.js

`javascript
const express = require('express');
const router = express.Router();
const { 
  getFinanceSummary, 
  getWithdrawalRequests, 
  getLedger, 
  approveWithdrawal, 
  rejectWithdrawal, 
  bulkApproveWithdrawals, 
  forceReverseTransaction 
} = require('../controllers/adminFinanceController');

const { isAdmin, requireSuperAdmin } = require('../middleware/authMiddleware');

router.use(isAdmin);

router.get('/summary', getFinanceSummary);
router.get('/withdrawal-requests', getWithdrawalRequests);
router.get('/transactions', getLedger);

router.post('/withdrawals/:id/approve', approveWithdrawal);
router.post('/withdrawals/:id/reject', rejectWithdrawal);
router.post('/withdrawals/bulk-approve', bulkApproveWithdrawals);

router.post('/transactions/:id/force-reverse', requireSuperAdmin, forceReverseTransaction);

module.exports = router;

`


# FILE: routes\adminRoutes.js

`javascript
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
    updateAdminSecurity,
    getAdminDashboardStats,
    getWeeklyTrends,
    getAnalyticsOverview,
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

const {
  getAdminConversations,
  startAdminVendorConversation,
  getAdminConversationById,
  adminSendMessage,
  adminGetMessages,
} = require("../controllers/conversationController");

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
// Get all messages in a conversation (marks as read)
router.get("/messages/:conversationId", isAdmin, adminGetMessages);
// Send a new message in a conversation (HTTP fallback when socket unavailable)
router.post("/messages/:conversationId", isAdmin, adminSendMessage);

// Order Management
router.get("/orders", isAdmin, getAllOrders);
router.get("/orders/:id", isAdmin, getOrderById);
router.get("/orders/user/:userId", isAdmin, getUserOrders);  
router.put("/orders/:id/status", isAdmin, updateOrderStatus);
router.put("/orders/:id", isAdmin, updateOrder);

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

router.put("/security", isAdmin, updateAdminSecurity);

router.get("/dashboard", isAdmin, getAdminDashboardStats);

router.get("/analytics/weekly-trends", isAdmin, getWeeklyTrends);
router.get("/analytics/overview", isAdmin, getAnalyticsOverview);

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


`


# FILE: routes\adminSubscriptionRoutes.js

`javascript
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

`


# FILE: routes\boostRoutes.js

`javascript
const express = require('express');
const router = express.Router();
const { 
  initiateBoostPayment, 
  purchaseBoostWithCredit, 
  cancelBoost, 
  getAdminBoosts, 
  getActiveBoosts 
} = require('../controllers/boostController');
const { isVendor, isAdmin } = require('../middleware/authMiddleware');

// Public route for homepage
router.get('/active', getActiveBoosts);

// Vendor routes
router.post('/initiate', isVendor, initiateBoostPayment);
router.post('/credit', isVendor, purchaseBoostWithCredit);

// Admin routes
router.get('/', isAdmin, getAdminBoosts);
router.post('/:id/cancel', isAdmin, cancelBoost);

module.exports = router;

`


# FILE: routes\brandRoutes.js

`javascript
const express = require('express');
const {
  getAllBrands,
  createBrand,
  getBrandById,
  updateBrand,
  deleteBrand,
} = require('../controllers/brandController');

const router = express.Router();

router.route('/')
  .get(getAllBrands)
  .post(createBrand);

router.route('/:id')
  .get(getBrandById)
  .put(updateBrand)
  .delete(deleteBrand);

module.exports = router;

`


# FILE: routes\categoryRoutes.js

`javascript
const express = require('express');
const router = express.Router();
const {
    createCategory, 
    getCategories, 
    getCategoryById, 
    updateCategory, 
    deleteCategory
} = require('../controllers/mainCategoryController')


router.post('/create-category', createCategory);
router.get('/', getCategories);
router.get('/:id', getCategoryById);
router.put('/:id', updateCategory);
router.delete('/:id', deleteCategory);

module.exports = router;

`


# FILE: routes\clerkWebhookRoutes.js

`javascript
const express = require("express");
const { clerkWebhookHandler } = require("../controllers/clerkWebhookController");

const router = express.Router();

// Clerk webhook expects raw body, which will be handled in server.js
router.post("/", clerkWebhookHandler);

module.exports = router;

`


# FILE: routes\contactRoutes.js

`javascript
const express = require('express');
const router = express.Router();
const nodemailer = require('nodemailer');

router.post('/contact', async (req, res) => {
  const { subject, message } = req.body;

  try {
    const transporter = nodemailer.createTransport({
        service: process.env.SMTP_SERVICE,
        port: Number(process.env.SMTP_PORT) || 465,
        secure: true, // true for 465, false for 587
        auth: {
          user: process.env.SMTP_EMAIL,
          pass: process.env.SMTP_PASSWORD,
        },
      });      

      await transporter.sendMail({
        from: `"Multimart Support" <${process.env.SMTP_EMAIL}>`,
        to: process.env.ADMIN_EMAIL,
        replyTo: req.body.email, // ← this lets admin reply to customer directly
        subject: `Customer Support Request: ${subject}`,
        text: message,
      });
      

    res.status(200).json({ message: 'Email sent successfully.' });
  } catch (error) {
    console.error('Email error:', error);
    res.status(500).json({ message: 'Email sending failed.' });
  }
});

module.exports = router;

`


# FILE: routes\conversationRoutes.js

`javascript
const express = require('express');
const router = express.Router();
const {
  createNewConversation,
  getAllStoreAllConversations,
  getAllUserConversations,
  updateLastMessage,
} = require('../controllers/conversationController');

router.post('/create-new-conversation', createNewConversation);
router.get('/get-all-store-conversations/:id', getAllStoreAllConversations);
router.get('/get-all-user-conversations/:id', getAllUserConversations);
router.put('/update-last-message/:id', updateLastMessage);

module.exports = router;
`


# FILE: routes\couponCodeRoutes.js

`javascript
const express = require('express')
const router = express.Router()
const {
  createCouponCode,
  getAllCouponCodes,
  deleteCouponCode,
  getCouponCodeValue,
  updateCouponCode
} = require('../controllers/couponCodeController')
const { isVendor } = require('../middleware/authMiddleware')

router.post("/create", isVendor, createCouponCode);
router.get("/vendor/:vendorId", isVendor, getAllCouponCodes);
router.get("/:name/value", getCouponCodeValue);
router.delete("/:id", isVendor, deleteCouponCode);
router.put("/:id", isVendor, updateCouponCode);

module.exports = router;

`


# FILE: routes\customerWalletRoutes.js

`javascript
const express = require('express');
const router = express.Router();
const { isAuthenticated } = require('../middleware/authMiddleware');
const {
  getCustomerWallet,
  getWalletTransactions,
  deductFromWallet,
} = require('../controllers/customerWalletController');

router.get('/', isAuthenticated, getCustomerWallet);
router.get('/transactions', isAuthenticated, getWalletTransactions);
router.post('/pay', isAuthenticated, deductFromWallet);

module.exports = router;

`


# FILE: routes\debugRoutes.js

`javascript
const express = require('express');
const router = express.Router();
const VendorApplication = require('../models/vendorApplicationModel');
const Vendor = require('../models/vendorModel');

router.get('/', async (req, res) => {
  try {
    const apps = await VendorApplication.find().populate('user', 'name email');
    const vendors = await Vendor.find();
    
    // Simulate what adminGetApplications does exactly:
    const adminApps = await VendorApplication.find({})
      .populate("user", "name email avatar")
      .sort({ createdAt: -1 })
      .select("-studentIdCard.publicId");
      
    res.json({ appsCount: apps.length, vendorsCount: vendors.length, adminApps });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
module.exports = router;

`


# FILE: routes\deliveryPersonRoutes.js

`javascript
const express = require('express');
const router = express.Router();
const {
  getDeliveryPersonnel,
  createDeliveryPerson,
  updateDeliveryPerson,
  deleteDeliveryPerson,
} = require('../controllers/deliveryPersonController');
const { isAuthenticated: protect, isAdmin: admin } = require('../middleware/authMiddleware');

router.route('/')
  .get(protect, admin, getDeliveryPersonnel)
  .post(protect, admin, createDeliveryPerson);

router.route('/:id')
  .put(protect, admin, updateDeliveryPerson)
  .delete(protect, admin, deleteDeliveryPerson);

module.exports = router;

`


# FILE: routes\disputeRoutes.js

`javascript
const express = require('express');
const router = express.Router();
const { isAuthenticated, isVendor } = require('../middleware/authMiddleware');
const {
  createDispute,
  getCustomerDisputes,
  getVendorDisputes,
  getDisputeById,
  addDisputeMessage,
  vendorRespondToDispute,
} = require('../controllers/disputeController');

router.post('/', isAuthenticated, createDispute);
router.get('/my', isAuthenticated, getCustomerDisputes);
router.get('/vendor', isVendor, getVendorDisputes);
router.get('/:id', isAuthenticated, getDisputeById);
router.post('/:id/message', isAuthenticated, addDisputeMessage);
router.put('/:id/vendor-respond', isVendor, vendorRespondToDispute);

module.exports = router;

`


# FILE: routes\jobRoutes.js

`javascript
const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const multer = require('multer');
const {
  createJob,
  updateJob,
  deleteJob,
  getJobs,
  getJobById,
  applyForJob,
  getJobApplications,
  updateApplicationStatus,
} = require('../controllers/jobController');
const { isAuthenticated, isAdmin } = require('../middleware/authMiddleware');

// In-memory storage for resume uploads (passed to Cloudinary in the controller)
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } }); // 10 MB max

// Rate limiter: max 5 applications per IP per hour
const applyLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  message: { success: false, message: 'Too many applications from this IP, please try again after an hour' },
});

// ── Public routes ─────────────────────────────────────────────────────────────
router.get('/', getJobs);
router.get('/:id', getJobById);

// ── Admin-only routes (must come before /:id to avoid collision) ──────────────
router.get('/admin/applications', isAdmin, getJobApplications);
router.put('/admin/applications/:id', isAdmin, updateApplicationStatus);
router.post('/', isAdmin, createJob);
router.put('/:id', isAdmin, updateJob);
router.delete('/:id', isAdmin, deleteJob);

// ── Authenticated user routes ─────────────────────────────────────────────────
// Supports both file upload (multipart) and JSON body with resumeUrl
router.post('/:id/apply', applyLimiter, isAuthenticated, upload.single('resume'), applyForJob);

module.exports = router;

`


# FILE: routes\loyaltyRoutes.js

`javascript
const express = require('express');
const router = express.Router();
const { isAuthenticated } = require('../middleware/authMiddleware');
const {
  getLoyaltyAccount,
  getLoyaltyTransactions,
  redeemPoints,
} = require('../controllers/loyaltyController');

router.get('/', isAuthenticated, getLoyaltyAccount);
router.get('/transactions', isAuthenticated, getLoyaltyTransactions);
router.post('/redeem', isAuthenticated, redeemPoints);

module.exports = router;

`


# FILE: routes\mainCategoryRoutes.js

`javascript
const express = require('express');
const router = express.Router();
const {
    createCategory, 
    getCategories, 
    getCategoryById, 
    updateCategory, 
    deleteCategory
} = require('../controllers/mainCategoryController')

router.post('/create-category', createCategory);
router.get('/', getCategories);
router.get('/:id', getCategoryById);
router.put('/:id', updateCategory);
router.delete('/:id', deleteCategory);

module.exports = router;

`


# FILE: routes\messageRoutes.js

`javascript
const express = require('express')
const router = express.Router()
const { createNewMessage, getAllMessagesWithConversation } = require('../controllers/messageController')

router.post('/create-new-message', createNewMessage )
router.get('/get-all-messages/:id', getAllMessagesWithConversation)

module.exports = router

`


# FILE: routes\newsletterRoutes.js

`javascript
const express = require('express');
const router = express.Router();
const { subscribe, getSubscribers, unsubscribe } = require('../controllers/newsletterController');
const { isAuthenticated } = require('../middleware/authMiddleware');
const { isAdmin } = require('../middleware/authMiddleware');

// Public
router.post('/subscribe', subscribe);
router.post('/unsubscribe', unsubscribe);

// Admin only
router.get('/subscribers', isAuthenticated, isAdmin, getSubscribers);

module.exports = router;

`


# FILE: routes\orderRoutes.js

`javascript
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
// Vendor route (unchanged)
router.get("/:orderId", isVendor, getSingleOrder);
router.delete("/:orderId", isVendor, deleteOrder);
router.get("/user-orders/:userId", isAuthenticated, getUserOrders);

// ── Sub-order management (spec §13) ──────────────────────────────────────────
// Vendor: Get all sub-orders across all parent orders (for vendor order dashboard)
router.get("/vendor-suborders/all", isVendor, getSubOrdersForVendor);

module.exports = router;


`


# FILE: routes\paystackRoutes.js

`javascript
const express = require('express');
const router = express.Router();

const {
  initializePayment,
  handleWebhook,
  verifyVendorPayment,
  handlePaymentCallback,
  verifyOrderPayment
} = require('../controllers/paystackController');

// Initialize payment
router.post('/initialize', initializePayment);

// Verify vendor payment (API call from frontend)
router.get('/verify-vendor-payment', verifyVendorPayment);

// Payment callback (Redirect from Paystack after payment)
router.get('/callback', handlePaymentCallback);

// Verify order payment (API call from frontend after Paystack inline payment)
router.post('/verify-order-payment', verifyOrderPayment);

// Verify product boost payment (API call from frontend after redirect)
router.get('/verify-boost-payment', require('../controllers/paystackController').verifyBoostPayment);

// Paystack webhook
router.post('/webhook', handleWebhook);

module.exports = router;
`


# FILE: routes\productRoutes.js

`javascript
const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');

const Product = require('../models/productModel');
const {
  createProduct,
  getVendorAllProducts,
  deleteProduct,
  getAllProducts,
  createProductReview,
  getProductById,
  getProductsBySubSubCategory,
  updateProduct,
  getVendorSingleProduct,
  getRankedProducts,
  getOfficialProducts, // Phase 2
  getDiscoverProducts,
  getTrending,
  getBestSellers,
  getTopRated,
  getNewArrivals,
  getRecommendations,
  getSimilarProducts,
  searchProducts,
  getFrequentlyBoughtTogether,
  adminGetAllReviews,
  adminModerateReview,
} = require('../controllers/productController');


const { isVendor, isAuthenticated } = require('../middleware/authMiddleware');
const { requireFeature } = require('../middleware/subscriptionMiddleware');

// Multer memory storage
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024,
    fieldSize: 25 * 1024 * 1024,
    files: 5,
  },
  fileFilter: function (req, file, cb) {
    const filetypes = /jpeg|jpg|png/;
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = filetypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    }
    cb(new Error('Only images are allowed (jpeg, jpg, png)'));
  },
});

// ── Search ─────────────────────────────────────────────────────────────────
router.get('/search', searchProducts);

// ── Ranked product listing (powers the /products page) ────────────────────
// GET /api/products/ranked
// Query params:
//   page, limit, category (id or slug, comma-separated), search,
//   minPrice, maxPrice, rating (1-5), sort, excludeSponsored, brand
//
// MUST stay above /:id so Express doesn't treat "ranked" as a product ID.
router.get('/ranked', getRankedProducts);

// Phase 2: Official store products — GET /api/products/official
// ?storeType=abuad_supply&category=electronics&page=1&limit=20
// Powered by RankingEngine — no manual priority sorting.
// MUST stay above /:id catch-all.
router.get('/official', getOfficialProducts);

// ── Phase 4: Ranking Engine Endpoints ─────────────────────────────────────
router.get('/discover', getDiscoverProducts);
router.get('/trending', getTrending);
router.get('/best-sellers', getBestSellers);
router.get('/top-rated', getTopRated);
router.get('/new-arrivals', getNewArrivals);
router.get('/recommendations', getRecommendations);
router.get('/:id/similar', getSimilarProducts);
router.get('/frequently-bought/:id', getFrequentlyBoughtTogether);


// ── Reviews ───────────────────────────────────────────────────────────────
router.post('/reviews', isAuthenticated, upload.array('images', 5), createProductReview);

// ── Vendor-specific ───────────────────────────────────────────────────────
router.get('/vendor/product/:id', isVendor, getVendorSingleProduct);
router.get('/:vendorId/products', getVendorAllProducts);

// ── Create / update / delete ──────────────────────────────────────────────
router.post(
  '/create-product',
  isVendor,
  upload.array('images', 5),
  requireFeature('featuredSlotGuaranteed', { ifBodyField: 'isFeatured' }),
  requireFeature('sponsoredEligibility', { ifBodyField: 'isSponsored' }),
  createProduct
);
router.put(
  '/update-product/:id',
  isVendor,
  requireFeature('featuredSlotGuaranteed', { ifBodyField: 'isFeatured' }),
  requireFeature('sponsoredEligibility', { ifBodyField: 'isSponsored' }),
  updateProduct
);
router.delete('/:id', isVendor, deleteProduct);

// ── Generic (must stay last) ──────────────────────────────────────────────
router.get('/', async (req, res, next) => {
  if (req.query.subSubCategory) {
    return getProductsBySubSubCategory(req, res, next);
  }
  return getAllProducts(req, res, next);
});

router.get('/:id', getProductById);

module.exports = router;
`


# FILE: routes\referralRoutes.js

`javascript
const express = require('express');
const router = express.Router();
const { isAuthenticated, isAdmin } = require('../middleware/authMiddleware');
const {
  generateReferralCode,
  getReferralStats,
  validateReferralCode,
  applyReferral,
  adminGetReferrals,
} = require('../controllers/referralController');

// User routes
router.post('/generate', isAuthenticated, generateReferralCode);
router.get('/my', isAuthenticated, getReferralStats);
router.get('/validate/:code', validateReferralCode);
router.post('/apply', isAuthenticated, applyReferral);

// Admin routes
router.get('/admin/all', isAdmin, adminGetReferrals);

module.exports = router;

`


# FILE: routes\reportRoutes.js

`javascript
const express = require('express');
const router = express.Router();
const { isAuthenticated, isAdmin } = require('../middleware/authMiddleware');
const { submitReport, getUserReports, adminGetAllReports, adminGetReportById, adminReviewReport } = require('../controllers/reportController');

router.post('/', isAuthenticated, submitReport);
router.get('/my', isAuthenticated, getUserReports);

module.exports = router;

`


# FILE: routes\saleRoutes.js

`javascript
const express = require('express');
const router = express.Router();
const multer = require('multer');
const { createSale, getAllVendorSales, getAllSales, getSingleSale, deleteSale, updateSale, getSingleSaleByVendor } = require('../controllers/saleController');
const { isVendor } = require('../middleware/authMiddleware');

// Multer configuration
const storage = multer.memoryStorage();

const upload = multer({ storage: storage, limits: { fieldSize: 25 * 1024 * 1024 } });


router.post('/create-sale', isVendor, upload.array("images"), createSale);
router.get('/vendor/:id', isVendor, getAllVendorSales); 
router.get('/', getAllSales);
router.get('/:id', getSingleSale); 
router.delete('/sale/:id', isVendor, deleteSale); 
router.put('/sale/:id', isVendor, updateSale);
router.get('/vendor-sale/:id', isVendor, getSingleSaleByVendor); 


module.exports = router;

`


# FILE: routes\serviceRoutes.js

`javascript
const express = require('express');
const router = express.Router();
const {
  getActiveServices,
  getServiceById,
} = require('../controllers/publicServiceController');

router.get('/', getActiveServices);
router.get('/:id', getServiceById);

module.exports = router;

`


# FILE: routes\siteSettingRoutes.js

`javascript
const express = require("express");
const router = express.Router();
const { getPublicSiteSettings, getSiteSettings, updateSiteSettings } = require("../controllers/siteSettingController");
const { isAdmin } = require("../middleware/authMiddleware");

// Multer configuration for file upload
const multer = require("multer");
const storage = multer.memoryStorage();
const upload = multer({ storage });

// Public read-only
router.get("/public", getPublicSiteSettings);

// Admin endpoints
router.get("/", isAdmin, getSiteSettings);
router.put("/", isAdmin, upload.single("logo"), updateSiteSettings);

module.exports = router;

`


# FILE: routes\subCategoryRoutes.js

`javascript
const express = require('express');
const router = express.Router();
const {
    createSubCategory, 
    getSubCategories, 
    getSubCategoryBySlug, 
    updateSubCategory, 
    deleteSubCategory
} = require('../controllers/subCategoryController');

// Define routes
router.get('/', getSubCategories); 
router.get('/:slug', getSubCategoryBySlug);
router.put('/:slug', updateSubCategory); 
router.delete('/:slug', deleteSubCategory); 
router.post('/create-subcategory', createSubCategory);

module.exports = router;

`


# FILE: routes\subscriptionRoutes.js

`javascript
const express = require("express");
const router = express.Router();
const { isVendor } = require("../middleware/authMiddleware");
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
router.post("/init-plans", initPlans);

module.exports = router;

`


# FILE: routes\subSubCategoryRoutes.js

`javascript
const express = require('express');
const router = express.Router();
const { createSubSubcategory, getAllSubSubcategories, getSubSubcategoryById, deleteSubSubCategory, updateSubSubCategory } = require('../controllers/subSubCategoryCtrl');

router.post('/create-sub-subcategory', createSubSubcategory);
router.get('/', getAllSubSubcategories);
router.get('/:id', getSubSubcategoryById);
router.put('/:id', updateSubSubCategory);
router.delete('/:id', deleteSubSubCategory);

module.exports = router;

`


# FILE: routes\superAdminRoutes.js

`javascript
const express = require("express");
const { isAdmin, requireSuperAdmin } = require("../middleware/authMiddleware");
const {
  listAdmins,
  createAdmin,
  updateAdmin,
  deactivateAdmin,
  getPlatformBankInfo,
  upsertPlatformBankInfo,
} = require("../controllers/superAdminController");

const router = express.Router();

// All routes in this file require: (1) a valid admin session via isAdmin,
// and (2) the role === "superadmin" check via requireSuperAdmin.
// isAdmin must come first so req.admin is populated before requireSuperAdmin reads it.
const guard = [isAdmin, requireSuperAdmin];

// ─── Admin Management ─────────────────────────────────────────────────────────
router.get("/admins", guard, listAdmins);
router.post("/admins", guard, createAdmin);
router.put("/admins/:id", guard, updateAdmin);
router.patch("/admins/:id/deactivate", guard, deactivateAdmin);

// ─── Platform Banking ─────────────────────────────────────────────────────────
router.get("/bank-info", guard, getPlatformBankInfo);
router.put("/bank-info", guard, upsertPlatformBankInfo);

module.exports = router;

`


# FILE: routes\uploadRoutes.js

`javascript
import path from 'path';
import multer from 'multer';

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
      cb(null, 'uploads/')
    },
    filename: function (req, file, cb) {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
      const filename = file.originalname.split(".")[0];
      cb(null, filename + '-' + uniqueSuffix + ".png");
    }
  })

  function fileFilter(req, file, cb) {
    const filetypes = /jpe?g|png|webp/;
    const mimetypes = /image\/jpe?g|image\/png|image\/webp/;
  
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = mimetypes.test(file.mimetype);
  
    if (extname && mimetype) {
      cb(null, true);
    } else {
      cb(new Error('Images only!'), false);
    }
  }
  
  const upload = multer({ storage, fileFilter });
  // const uploadSingleImage = upload.single('image');

  // export default router;
`


# FILE: routes\userNotificationRoutes.js

`javascript
const express = require('express');
const router = express.Router();
const { isAuthenticated } = require('../middleware/authMiddleware');
const {
  getUserNotifications,
  getNotificationCount,
  markNotificationRead,
  markAllRead,
  deleteNotification,
} = require('../controllers/userNotificationController');

router.get('/', isAuthenticated, getUserNotifications);
router.get('/count', isAuthenticated, getNotificationCount);
router.put('/read-all', isAuthenticated, markAllRead);
router.put('/:id/read', isAuthenticated, markNotificationRead);
router.delete('/:id', isAuthenticated, deleteNotification);

module.exports = router;

`


# FILE: routes\userRoutes.js

`javascript
const express = require('express');
const router = express.Router();
const {
  updateUserProfile,
  updateUserAvatar,
  addUserAddress,
  deleteUserAddress,
  getUser,
  addPaymentMethod,
  deletePaymentMethod,
  toggleWishlist,
  syncUser,
  getCurrentUser,
  followVendor,
  unfollowVendor,
} = require('../controllers/userController');
const { isAuthenticated } = require('../middleware/authMiddleware');

const multer = require('multer');

const storage = multer.memoryStorage();

const upload = multer({ storage: storage, limits: { fieldSize: 25 * 1024 * 1024 } });

// ─── Clerk-synced endpoints ───────────────────────────────────────────────────
router.get('/me', isAuthenticated, getCurrentUser);
router.post('/sync', isAuthenticated, syncUser);

// ─── Existing routes ──────────────────────────────────────────────────────────
router.get('/get-user-info/:id', getUser);
router.post('/add-address', isAuthenticated, addUserAddress);
router.delete('/delete-user-address/:id', isAuthenticated, deleteUserAddress);
router.put('/update-user-info', isAuthenticated, updateUserProfile);
router.put('/update-avatar/:id', isAuthenticated, upload.single("avatar"), updateUserAvatar);
router.post("/add-payment-method", isAuthenticated, addPaymentMethod);
router.delete("/delete-payment-method", isAuthenticated, deletePaymentMethod);
router.post('/wishlist', isAuthenticated, toggleWishlist);

router.put('/follow/:vendorId', isAuthenticated, followVendor);
router.put('/unfollow/:vendorId', isAuthenticated, unfollowVendor);

module.exports = router;

`


# FILE: routes\vendorAnalyticsRoutes.js

`javascript
const express = require("express");
const router = express.Router();
const { getVendorDashboardAnalytics, getVendorSalesAnalytics } = require("../controllers/vendorAnalyticsController");
const { isVendor } = require("../middleware/authMiddleware");
const { requireFeature } = require("../middleware/subscriptionMiddleware");

router.get("/dashboard/analytics", isVendor, getVendorDashboardAnalytics);
router.get("/sales-analytics", isVendor, requireFeature('advancedAnalytics'), getVendorSalesAnalytics);

module.exports = router;
`


# FILE: routes\vendorConversationRoutes.js

`javascript
const express = require("express");
const router = express.Router();
const { isVendor } = require("../middleware/authMiddleware");

const conversationCtrl = require("../controllers/conversationController");
const messageCtrl = require("../controllers/messageController");

const {
  getVendorConversations,   // ✅ correct exported name
  updateLastMessage,
  getConversationById,
  createNewConversation,
  ensureVendorAdminConversation,
  vendorSendMessage,
} = conversationCtrl;

const {
  createNewMessage,
  getAllMessagesWithConversation,
} = messageCtrl;

// Routes
router.get("/conversations", isVendor, getVendorConversations);
// Idempotent get-or-create the single vendor↔admin thread (never creates duplicates)
router.post("/conversations/ensure-admin", isVendor, ensureVendorAdminConversation);
// Generic create (for future user-vendor threads)
router.post("/conversations", isVendor, createNewConversation);
router.get("/conversations/:id", isVendor, getConversationById);
// Send message endpoint via HTTP fallback
router.post("/messages/:conversationId", isVendor, vendorSendMessage);
router.put("/conversations/:id/last-message", isVendor, updateLastMessage);
router.get("/messages/:conversationId", isVendor, getAllMessagesWithConversation);

module.exports = router;
`


# FILE: routes\vendorRoutes.js

`javascript
const express = require("express");
const multer = require("multer");
const path = require("path");

const {
  getVendorInfo,
  getVendorProfile,
  updateVendorProfile,
  updateVendorAvatar,
  updateVendorBanner,
  getAllVendors,
  getVendorStatistics,
  createOrUpdateBankInfo,
  getVendorNotifications,
  getVendorNotificationCount,
  markVendorNotificationAsRead,
  deleteVendorNotification,
} = require("../controllers/vendorController");

const {
  submitApplication,
  getApplicationStatus,
  adminApproveApplication,
  adminRejectApplication,
  adminNeedsMoreInfo,
  adminViewStudentId,
  adminGetApplications,
  adminGetApplicationById,
  initiatePayment,
  verifyPayment, adminDeleteApplication
} = require("../controllers/vendorApplicationController");

const { approveVendor, rejectVendor } = require("../controllers/adminController");
const { isVendor, isAdmin, isAuthenticated } = require("../middleware/authMiddleware");

const router = express.Router();

// ================= MULTER CONFIGURATION =================
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const allowed = ["image/jpeg", "image/png", "image/jpg", "image/webp", "application/pdf"];
  if (allowed.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Only JPG, PNG, WEBP, or PDF files are allowed"));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
});

// ================= NOTIFICATIONS =================
router.get("/notifications", isVendor, getVendorNotifications);
router.get("/notifications/count", isVendor, getVendorNotificationCount);
router.put("/notifications/:id/read", isVendor, markVendorNotificationAsRead);
router.delete("/notifications/:id", isVendor, deleteVendorNotification);


// ================= PROFILE MANAGEMENT =================
router.get("/profile", isVendor, getVendorProfile);
router.put("/update-vendor-info", isVendor, updateVendorProfile);
router.put("/update-avatar/:id", isVendor, upload.single("avatar"), updateVendorAvatar);
router.put("/update-banner/:id", isVendor, upload.single("banner"), updateVendorBanner);

// ================= AI VERIFICATION & APPLICATION =================
router.post("/apply", isAuthenticated, upload.fields([{ name: "studentIdCard", maxCount: 1 }, { name: "selfieHoldingId", maxCount: 1 }, { name: "governmentId", maxCount: 1 }, { name: "utilityBill", maxCount: 1 }, { name: "cacCertificate", maxCount: 1 }]), submitApplication);
router.get("/apply/status/:id", getApplicationStatus);
router.post("/apply/pay/:id", initiatePayment);
router.get("/verify-payment", verifyPayment, adminDeleteApplication);

// ================= ADMIN: VENDOR APPLICATIONS =================
router.get("/admin/applications", isAdmin, adminGetApplications);
router.get("/admin/applications/:id", isAdmin, adminGetApplicationById);
router.put("/admin/applications/:id/approve", isAdmin, adminApproveApplication);
router.put("/admin/applications/:id/reject", isAdmin, adminRejectApplication);
router.delete("/admin/applications/:id", isAdmin, adminDeleteApplication);
router.put("/admin/applications/:id/more-info", isAdmin, adminNeedsMoreInfo);

// ================= ADMIN ACTIONS =================
router.put("/:id/approve", isAdmin, approveVendor);
router.put("/:id/reject", isAdmin, rejectVendor);

// ================= PUBLIC VENDOR INFO =================
router.get("/", getAllVendors);
router.get("/:id/statistics", getVendorStatistics);
router.get("/:id", getVendorInfo);

// ================= BANK INFORMATION =================
router
  .route("/:vendorId/bank-info")
  .post(isVendor, createOrUpdateBankInfo)
  .put(isVendor, createOrUpdateBankInfo);

module.exports = router;

`


# FILE: routes\walletRoutes.js

`javascript
const express = require("express");
const router = express.Router();
const { isVendor, isAdmin } = require("../middleware/authMiddleware");
const {
  getVendorWallet,
  getWalletTransactions,
  requestWithdrawal,
  getWithdrawals,
  adminGetAllWithdrawals,
  adminApproveWithdrawal,
  adminRejectWithdrawal,
} = require("../controllers/walletController");

// Vendor wallet
router.get("/", isVendor, getVendorWallet);
router.get("/transactions", isVendor, getWalletTransactions);
router.post("/withdraw", isVendor, requestWithdrawal);
router.get("/withdrawals", isVendor, getWithdrawals);

// Admin withdrawal management
router.get("/admin/withdrawals", isAdmin, adminGetAllWithdrawals);
router.post("/admin/withdrawals/:id/approve", isAdmin, adminApproveWithdrawal);
router.post("/admin/withdrawals/:id/reject", isAdmin, adminRejectWithdrawal);

module.exports = router;

`


# FILE: middleware\authMiddleware.js

`javascript
const ErrorHandler = require('../utils/errorHandler');
const expressAsyncHandler = require("express-async-handler");
const { ClerkExpressWithAuth } = require('@clerk/clerk-sdk-node');
const User = require('../models/userModel');
const Vendor = require('../models/vendorModel');
const Admin = require('../models/adminModel');

const isAuthenticated = [
  ClerkExpressWithAuth(),
  expressAsyncHandler(async (req, res, next) => {
    if (!req.auth || !req.auth.userId) {
      return res.status(401).json({
        message: "Please sign in to continue.",
        code: "AUTH_REQUIRED",
      });
    }

    try {
      let user = await User.findOne({ clerkUserId: req.auth.userId });

      if (!user) {
        // Auto-create a minimal user record for new Clerk signups
        // The frontend /api/users/sync endpoint will fill in the full profile
        // This prevents 401s on first login before sync completes
        const { clerkClient } = require('@clerk/clerk-sdk-node');
        let clerkUser;
        try {
          clerkUser = await clerkClient.users.getUser(req.auth.userId);
        } catch (e) {
          // If we can't fetch Clerk user details, return 401 and let frontend call /sync first
          return res.status(401).json({
            message: "User not yet synced. Please refresh and try again.",
            code: "USER_NOT_SYNCED",
          });
        }

        const email = clerkUser.emailAddresses?.[0]?.emailAddress;
        if (!email) {
          return res.status(401).json({ message: "No email found in Clerk user.", code: "AUTH_REQUIRED" });
        }

        // Check for existing user by email (migration case)
        user = await User.findOne({ email });

        if (user) {
          // Bind clerkUserId to existing account
          user.clerkUserId = req.auth.userId;
          await user.save();
        } else {
          // Create brand-new user
          const firstName = clerkUser.firstName || "";
          const lastName = clerkUser.lastName || "";
          const name = [firstName, lastName].filter(Boolean).join(" ") || email.split("@")[0];
          const avatar = clerkUser.imageUrl || "";

          user = await User.create({
            clerkUserId: req.auth.userId,
            name,
            email,
            avatar: {
              public_id: `clerk_${req.auth.userId}`,
              url: avatar || "https://res.cloudinary.com/demo/image/upload/v1/avatars/default.png",
            },
            role: "user",
          });
        }
      }

      // Ensure every user always has a referral code (lazy-generate on first request)
      if (!user.referralCode) {
        const crypto = require('crypto');
        let code, exists;
        do {
          code = crypto.randomBytes(4).toString('hex').toUpperCase();
          exists = await User.findOne({ referralCode: code });
        } while (exists);
        user.referralCode = code;
        await User.findByIdAndUpdate(user._id, { referralCode: code });
      }

      req.user = user;
      next();
    } catch (error) {
      console.error("isAuthenticated error:", error.message);
      return next(new ErrorHandler("Authentication failed.", 401));
    }
  })
];

// Vendor Authentication
const isVendor = [
  ClerkExpressWithAuth(),
  expressAsyncHandler(async (req, res, next) => {
    if (!req.auth || !req.auth.userId) {
      return res.status(401).json({ error: "Vendor not authenticated. Please log in." });
    }

    try {
      const vendor = await Vendor.findOne({ clerkUserId: req.auth.userId }).select("-password");
      if (!vendor) {
        return res.status(401).json({ error: "Vendor not found or session expired." });
      }
      req.vendor = vendor;
      next();
    } catch (error) {
      console.error("Auth error:", error.message);
      return res.status(401).json({ error: "Invalid or expired session. Please log in again." });
    }
  })
];

// Admin Authentication
const isAdmin = [
  ClerkExpressWithAuth(),
  expressAsyncHandler(async (req, res, next) => {
    const log = (msg) => console.log(new Date().toISOString() + ' ' + msg);

    log(`isAdmin check started. req.auth.userId: ${req.auth?.userId}`);

    if (!req.auth || !req.auth.userId) {
      log('No req.auth.userId');
      return next(new ErrorHandler("Admin session required", 401));
    }

    try {
      let admin = await Admin.findOne({ clerkUserId: req.auth.userId });
      log(`Found admin by clerkUserId: ${!!admin}`);

      if (!admin) {
        log('Attempting to fetch clerkUser...');
        // Try to find admin by email (first-time Clerk login for existing admin accounts)
        const { clerkClient } = require('@clerk/clerk-sdk-node');
        let clerkUser;
        try {
          clerkUser = await clerkClient.users.getUser(req.auth.userId);
          log(`Fetched clerkUser successfully.`);
        } catch (e) {
          log(`Failed to fetch clerkUser: ${e.message}`);
          return next(new ErrorHandler("Admin not found", 404));
        }

        const email = clerkUser.emailAddresses?.[0]?.emailAddress;
        log(`clerkUser email: ${email}`);
        
        if (email) {
          admin = await Admin.findOne({ email });
          log(`Found admin by email: ${!!admin}`);
          if (admin) {
            // Bind clerkUserId to the existing admin account
            admin.clerkUserId = req.auth.userId;
            await admin.save();
            log(`Bound clerkUserId to admin.`);
          }
        }

        if (!admin) {
          log(`Admin is still null. Returning 403.`);
          return res.status(403).json({
            error: "Access denied. You do not have admin privileges.",
            code: "NOT_ADMIN",
          });
        }
      }

      log(`Setting req.admin and proceeding.`);
      req.admin = admin;

      // ── isActive gate (narrow exception — deactivated admins must be blocked here) ──
      if (admin.isActive === false) {
        log(`Admin is deactivated. Returning 403.`);
        return res.status(403).json({
          error: "This admin account has been deactivated.",
          code: "ADMIN_DEACTIVATED",
        });
      }

      next();
    } catch (error) {
      log(`Caught error in isAdmin: ${error.message}`);
      console.error("isAdmin error:", error.message);
      return next(new ErrorHandler("Invalid admin session", 401));
    }
  })
];


// ─── Superadmin gate ─────────────────────────────────────────────────────────
// Always used AFTER isAdmin in route chains (req.admin is guaranteed set).
// Apply ONLY to /api/superadmin/* routes — never retrofit onto existing routes.
const requireSuperAdmin = expressAsyncHandler(async (req, res, next) => {
  if (req.admin?.role !== "superadmin") {
    return res.status(403).json({
      error: "Access denied. Superadmin privileges required.",
      code: "NOT_SUPERADMIN",
    });
  }
  next();
});

module.exports = { isAuthenticated, isVendor, isAdmin, requireSuperAdmin };


`


# FILE: middleware\errorMiddleware.js

`javascript
const ErrorHandler = require('../utils/errorHandler');

const notFound = (req, res, next) => {
  const error = new Error(`Route ${req.originalUrl} not found`);
  res.status(404);
  next(error);
};

const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;
  
  // Log error to console for dev
  console.error('Error Details:', err);

  // Mongoose bad ObjectId
  if (err.name === 'CastError') {
    const message = `Resource not found. Invalid: ${err.path}`;
    error = new ErrorHandler(message, 400);
  }

  // Mongoose duplicate key
  if (err.code === 11000) {
    const message = `Duplicate field value entered`;
    error = new ErrorHandler(message, 400);
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors).map((val) => val.message);
    error = new ErrorHandler(message, 400);
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    const message = 'JSON Web Token is invalid. Try Again!!!';
    error = new ErrorHandler(message, 400);
  }

  if (err.name === 'TokenExpiredError') {
    const message = 'JSON Web Token is expired. Try Again!!!';
    error = new ErrorHandler(message, 400);
  }

  const statusCode = error.statusCode || res.statusCode === 200 ? 500 : res.statusCode;

  res.status(statusCode).json({
    success: false,
    error: error.message || 'Server Error',
    stack: process.env.NODE_ENV === 'production' ? null : err.stack,
  });
};

module.exports = { notFound, errorHandler };

`


# FILE: middleware\subscriptionMiddleware.js

`javascript
const expressAsyncHandler = require("express-async-handler");
const VendorSubscription = require("../models/vendorSubscriptionModel");
const subscriptionService = require("../services/subscriptionService");

/**
 * Middleware factory to require a specific feature flag
 * Example: router.get('/analytics', isVendor, requireFeature('advancedAnalytics'), controller)
 */
const requireFeature = (featureName, options = {}) => {
  return expressAsyncHandler(async (req, res, next) => {
    // If the check is conditional based on the request body (e.g. creating a featured product)
    if (options.ifBodyField) {
      const val = req.body[options.ifBodyField];
      if (val !== true && val !== "true") {
        return next(); // The feature is not being requested, let them pass
      }
    }

    // req.vendor should already be populated by isVendor auth middleware
    if (!req.vendor) {
      return res.status(401).json({ error: "Not authorized as a vendor" });
    }

    const sub = await subscriptionService.getVendorSubscription(req.vendor._id);
    
    // Always bypass subscription check for development
    req.vendorSubscription = sub || { status: "active", planSlug: "premium", features: {} }; 
    req.vendorSubscription.status = "active";
    if (!req.vendorSubscription.features) req.vendorSubscription.features = {};
    req.vendorSubscription.features[featureName] = true;
    
    next();
  });
};

/**
 * Middleware factory to require a minimum plan tier
 * Example: router.post('/premium', isVendor, requirePlan('business'), controller)
 */
const requirePlan = (minPlanSlug) => {
  return expressAsyncHandler(async (req, res, next) => {
    if (!req.vendor) {
      return res.status(401).json({ error: "Not authorized as a vendor" });
    }

    const sub = await subscriptionService.getVendorSubscription(req.vendor._id);
    
    // Always bypass subscription check for development
    req.vendorSubscription = sub || { status: "active", planSlug: "premium", features: {} };
    req.vendorSubscription.status = "active";
    req.vendorSubscription.planSlug = "premium";

    next();
  });
};

module.exports = {
  requireFeature,
  requirePlan,
};

`
