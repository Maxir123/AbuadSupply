const express = require('express');
const router = express.Router();
const { isAuthenticated } = require('../middleware/authMiddleware');
const {
  generateReferralCode,
  getReferralStats,
  validateReferralCode,
  applyReferral,
} = require('../controllers/referralController');

router.post('/generate', isAuthenticated, generateReferralCode);
router.get('/my', isAuthenticated, getReferralStats);
router.get('/validate/:code', validateReferralCode);
router.post('/apply', isAuthenticated, applyReferral);

module.exports = router;
