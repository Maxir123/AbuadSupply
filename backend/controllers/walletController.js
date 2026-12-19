const expressAsyncHandler = require("express-async-handler");
const Wallet = require("../models/walletModel");
const WalletTransaction = require("../models/walletTransactionModel");
const Withdrawal = require("../models/withdrawalRequestModel");
const Vendor = require("../models/vendorModel");
const SiteSetting = require("../models/siteSettingModel");
const payoutService = require("../services/payoutService");
const { assertIntegerKobo, calcPercentKobo, formatNairaFromKobo } = require("../core/money");
const { logAuditSafe } = require("../core/audit");

// ============= GET VENDOR WALLET =============
const getVendorWallet = expressAsyncHandler(async (req, res) => {
  const vendorId = req.vendor._id;

  let wallet = await Wallet.findOne({ vendor: vendorId });
  if (!wallet) {
    wallet = await Wallet.create({ vendor: vendorId });
  }

  // Get recent transactions from the correct model
  const recentTransactions = await WalletTransaction.find({ walletId: wallet._id })
    .sort({ createdAt: -1 })
    .limit(10);

  res.status(200).json({
    success: true,
    wallet: {
      _id: wallet._id,
      totalRevenue: wallet.totalRevenue,
      pendingBalance: wallet.pendingBalance,
      availableBalance: wallet.availableBalance,
      totalWithdrawn: wallet.totalWithdrawn,
      refundClawbacks: wallet.refundClawbacks,
      totalCommissionDeducted: wallet.totalCommissionDeducted,
      currency: wallet.currency,
      lastTransactionAt: wallet.lastTransactionAt,
      recentTransactions: recentTransactions,
    },
  });
});

// ============= GET WALLET TRANSACTIONS =============
const getWalletTransactions = expressAsyncHandler(async (req, res) => {
  const vendorId = req.vendor._id;
  const { page = 1, limit = 20, type } = req.query;

  const wallet = await Wallet.findOne({ vendor: vendorId });
  if (!wallet) {
    return res.status(404).json({ success: false, message: "Wallet not found" });
  }

  const query = { walletId: wallet._id };
  if (type) {
    query.type = type;
  }

  const total = await WalletTransaction.countDocuments(query);
  const skip = (parseInt(page) - 1) * parseInt(limit);
  const transactions = await WalletTransaction.find(query)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(parseInt(limit));

  res.status(200).json({
    success: true,
    transactions,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / limit),
    },
  });
});

// ============= REQUEST WITHDRAWAL =============
const requestWithdrawal = expressAsyncHandler(async (req, res) => {
  const vendorId = req.vendor._id;
  const amount = Math.round(Number(req.body.amount));

  if (!Number.isSafeInteger(amount) || amount <= 0) {
    return res.status(400).json({ error: "Invalid withdrawal amount (integer kobo required)" });
  }
  assertIntegerKobo(amount, "withdrawal.amount");

  const wallet = await Wallet.findOne({ vendor: vendorId });
  if (!wallet) {
    return res.status(404).json({ error: "Wallet not found" });
  }

  const settings = await SiteSetting.findOne().select("walletSettings").lean();
  if (settings?.walletSettings?.payoutEnabled === false) {
    return res.status(403).json({ error: "Payouts are temporarily disabled by platform administration" });
  }
  const minWithdrawalKobo = Number(settings?.walletSettings?.minWithdrawalAmount ?? 100000); // default N1,000 (or SiteSetting)
  if (amount < minWithdrawalKobo) {
    return res.status(400).json({
      error: `Minimum withdrawal amount is ${formatNairaFromKobo(minWithdrawalKobo)}`,
    });
  }

  const pendingWithdrawals = await Withdrawal.find({ vendorId, status: { $in: ["pending", "processing"] } });
  const totalPendingAmount = pendingWithdrawals.reduce((sum, w) => sum + w.amount, 0);

  if (amount + totalPendingAmount > wallet.availableBalance) {
    return res.status(400).json({ error: "Insufficient available balance considering your pending withdrawals" });
  }

  const vendor = await Vendor.findById(vendorId);
  if (!vendor?.vendorBankInfo?.bankAccountNumber) {
    return res.status(400).json({ error: "Please set up your bank information before withdrawing" });
  }

  const feeKobo = Math.max(5000, calcPercentKobo(amount, 1)); // min N50 (5,000 kobo) or 1%
  const netAmountKobo = Math.max(0, amount - feeKobo);

  const withdrawal = await Withdrawal.create({
    vendorId,
    amount,
    fee: feeKobo,
    netAmount: netAmountKobo,
    bankAccountDetails: {
      accountName: vendor.vendorBankInfo.accountHolderName,
      bankName: vendor.vendorBankInfo.bankName,
      accountNumber: vendor.vendorBankInfo.bankAccountNumber,
      recipientCode: vendor.vendorBankInfo.recipientCode,
    },
    status: "pending",
  });

  await WalletTransaction.create({
    walletId: wallet._id,
    type: "withdrawal_requested",
    amount: -amount,
    fee: feeKobo,
    netAmount: -netAmountKobo,
    referenceId: withdrawal._id.toString(),
    description: "Withdrawal request created (Pending)",
    status: "pending",
    balanceAfter: wallet.availableBalance,
  });

  await logAuditSafe({
    action: "withdrawal_requested",
    entity: "Withdrawal",
    entityId: withdrawal._id,
    performedBy: { type: "vendor", id: vendorId, name: vendor.name, email: vendor.email },
    req,
    description: `Withdrawal of ${formatNairaFromKobo(amount)} requested`,
  });

  res.status(201).json({
    success: true,
    message: "Withdrawal request submitted successfully",
    withdrawal,
  });
});

