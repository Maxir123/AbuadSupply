const express = require('express');
const router = express.Router();

const {
  initializePayment,
  handleWebhook,
  verifyVendorPayment,
  handlePaymentCallback,
  verifyOrderPayment
} = require('../controllers/paystackController');

// Initialize payment
router.post('/initialize', initializePayment);

// Verify vendor payment (API call from frontend)
router.get('/verify-vendor-payment', verifyVendorPayment);

// Payment callback (Redirect from Paystack after payment)
router.get('/callback', handlePaymentCallback);

// Verify order payment (API call from frontend after Paystack inline payment)
router.post('/verify-order-payment', verifyOrderPayment);

// Verify product boost payment (API call from frontend after redirect)
router.get('/verify-boost-payment', require('../controllers/paystackController').verifyBoostPayment);

// Paystack webhook
router.post('/webhook', handleWebhook);

module.exports = router;