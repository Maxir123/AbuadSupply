const axios = require('axios');
const { assertIntegerKobo, nairaToKobo } = require('../core/money');

function getPaystackClient() {
  return axios.create({
    baseURL: 'https://api.paystack.co',
    headers: {
      Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
      'Content-Type': 'application/json',
    },
    timeout: 15000,
  });
}

/**
 * Create a Transfer Recipient on Paystack
 * Accepts either ({ type, name, account_number, bank_code, currency })
 * OR positional (name, account_number, bank_code).
 */
exports.createTransferRecipient = async (dataOrName, accountNumberArg, bankCodeArg) => {
  const payload =
    typeof dataOrName === 'object' && dataOrName !== null
      ? {
          type: dataOrName.type || 'nuban',
          name: dataOrName.name,
          account_number: dataOrName.account_number,
          bank_code: dataOrName.bank_code,
          currency: dataOrName.currency || 'NGN',
        }
      : {
          type: 'nuban',
          name: dataOrName,
          account_number: accountNumberArg,
          bank_code: bankCodeArg,
          currency: 'NGN',
        };

  try {
    const response = await getPaystackClient().post('/transferrecipient', payload);
    return response.data.data;
  } catch (error) {
    console.error('Error creating transfer recipient:', error.response?.data || error.message);
    throw new Error(error.response?.data?.message || 'Failed to create transfer recipient');
  }
};

/**
 * Initiate a Transfer on Paystack.
 * Requires integer `amountKobo` (preferred) or `amount` in integer kobo
 * unless `isNaira: true` is explicitly passed for legacy callers.
 */
exports.initiateTransfer = async (data) => {
  const rawKobo =
    data.amountKobo !== undefined
      ? Number(data.amountKobo)
      : data.isNaira
        ? nairaToKobo(data.amount)
        : Number(data.amount);

  assertIntegerKobo(rawKobo, 'transfer.amountKobo');

  try {
    const response = await getPaystackClient().post('/transfer', {
      source: 'balance',
      amount: rawKobo,
      recipient: data.recipientCode,
      reason: data.reason || 'Vendor Payout',
      reference: data.reference,
    });
    return response.data.data;
  } catch (error) {
    console.error('Error initiating transfer:', error.response?.data || error.message);
    throw new Error(error.response?.data?.message || 'Failed to initiate transfer');
  }
};
