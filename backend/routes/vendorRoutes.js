const express = require("express");
const multer = require("multer");
const path = require("path");

const {
  registerVendor,
  loginVendor,
  forgotVendorPassword,
  resetVendorPassword,
  logoutVendor,
  getVendorInfo,
  getVendorProfile,
  updateVendorProfile,
  updateVendorAvatar,
  getAllVendors,
  getVendorStatistics,
  createOrUpdateBankInfo,
  getVendorNotifications,
  getVendorNotificationCount,
  markVendorNotificationAsRead,
  deleteVendorNotification,
  initiateRegistrationPayment,
  verifyRegistrationPayment,
  initiateSubscription,
  verifySubscription,
} = require("../controllers/vendorController");

const { approveVendor, rejectVendor } = require("../controllers/adminController");
const { isVendor, isAdmin } = require("../middleware/authMiddleware");

const router = express.Router();

// ================= MULTER CONFIGURATION =================
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, "../uploads"));
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  },
});

const fileFilter = (req, file, cb) => {
  const allowed = ["image/jpeg", "image/png", "image/jpg", "image/webp"];
  if (allowed.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Only JPG, PNG, or WEBP images are allowed"));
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

// ================= AUTHENTICATION =================
router.post("/register", upload.single("studentIdCard"), registerVendor);
router.post("/login", loginVendor);
router.post("/forgot-password", forgotVendorPassword);
router.post("/reset-password", resetVendorPassword);
router.get("/logout", logoutVendor);

// ================= PROFILE MANAGEMENT =================
router.get("/profile", isVendor, getVendorProfile);
router.put("/update-vendor-info", isVendor, updateVendorProfile);
router.put("/update-avatar/:id", isVendor, upload.single("avatar"), updateVendorAvatar);

// ================= PUBLIC VENDOR INFO =================
router.get("/", getAllVendors);
router.get("/:id/statistics", getVendorStatistics);
router.get("/:id", getVendorInfo);

// ================= BANK INFORMATION =================
router
  .route("/:vendorId/bank-info")
  .post(isVendor, createOrUpdateBankInfo)
  .put(isVendor, createOrUpdateBankInfo);

// ================= REGISTRATION PAYMENT =================
router.post("/:vendorId/pay-registration", isVendor, initiateRegistrationPayment);
router.get("/verify-registration-payment", isVendor, verifyRegistrationPayment);


// ================= ADMIN ACTIONS =================
router.put("/:id/approve", isAdmin, approveVendor);
router.put("/:id/reject", isAdmin, rejectVendor);

// ================= SUBSCRIPTIONS =================
router.post("/:vendorId/subscribe", isVendor, initiateSubscription);
router.get("/verify-subscription", isVendor, verifySubscription);

module.exports = router;