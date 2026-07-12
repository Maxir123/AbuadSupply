const express = require('express');
const router = express.Router();
const { 
  initiateBoostPayment, 
  purchaseBoostWithCredit, 
  cancelBoost, 
  getAdminBoosts, 
  getActiveBoosts 
} = require('../controllers/boostController');
const { isVendor, isAdmin } = require('../middleware/authMiddleware');

// Public route for homepage
router.get('/active', getActiveBoosts);

// Vendor routes
router.post('/initiate', isVendor, initiateBoostPayment);
router.post('/credit', isVendor, purchaseBoostWithCredit);

// Admin routes
router.get('/', isAdmin, getAdminBoosts);
router.post('/:id/cancel', isAdmin, cancelBoost);

module.exports = router;
