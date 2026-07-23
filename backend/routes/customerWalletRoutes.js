const express = require('express');
const router = express.Router();
const { isAuthenticated } = require('../middleware/authMiddleware');
const {
  getCustomerWallet,
  getWalletTransactions,
  deductFromWallet,
  fundWallet,
} = require('../controllers/customerWalletController');

router.get('/', isAuthenticated, getCustomerWallet);
router.get('/transactions', isAuthenticated, getWalletTransactions);
router.post('/pay', isAuthenticated, deductFromWallet);
router.post('/fund', isAuthenticated, fundWallet);

module.exports = router;
