const express = require("express");
const router = express.Router();
const {
  getSupportedBanks,
  getBankDetails,
  updateBankDetails,
} = require("../controllers/vendorBankController");
const { isAuthenticated, isVendor } = require("../middleware/authMiddleware");

router.use(isAuthenticated, isVendor);

router.get("/banks", getSupportedBanks);
router.get("/", getBankDetails);
router.post("/", updateBankDetails);

module.exports = router;
