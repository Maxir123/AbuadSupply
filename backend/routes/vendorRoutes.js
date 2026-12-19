const express = require("express");
const multer = require("multer");
const path = require("path");
const { getArcjet, getArcjetModule, arcjetMiddleware } = require('../config/arcjet');

// Escalated protection for the vendor application submission endpoint:
// blocks automated/scripting bots and enforces a tight rate limit to
// prevent bulk fake applications and credential-stuffing attempts.
const protectVendorApply = arcjetMiddleware(() => {
  const mode = process.env.ARCJET_KEY ? 'LIVE' : 'DRY_RUN';
  const { detectBot, slidingWindow } = getArcjetModule();
  return getArcjet()
    .withRule(detectBot({ mode, deny: ['AUTOMATED', 'SCRIPTING'] }))
    .withRule(slidingWindow({ mode, interval: 60, max: 8 }));
});

const {
  getVendorInfo,
  getVendorProfile,
  updateVendorProfile,
  updateVendorAvatar,
  updateVendorBanner,
  getAllVendors,
  getVendorStatistics,
  getSupportedBanks,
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
router.post("/apply", isAuthenticated, protectVendorApply, upload.fields([{ name: "governmentId", maxCount: 1 }, { name: "utilityBill", maxCount: 1 }, { name: "cacCertificate", maxCount: 1 }]), submitApplication);
router.get("/apply/status/:id", isAuthenticated, getApplicationStatus);
router.post("/apply/pay/:id", isAuthenticated, initiatePayment);
router.get("/verify-payment", isAuthenticated, verifyPayment);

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

// ================= PUBLIC / VENDOR BANKS =================
router.get("/banks", isVendor, getSupportedBanks);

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
