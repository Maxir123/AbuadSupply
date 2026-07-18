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
