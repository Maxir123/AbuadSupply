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
