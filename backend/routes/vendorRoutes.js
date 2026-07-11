const express = require("express");
const multer = require("multer");
const path = require("path");

const {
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
const { isVendor, isAdmin } = require("../middleware/authMiddleware");

const router = express.Router();

// ================= MULTER CONFIGURATION =================
const storage = multer.memoryStorage();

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
router.post("/login", loginVendor);
router.post("/forgot-password", forgotVendorPassword);
router.post("/reset-password", resetVendorPassword);
router.get("/logout", logoutVendor);

// ================= PROFILE MANAGEMENT =================
router.get("/profile", isVendor, getVendorProfile);
router.put("/update-vendor-info", isVendor, updateVendorProfile);
router.put("/update-avatar/:id", isVendor, upload.single("avatar"), updateVendorAvatar);

// ================= AI VERIFICATION & APPLICATION =================
router.post("/apply", upload.fields([{ name: "studentIdCard", maxCount: 1 }, { name: "selfieHoldingId", maxCount: 1 }, { name: "governmentId", maxCount: 1 }, { name: "utilityBill", maxCount: 1 }, { name: "cacCertificate", maxCount: 1 }]), submitApplication);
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
