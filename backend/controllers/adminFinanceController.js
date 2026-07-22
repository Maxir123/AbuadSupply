const expressAsyncHandler = require("express-async-handler");
const Wallet = require("../models/walletModel");
const WalletTransaction = require("../models/walletTransactionModel");
const WithdrawalRequest = require("../models/withdrawalRequestModel");
const Order = require("../models/orderModel");
const { initiateTransfer } = require("../utils/paystack"); // We'll create this next

// @desc    Get finance summary stats
// @route   GET /api/admin/finance/summary
// @access  Private/Admin
const getFinanceSummary = expressAsyncHandler(async (req, res) => {
  // Aggregate from wallets
  const wallets = await Wallet.find({});
  let totalPendingPayouts = 0;
  let totalCommissionDeducted = 0;
  
  wallets.forEach(w => {
    totalPendingPayouts += w.balance;
    totalCommissionDeducted += w.totalCommissionDeducted;
  });

  const availablePlatformBalance = totalCommissionDeducted; // Simple assumption for now

  res.status(200).json({
    success: true,
    data: {
      totalRevenue: totalCommissionDeducted,
      pendingPayouts: totalPendingPayouts,
      availablePlatformBalance,
    }
  });
});

// @desc    Get withdrawal requests
// @route   GET /api/admin/finance/withdrawal-requests
// @access  Private/Admin
const getWithdrawalRequests = expressAsyncHandler(async (req, res) => {
  const { status, limit = 50, page = 1 } = req.query;
  const query = {};
  if (status) query.status = status;

  const requests = await WithdrawalRequest.find(query)
    .populate("vendorId", "name email")
    .sort({ createdAt: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);

  const count = await WithdrawalRequest.countDocuments(query);

  res.status(200).json({
    success: true,
    data: requests,
    totalPages: Math.ceil(count / limit),
    currentPage: page
  });
});

// @desc    Get all wallet transactions (ledger)
// @route   GET /api/admin/finance/transactions
// @access  Private/Admin
const getLedger = expressAsyncHandler(async (req, res) => {
  const { limit = 100, page = 1 } = req.query;
  
  const transactions = await WalletTransaction.find({})
    .populate("walletId")
    .sort({ createdAt: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);

  const count = await WalletTransaction.countDocuments({});

  res.status(200).json({
    success: true,
    data: transactions,
    totalPages: Math.ceil(count / limit),
    currentPage: page
  });
});

// @desc    Approve a single withdrawal
// @route   POST /api/admin/finance/withdrawals/:id/approve
// @access  Private/Admin
const approveWithdrawal = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;
  
  const request = await WithdrawalRequest.findById(id);
  if (!request) return res.status(404).json({ message: "Withdrawal not found" });
  if (request.status !== "pending") {
    return res.status(400).json({ message: "Withdrawal is not pending" });
  }

  // Find transaction to update status
  const transaction = await WalletTransaction.findOne({ referenceId: request._id.toString() });

  try {
    // Attempt Paystack Transfer
    const transfer = await initiateTransfer({
      amount: request.amount,
      recipientCode: request.bankAccountDetails.recipientCode,
      reason: `AbuadSupply Payout ${request.reference}`,
      reference: request.reference,
    });

    request.status = "processing"; // Webhook will set to paid
    request.paystackTransferId = transfer.transfer_code;
    request.processedBy = req.admin._id;
    request.processedAt = new Date();
    await request.save();

    res.status(200).json({ success: true, message: "Transfer initiated successfully", data: request });
  } catch (error) {
    console.error("Transfer error:", error);
    request.status = "failed";
    request.adminNotes = `Transfer failed: ${error.message}`;
    await request.save();

    if (transaction) {
      transaction.status = "failed";
      await transaction.save();
    }

    // Refund wallet
    const wallet = await Wallet.findOne({ vendor: request.vendorId });
    if (wallet) {
      wallet.balance += request.amount;
      wallet.totalWithdrawn -= request.amount;
      await wallet.save();
    }

    res.status(500).json({ success: false, message: "Failed to initiate transfer", error: error.message });
  }
});

