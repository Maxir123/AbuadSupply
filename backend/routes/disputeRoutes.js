const express = require('express');
const router = express.Router();
const { isAuthenticated, isVendor } = require('../middleware/authMiddleware');
const {
  createDispute,
  getCustomerDisputes,
  getVendorDisputes,
  getDisputeById,
  addDisputeMessage,
  vendorRespondToDispute,
} = require('../controllers/disputeController');

router.post('/', isAuthenticated, createDispute);
router.get('/my', isAuthenticated, getCustomerDisputes);
router.get('/vendor', isVendor, getVendorDisputes);
router.get('/:id', isAuthenticated, getDisputeById);
router.post('/:id/message', isAuthenticated, addDisputeMessage);
router.put('/:id/vendor-respond', isVendor, vendorRespondToDispute);

module.exports = router;
