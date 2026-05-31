const express = require('express');
const router = express.Router();

const {
  initializePayment,
  handleWebhook,
  verifyVendorPayment,
  handlePaymentCallback
} = require('../controllers/paystackController');

// Initialize payment
router.post('/initialize', initializePayment);

// Verify vendor payment (API call from frontend)
router.get('/verify-vendor-payment', verifyVendorPayment);

// Payment callback (Redirect from Paystack after payment)
router.get('/callback', handlePaymentCallback);

// Paystack webhook
router.post('/webhook', handleWebhook);

module.exports = router;