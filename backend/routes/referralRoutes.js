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
