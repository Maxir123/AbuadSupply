const expressAsyncHandler = require("express-async-handler");
const { Wallet, Withdrawal } = require("../models/walletModel");
const Vendor = require("../models/vendorModel");
const AuditLog = require("../models/auditLogModel");

// ============= GET VENDOR WALLET =============
const getVendorWallet = expressAsyncHandler(async (req, res) => {
  const vendorId = req.vendor._id;

  let wallet = await Wallet.findOne({ vendor: vendorId });
  if (!wallet) {
    wallet = await Wallet.create({ vendor: vendorId });
  }

  res.status(200).json({
    success: true,
    wallet: {
      _id: wallet._id,
      balance: wallet.balance,
      pendingBalance: wallet.pendingBalance,
      availableBalance: wallet.availableBalance,
      totalEarned: wallet.totalEarned,
      totalWithdrawn: wallet.totalWithdrawn,
      totalCommissionDeducted: wallet.totalCommissionDeducted,
      currency: wallet.currency,
      lastTransactionAt: wallet.lastTransactionAt,
      recentTransactions: wallet.transactions.slice(-10).reverse(),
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

  let transactions = wallet.transactions;
  if (type) {
    transactions = transactions.filter((t) => t.type === type);
  }

  // Sort by newest first
  transactions.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const total = transactions.length;
  const skip = (parseInt(page) - 1) * parseInt(limit);
  const paginated = transactions.slice(skip, skip + parseInt(limit));

  res.status(200).json({
    success: true,
    transactions: paginated,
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
  const { amount } = req.body;

  if (!amount || amount <= 0) {
    return res.status(400).json({ error: "Invalid withdrawal amount" });
  }

  const wallet = await Wallet.findOne({ vendor: vendorId });
  if (!wallet) {
    return res.status(404).json({ error: "Wallet not found" });
  }

  // Minimum withdrawal
  const minWithdrawal = 1000; // ₦1,000
  if (amount < minWithdrawal) {
    return res.status(400).json({ error: `Minimum withdrawal amount is ₦${minWithdrawal.toLocaleString()}` });
  }

  if (amount > wallet.availableBalance) {
    return res.status(400).json({ error: "Insufficient available balance" });
  }

  // Check vendor has bank info
  const vendor = await Vendor.findById(vendorId);
  if (!vendor.vendorBankInfo?.bankAccountNumber) {
    return res.status(400).json({ error: "Please set up your bank information before withdrawing" });
  }

  const fee = Math.max(50, amount * 0.01); // 1% fee, min ₦50
  const netAmount = amount - fee;

  const withdrawal = await Withdrawal.create({
    vendor: vendorId,
    amount,
    fee: Math.round(fee),
    netAmount: Math.round(netAmount),
    accountName: vendor.vendorBankInfo.accountHolderName,
    bankName: vendor.vendorBankInfo.bankName,
    accountNumber: vendor.vendorBankInfo.bankAccountNumber,
    status: "pending",
  });

  // Deduct from wallet
  wallet.balance -= amount;
  wallet.pendingBalance += amount;
  wallet.transactions.push({
    type: "withdrawal",
    amount: -amount,
    fee: Math.round(fee),
    netAmount: -Math.round(netAmount),
    reference: withdrawal._id.toString(),
    description: "Withdrawal request",
    status: "pending",
    balance: wallet.balance,
  });
  wallet.lastTransactionAt = new Date();
  await wallet.save();

  // Audit log
  await AuditLog.create({
    action: "withdrawal_requested",
    entity: "Withdrawal",
    entityId: withdrawal._id,
    performedBy: { type: "vendor", id: vendorId, name: vendor.name },
    description: `Withdrawal of ₦${amount} requested`,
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

  const query = { vendor: vendorId };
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
    .populate("vendor", "name email phoneNumber")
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
  const adminId = req.admin._id;

  const withdrawal = await Withdrawal.findById(id).populate("vendor");
  if (!withdrawal) {
    return res.status(404).json({ error: "Withdrawal not found" });
  }

  if (withdrawal.status !== "pending") {
    return res.status(400).json({ error: `Withdrawal is already ${withdrawal.status}` });
  }

  withdrawal.status = "approved";
  withdrawal.processedBy = adminId;
  withdrawal.processedAt = new Date();
  await withdrawal.save();

  // Update wallet: release pending balance to withdrawn
  const wallet = await Wallet.findOne({ vendor: withdrawal.vendor._id });
  if (wallet) {
    wallet.pendingBalance -= withdrawal.amount;
    wallet.totalWithdrawn += withdrawal.netAmount;
    wallet.lastTransactionAt = new Date();
    await wallet.save();
  }

  // Update the transaction in wallet history
  const tx = wallet.transactions.id(withdrawal._id);
  if (tx) {
    tx.status = "completed";
    await wallet.save();
  }

  await AuditLog.create({
    action: "withdrawal_approved",
    entity: "Withdrawal",
    entityId: withdrawal._id,
    performedBy: { type: "admin", id: adminId },
    description: `Withdrawal of ₦${withdrawal.amount} approved`,
  });

  res.status(200).json({
    success: true,
    message: "Withdrawal approved",
    withdrawal,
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

  const withdrawal = await Withdrawal.findById(id).populate("vendor");
  if (!withdrawal) {
    return res.status(404).json({ error: "Withdrawal not found" });
  }

  if (withdrawal.status !== "pending") {
    return res.status(400).json({ error: `Withdrawal is already ${withdrawal.status}` });
  }

  withdrawal.status = "failed";
  withdrawal.adminNote = reason;
  withdrawal.processedBy = adminId;
  withdrawal.processedAt = new Date();
  await withdrawal.save();

  // Restore funds to wallet
  const wallet = await Wallet.findOne({ vendor: withdrawal.vendor._id });
  if (wallet) {
    wallet.balance += withdrawal.amount;
    wallet.pendingBalance -= withdrawal.amount;
    wallet.transactions.push({
      type: "adjustment",
      amount: withdrawal.amount,
      fee: 0,
      netAmount: withdrawal.amount,
      reference: `REJECT-${withdrawal._id}`,
      description: `Withdrawal rejected: ${reason}`,
      status: "completed",
      balance: wallet.balance,
    });
    wallet.lastTransactionAt = new Date();
    await wallet.save();
  }

  await AuditLog.create({
    action: "withdrawal_rejected",
    entity: "Withdrawal",
    entityId: withdrawal._id,
    performedBy: { type: "admin", id: adminId },
    description: `Withdrawal of ₦${withdrawal.amount} rejected. Reason: ${reason}`,
  });

  res.status(200).json({
    success: true,
    message: "Withdrawal rejected and funds returned to vendor wallet",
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