// ============= GET VENDOR'S WITHDRAWALS =============
const getWithdrawals = expressAsyncHandler(async (req, res) => {
  const vendorId = req.vendor._id;
  const { status, page = 1, limit = 20 } = req.query;

  const query = { vendorId }; // Use correct vendorId field
  if (status) query.status = status;

  const total = await Withdrawal.countDocuments(query);
  const withdrawals = await Withdrawal.find(query)
    .sort({ createdAt: -1 })
    .skip((parseInt(page) - 1) * parseInt(limit))
    .limit(parseInt(limit));

  res.status(200).json({
    success: true,
    withdrawals,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / limit),
    },
  });
});

// ============= ADMIN: GET ALL WITHDRAWALS =============
const adminGetAllWithdrawals = expressAsyncHandler(async (req, res) => {
  const { status, page = 1, limit = 50 } = req.query;

  const query = {};
  if (status) query.status = status;

  const total = await Withdrawal.countDocuments(query);
  const withdrawals = await Withdrawal.find(query)
    .populate("vendorId", "name email phoneNumber")
    .sort({ createdAt: -1 })
    .skip((parseInt(page) - 1) * parseInt(limit))
    .limit(parseInt(limit));

  res.status(200).json({
    success: true,
    withdrawals,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / limit),
    },
  });
});

// ============= ADMIN: APPROVE WITHDRAWAL =============
const adminApproveWithdrawal = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;
  
  const withdrawal = await Withdrawal.findById(id);
  if (!withdrawal) {
    return res.status(404).json({ error: "Withdrawal not found" });
  }

  if (withdrawal.status !== "pending") {
    return res.status(400).json({ error: `Withdrawal is already ${withdrawal.status}` });
  }

  // Delegate to payoutService
  const updatedWithdrawal = await payoutService.approveWithdrawalCore(withdrawal, req.admin, req);

  res.status(200).json({
    success: true,
    message: "Withdrawal approved and Paystack transfer initiated",
    withdrawal: updatedWithdrawal,
  });
});

// ============= ADMIN: REJECT WITHDRAWAL =============
const adminRejectWithdrawal = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;
  const { reason } = req.body;
  const adminId = req.admin._id;

  if (!reason) {
    return res.status(400).json({ error: "Rejection reason is required" });
  }

  const withdrawal = await Withdrawal.findById(id);
  if (!withdrawal) {
    return res.status(404).json({ error: "Withdrawal not found" });
  }

  if (withdrawal.status !== "pending") {
    return res.status(400).json({ error: `Withdrawal is already ${withdrawal.status}` });
  }

  withdrawal.status = "failed";
  withdrawal.adminNotes = reason; // Note: Model field is adminNotes (plural)
  withdrawal.processedBy = adminId;
  withdrawal.processedAt = new Date();
  await withdrawal.save();

  // Mark the requested transaction as failed
  const wallet = await Wallet.findOne({ vendor: withdrawal.vendorId });
  if (wallet) {
    const tx = await WalletTransaction.findOne({ referenceId: withdrawal._id.toString(), type: "withdrawal_requested" });
    if (tx) {
      tx.status = "failed";
      await tx.save();
    }
  }

  await logAuditSafe({
    action: "withdrawal_rejected",
    entity: "Withdrawal",
    entityId: withdrawal._id,
    performedBy: req.admin,
    req,
    description: `Withdrawal of ${formatNairaFromKobo(withdrawal.amount)} rejected. Reason: ${reason}`,
  });

  res.status(200).json({
    success: true,
    message: "Withdrawal rejected (no funds were deducted)",
    withdrawal,
  });
});

module.exports = {
  getVendorWallet,
  getWalletTransactions,
  requestWithdrawal,
  getWithdrawals,
  adminGetAllWithdrawals,
  adminApproveWithdrawal,
  adminRejectWithdrawal,
};
