const express = require('express');
const router = express.Router();
const { 
  initiateBoostPayment, 
  purchaseBoostWithCredit, 
  cancelBoost, 
  getAdminBoosts, 
  getActiveBoosts 
} = require('../controllers/boostController');
const { protect, protectAdmin } = require('../middlewares/authMiddleware');

// Public route for homepage
router.get('/active', getActiveBoosts);

// Vendor routes
router.post('/initiate', protect, initiateBoostPayment);
router.post('/credit', protect, purchaseBoostWithCredit);

// Admin routes
router.get('/', protect, protectAdmin, getAdminBoosts);
router.post('/:id/cancel', protect, protectAdmin, cancelBoost);

module.exports = router;
