const expressAsyncHandler = require("express-async-handler");
const Vendor = require("../models/vendorModel");
const { getBanks, resolveAccount, createTransferRecipient } = require("../services/paystackBankService");

// @desc    Get list of supported banks
// @route   GET /api/vendors/bank-details/banks
// @access  Private/Vendor
const getSupportedBanks = expressAsyncHandler(async (req, res) => {
  try {
    const banks = await getBanks();
    res.status(200).json({ success: true, data: banks });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @desc    Get current vendor bank details
// @route   GET /api/vendors/bank-details
// @access  Private/Vendor
const getBankDetails = expressAsyncHandler(async (req, res) => {
  const vendor = await Vendor.findById(req.vendor._id);
  if (!vendor) return res.status(404).json({ success: false, message: "Vendor not found" });

  const bankDetails = vendor.bankDetails || vendor.vendorBankInfo || null;

  if (!bankDetails || !bankDetails.accountNumber && !bankDetails.bankAccountNumber) {
    return res.status(200).json({ success: true, data: null });
  }

  // Mask account number
  const acct = bankDetails.accountNumber || bankDetails.bankAccountNumber || "";
  const maskedAcct = acct.length > 4 ? `******${acct.slice(-4)}` : acct;

  res.status(200).json({
    success: true,
    data: {
      bankName: bankDetails.bankName,
      bankCode: bankDetails.bankCode,
      accountName: bankDetails.accountName || bankDetails.accountHolderName,
      accountNumber: maskedAcct,
      verified: bankDetails.verified || false,
      lastChangedAt: vendor.bankDetailsLastChangedAt || vendor.bankDetailsLastUpdatedAt
    }
  });
});

// @desc    Update and verify bank details
// @route   POST /api/vendors/bank-details
// @access  Private/Vendor
const updateBankDetails = expressAsyncHandler(async (req, res) => {
  const { bankCode, accountNumber } = req.body;
  
  if (!bankCode || !accountNumber) {
    return res.status(400).json({ success: false, message: "Bank code and account number are required." });
  }

  const vendor = await Vendor.findById(req.vendor._id);
  if (!vendor) return res.status(404).json({ success: false, message: "Vendor not found" });

  try {
    // 1. Resolve Account
    const resolved = await resolveAccount(accountNumber, bankCode);
    const accountName = resolved.account_name;

    // 2. Create Transfer Recipient
    // For simplicity, we just pass accountName as the recipient name.
    const recipient = await createTransferRecipient(accountName, accountNumber, bankCode);
    const recipientCode = recipient.recipient_code;
    const bankName = recipient.details.bank_name;

    // 3. Save to Vendor
    vendor.bankDetails = {
      bankName,
      bankCode,
      accountName,
      accountNumber,
      recipientCode,
      verified: true
    };
    
    // Also save to legacy for backward compat
    vendor.vendorBankInfo = {
      accountHolderName: accountName,
      bankName: bankName,
      bankAccountNumber: accountNumber,
      recipientCode: recipientCode,
      iban: ""
    };

    vendor.bankDetailsLastChangedAt = new Date();
    vendor.bankDetailsLastUpdatedAt = new Date(); // Legacy
    await vendor.save();

    res.status(200).json({
      success: true,
      message: "Bank details verified and saved successfully.",
      data: {
        bankName,
        accountName,
        accountNumber: `******${accountNumber.slice(-4)}`,
        verified: true
      }
    });

  } catch (error) {
    console.error("Bank details update error:", error);
    res.status(400).json({ success: false, message: error.message });
  }
});

module.exports = {
  getSupportedBanks,
  getBankDetails,
  updateBankDetails
};
