const mongoose = require('mongoose');
const { sendOrderConfirmationEmails } = require('./utils/orderEmailHelper');

// Mock out the mongoose connection since we're just testing the module loads correctly
console.log("Loaded helper successfully:", typeof sendOrderConfirmationEmails === 'function');