// @desc    Reject a withdrawal
// @route   POST /api/admin/finance/withdrawals/:id/reject
// @access  Private/Admin
const rejectWithdrawal = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;
  const { reason } = req.body;
  
  const request = await WithdrawalRequest.findById(id);
  if (!request) return res.status(404).json({ message: "Withdrawal not found" });
  if (request.status !== "pending") {
    return res.status(400).json({ message: "Withdrawal is not pending" });
  }

  request.status = "cancelled";
  request.adminNotes = `Rejected by Admin: ${reason}`;
  request.processedBy = req.admin._id;
  request.processedAt = new Date();
  await request.save();

  // Find transaction to update status
  const transaction = await WalletTransaction.findOne({ referenceId: request._id.toString() });
  if (transaction) {
    transaction.status = "cancelled";
    await transaction.save();
  }

  // Refund wallet
  const wallet = await Wallet.findOne({ vendor: request.vendorId });
  if (wallet) {
    wallet.balance += request.amount;
    wallet.totalWithdrawn -= request.amount;
    await wallet.save();
  }

  res.status(200).json({ success: true, message: "Withdrawal rejected and refunded to wallet" });
});

// @desc    Bulk approve withdrawals
// @route   POST /api/admin/finance/withdrawals/bulk-approve
// @access  Private/Admin
const bulkApproveWithdrawals = expressAsyncHandler(async (req, res) => {
  const { ids } = req.body;
  if (!ids || !Array.isArray(ids)) {
    return res.status(400).json({ message: "Provide an array of IDs" });
  }

  const results = { successCount: 0, failCount: 0, errors: [] };

  for (const id of ids) {
    try {
      const request = await WithdrawalRequest.findById(id);
      if (request && request.status === "pending") {
        const transfer = await initiateTransfer({
          amount: request.amount,
          recipientCode: request.bankAccountDetails.recipientCode,
          reason: `AbuadSupply Payout ${request.reference}`,
          reference: request.reference,
        });

        request.status = "processing";
        request.paystackTransferId = transfer.transfer_code;
        request.processedBy = req.admin._id;
        request.processedAt = new Date();
        await request.save();
        
        results.successCount++;
      } else {
        results.failCount++;
        results.errors.push(`ID ${id}: Not found or not pending`);
      }
    } catch (err) {
      results.failCount++;
      results.errors.push(`ID ${id}: ${err.message}`);
    }
  }

  res.status(200).json({ success: true, message: "Bulk approval complete", results });
});

// @desc    Force reverse a cleared transaction
// @route   POST /api/admin/finance/transactions/:id/force-reverse
// @access  Private/SuperAdmin
const forceReverseTransaction = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;
  const { reason } = req.body;

  const transaction = await WalletTransaction.findById(id);
  if (!transaction) return res.status(404).json({ message: "Transaction not found" });

  if (transaction.type !== "sale" || transaction.status !== "cleared") {
    return res.status(400).json({ message: "Can only reverse cleared sale transactions" });
  }

  const wallet = await Wallet.findById(transaction.walletId);
  if (!wallet) return res.status(404).json({ message: "Wallet not found" });

  // Reverse logic
  wallet.balance -= transaction.netAmount; // This could go negative, which is correct for a chargeback
  wallet.totalEarned -= transaction.netAmount;
  await wallet.save();

  transaction.status = "cancelled";
  transaction.description += ` | FORCE REVERSED: ${reason}`;
  await transaction.save();

  // Create adjustment transaction for ledger history
  await WalletTransaction.create({
    walletId: wallet._id,
    type: "adjustment",
    amount: -transaction.netAmount,
    netAmount: -transaction.netAmount,
    referenceId: transaction.referenceId,
    description: `Force reversal of tx ${transaction._id}: ${reason}`,
    status: "completed",
    balanceAfter: wallet.balance,
  });

  res.status(200).json({ success: true, message: "Transaction reversed successfully" });
});

module.exports = {
  getFinanceSummary,
  getWithdrawalRequests,
  getLedger,
  approveWithdrawal,
  rejectWithdrawal,
  bulkApproveWithdrawals,
  forceReverseTransaction
};
