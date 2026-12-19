const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const { isAuthenticated } = require('../middleware/authMiddleware');

const {
  initializePayment,
  handleWebhook,
  verifyVendorPayment,
  handlePaymentCallback,
  verifyOrderPayment,
  getBanks,
  resolveAccountNumber
} = require('../controllers/paystackController');

// Rate limit for account resolution (5 per 15 min per IP)
const resolveLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, 
  max: 5,
  message: { error: 'Too many account resolution attempts, please try again after 15 minutes' }
});

// Get banks
router.get('/banks', getBanks);

// Resolve account number
router.get('/resolve-account', resolveLimiter, resolveAccountNumber);

// Initialize payment (authenticated customer, server-verified amount)
router.post('/initialize', isAuthenticated, initializePayment);

// Verify vendor payment (API call from frontend)
router.get('/verify-vendor-payment', isAuthenticated, verifyVendorPayment);

// Payment callback (Redirect from Paystack after payment)
router.get('/callback', handlePaymentCallback);

// Verify order payment (API call from frontend after Paystack inline payment)
router.post('/verify-order-payment', isAuthenticated, verifyOrderPayment);

// Verify product boost payment (API call from frontend after redirect)
router.get('/verify-boost-payment', require('../controllers/paystackController').verifyBoostPayment);

// Paystack webhook
router.post('/webhook', handleWebhook);

module.exports = router;