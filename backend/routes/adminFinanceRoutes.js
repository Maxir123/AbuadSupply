const express = require('express');
const router = express.Router();
const { 
  getFinanceSummary, 
  getWithdrawalRequests, 
  getLedger, 
  approveWithdrawal, 
  rejectWithdrawal, 
  bulkApproveWithdrawals, 
  forceReverseTransaction,
  backfillWallets,
} = require('../controllers/adminFinanceController');

const { isAdmin, requireSuperAdmin } = require('../middleware/authMiddleware');

router.use(isAdmin);

router.get('/summary', getFinanceSummary);
router.get('/withdrawal-requests', getWithdrawalRequests);
router.get('/transactions', getLedger);

router.post('/withdrawals/:id/approve', approveWithdrawal);
router.post('/withdrawals/:id/reject', rejectWithdrawal);
router.post('/withdrawals/bulk-approve', bulkApproveWithdrawals);

router.post('/transactions/:id/force-reverse', requireSuperAdmin, forceReverseTransaction);

// One-time backfill — run once to populate wallets from existing paid orders
router.post('/backfill-wallets', backfillWallets);

module.exports = router;
