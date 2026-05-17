const express = require("express");
const router = express.Router();
const multer = require("multer");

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

const {
  approveVendor,
  rejectVendor,
} = require("../controllers/adminController");

const {
  isVendor,
  isAdmin,
} = require("../middleware/authMiddleware");


// ================= MULTER CONFIG =================

const storage = multer.diskStorage({
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 25 * 1024 * 1024,
  },
});


// ================= NOTIFICATIONS =================

router.get("/notifications", isVendor, getVendorNotifications);

router.get(
  "/notifications/count",
  isVendor,
  getVendorNotificationCount
);

router.put(
  "/notifications/:id/read",
  isVendor,
  markVendorNotificationAsRead
);

router.delete(
  "/notifications/:id",
  isVendor,
  deleteVendorNotification
);


// ================= AUTH =================

router.post(
  "/register",
  upload.fields([
    { name: "avatar", maxCount: 1 },
    { name: "studentIdCard", maxCount: 1 },
  ]),
  registerVendor
);

router.post("/login", loginVendor);

router.post("/forgot-password", forgotVendorPassword);

router.post("/reset-password", resetVendorPassword);

router.get("/logout", logoutVendor);


// ================= PROFILE =================

router.get("/profile", isVendor, getVendorProfile);

router.put("/update-vendor-info", isVendor, updateVendorProfile);

router.put(
  "/update-avatar/:id",
  isVendor,
  upload.single("avatar"),
  updateVendorAvatar
);


// ================= VENDOR INFO =================

router.get("/", getAllVendors);

router.get("/:id/statistics", getVendorStatistics);

router.get("/:id", getVendorInfo);


// ================= BANK INFO =================

router
  .route("/:vendorId/bank-info")
  .post(isVendor, createOrUpdateBankInfo)
  .put(isVendor, createOrUpdateBankInfo);


// ================= REGISTRATION PAYMENT =================

router.post(
  "/:vendorId/pay-registration",
  isVendor,
  initiateRegistrationPayment
);

router.get(
  "/verify-registration-payment",
  isVendor,
  verifyRegistrationPayment
);


// ================= ADMIN ACTIONS =================

router.put("/:id/approve", isAdmin, approveVendor);

router.put("/:id/reject", isAdmin, rejectVendor);


// ================= SUBSCRIPTIONS =================

router.post(
  "/:vendorId/subscribe",
  isVendor,
  initiateSubscription
);

router.get(
  "/verify-subscription",
  isVendor,
  verifySubscription
);


module.exports = router;