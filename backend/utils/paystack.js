const axios = require('axios');

const PAYSTACK_SECRET_KEY = process.env.PAYSTACK_SECRET_KEY;

const paystackClient = axios.create({
  baseURL: 'https://api.paystack.co',
  headers: {
    Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
    'Content-Type': 'application/json'
  }
});

/**
 * Create a Transfer Recipient on Paystack
 * @param {Object} data - { type, name, account_number, bank_code, currency }
 * @returns {Promise<Object>} Paystack Recipient Data
 */
exports.createTransferRecipient = async (data) => {
  try {
    const response = await paystackClient.post('/transferrecipient', {
      type: data.type || 'nuban',
      name: data.name,
      account_number: data.account_number,
      bank_code: data.bank_code,
      currency: data.currency || 'NGN'
    });
    return response.data.data;
  } catch (error) {
    console.error('Error creating transfer recipient:', error.response?.data || error.message);
    throw new Error(error.response?.data?.message || 'Failed to create transfer recipient');
  }
};

/**
 * Initiate a Transfer on Paystack
 * @param {Object} data - { amount, recipientCode, reason, reference }
 * @returns {Promise<Object>} Paystack Transfer Data
 */
exports.initiateTransfer = async (data) => {
  try {
    const response = await paystackClient.post('/transfer', {
      source: 'balance',
      amount: data.amount * 100, // Convert to kobo
      recipient: data.recipientCode,
      reason: data.reason,
      reference: data.reference // Ensure unique reference from caller
    });
    return response.data.data;
  } catch (error) {
    console.error('Error initiating transfer:', error.response?.data || error.message);
    throw new Error(error.response?.data?.message || 'Failed to initiate transfer');
  }
};
