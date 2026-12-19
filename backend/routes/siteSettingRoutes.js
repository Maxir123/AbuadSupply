const express = require("express");
const router = express.Router();
const { getPublicSiteSettings, getSiteSettings, updateSiteSettings } = require("../controllers/siteSettingController");
const { isAdmin } = require("../middleware/authMiddleware");

// Multer configuration for file upload
const multer = require("multer");
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/jpg", "image/webp"];
    if (allowed.includes(file.mimetype)) return cb(null, true);
    return cb(new Error("Only JPG, PNG, or WEBP logo images are allowed"));
  },
  limits: { fileSize: 5 * 1024 * 1024 },
});

// Public read-only
router.get("/public", getPublicSiteSettings);

// Admin endpoints
router.get("/", isAdmin, getSiteSettings);
router.put("/", isAdmin, upload.single("logo"), updateSiteSettings);

module.exports = router;
