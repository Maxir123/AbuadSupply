const axios = require("axios");

const PAYSTACK_SECRET = process.env.PAYSTACK_SECRET_KEY;
const PAYSTACK_BASE = "https://api.paystack.co";

const getHeaders = () => ({
  Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
  "Content-Type": "application/json",
});

/**
 * Fetches the list of banks from Paystack
 */
exports.getBanks = async () => {
  try {
    const response = await axios.get(`${PAYSTACK_BASE}/bank`, {
      headers: getHeaders(),
      params: { currency: "NGN" }
    });
    return response.data.data;
  } catch (error) {
    throw new Error("Failed to fetch banks from Paystack.");
  }
};

/**
 * Resolves an account number into an account name using Paystack API.
 */
exports.resolveAccount = async (accountNumber, bankCode) => {
  try {
    const response = await axios.get(`${PAYSTACK_BASE}/bank/resolve`, {
      headers: getHeaders(),
      params: { account_number: accountNumber, bank_code: bankCode },
    });
    return response.data.data;
  } catch (error) {
    if (error.response && error.response.data) {
      throw new Error(`Paystack Account Resolution Failed: ${error.response.data.message}`);
    }
    throw new Error("Failed to resolve bank account with Paystack.");
  }
};

/**
 * Creates a transfer recipient on Paystack.
 */
exports.createTransferRecipient = async (name, accountNumber, bankCode) => {
  try {
    const response = await axios.post(
      `${PAYSTACK_BASE}/transferrecipient`,
      {
        type: "nuban",
        name,
        account_number: accountNumber,
        bank_code: bankCode,
        currency: "NGN",
      },
      { headers: getHeaders() }
    );
    return response.data.data;
  } catch (error) {
    if (error.response && error.response.data) {
      throw new Error(`Paystack Transfer Recipient Creation Failed: ${error.response.data.message}`);
    }
    throw new Error("Failed to create transfer recipient on Paystack.");
  }
};

/**
 * Initiates a transfer on Paystack.
 * Expects integer kobo when using initiateTransferKobo, OR Naira on legacy initiateTransfer.
 */
exports.initiateTransferKobo = async (amountKobo, recipientCode, reference, reason) => {
  const { assertIntegerKobo } = require("../core/money");
  assertIntegerKobo(Number(amountKobo), "amountKobo");
  try {
    const response = await axios.post(
      `${PAYSTACK_BASE}/transfer`,
      {
        source: "balance",
        amount: Number(amountKobo),
        recipient: recipientCode,
        reason: reason || "Vendor Payout",
        reference: reference,
      },
      { headers: getHeaders() }
    );
    return response.data.data;
  } catch (error) {
    if (error.response && error.response.data) {
      throw new Error(`Paystack Transfer Initiation Failed: ${error.response.data.message}`);
    }
    throw new Error("Failed to initiate transfer on Paystack.");
  }
};

exports.initiateTransfer = async (amountInNaira, recipientCode, reference, reason) => {
  return exports.initiateTransferKobo(Math.round(Number(amountInNaira) * 100), recipientCode, reference, reason);
};

/**
 * Fetches the Paystack balance.
 */
exports.fetchPaystackBalance = async () => {
  try {
    const response = await axios.get(`${PAYSTACK_BASE}/balance`, { headers: getHeaders() });
    if (response.data && response.data.data && response.data.data.length > 0) {
      // Find NGN balance
      const ngnBalance = response.data.data.find(b => b.currency === "NGN");
      if (ngnBalance) {
        return ngnBalance.balance / 100; // Convert from kobo to NGN
      }
    }
    return 0;
  } catch (error) {
    console.error("Failed to fetch Paystack balance:", error.message);
    return 0; // Graceful fallback
  }
};
