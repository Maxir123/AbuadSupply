const express = require('express');
const router = express.Router();
const { isAuthenticated, isVendor } = require('../middleware/authMiddleware');
const {
  createReturn,
  getCustomerReturns,
  getReturnById,
  vendorRespondToReturn,
  uploadReturnEvidence,
} = require('../controllers/returnController');

router.post('/', isAuthenticated, createReturn);
router.get('/my', isAuthenticated, getCustomerReturns);
router.get('/:id', isAuthenticated, getReturnById);
router.put('/:id/vendor-respond', isVendor, vendorRespondToReturn);
router.post('/:id/evidence', isAuthenticated, uploadReturnEvidence);

module.exports = router;
