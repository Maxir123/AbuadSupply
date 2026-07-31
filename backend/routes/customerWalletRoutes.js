const express = require('express');
const router = express.Router();
const { getArcjet, getArcjetModule, arcjetMiddleware } = require('../config/arcjet');

// Escalated protection for wallet funding (financial transaction):
// This is the highest-risk endpoint — apply the tightest limits.
// Bot detection + 5 req/60s per IP to prevent automated fund-draining attacks.
const protectWalletFund = arcjetMiddleware(() => {
  const mode = process.env.ARCJET_KEY ? 'LIVE' : 'DRY_RUN';
  const { detectBot, slidingWindow } = getArcjetModule();
  return getArcjet()
    .withRule(detectBot({ mode, deny: ['AUTOMATED', 'SCRIPTING'] }))
    .withRule(slidingWindow({ mode, interval: 60, max: 5 }));
});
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
router.post('/fund', isAuthenticated, protectWalletFund, fundWallet);

module.exports = router;
