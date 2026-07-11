const express = require('express');
const router = express.Router();
const { isAuthenticated } = require('../middleware/authMiddleware');
const {
  getLoyaltyAccount,
  getLoyaltyTransactions,
  redeemPoints,
} = require('../controllers/loyaltyController');

router.get('/', isAuthenticated, getLoyaltyAccount);
router.get('/transactions', isAuthenticated, getLoyaltyTransactions);
router.post('/redeem', isAuthenticated, redeemPoints);

module.exports = router;
