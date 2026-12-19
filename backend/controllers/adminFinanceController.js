const expressAsyncHandler = require("express-async-handler");
const Wallet = require("../models/walletModel");
const WalletTransaction = require("../models/walletTransactionModel");
const WithdrawalRequest = require("../models/withdrawalRequestModel");
const { logAuditSafe } = require("../core/audit");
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
    totalPendingPayouts += w.availableBalance + w.pendingBalance;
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
  if (status && status !== 'all') query.status = status;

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
  const { limit = 100, page = 1, type } = req.query;
  
  const query = {};
  if (type && type !== 'all') query.type = type;

  const transactions = await WalletTransaction.find(query)
    .populate("walletId")
    .sort({ createdAt: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);

  const count = await WalletTransaction.countDocuments(query);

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
  const payoutService = require("../services/payoutService");
  
  const request = await WithdrawalRequest.findById(id);
  if (!request) return res.status(404).json({ message: "Withdrawal not found" });
  if (request.status !== "pending") {
    return res.status(400).json({ message: "Withdrawal is not pending" });
  }

  try {
    const updatedRequest = await payoutService.approveWithdrawalCore(request, req.admin, req);
    res.status(200).json({ success: true, message: "Transfer initiated successfully", data: updatedRequest });
  } catch (error) {
    console.error("Transfer error:", error);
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
  const transaction = await WalletTransaction.findOne({ referenceId: request._id.toString(), type: "withdrawal_requested" });
  if (transaction) {
    transaction.status = "failed";
    await transaction.save();
  }

  await logAuditSafe({
    action: "admin_withdrawal_rejected",
    entity: "Withdrawal",
    entityId: request._id,
    performedBy: req.admin,
    req,
    description: `Rejected withdrawal ${request._id}. Reason: ${reason || "none"}`,
  });

  res.status(200).json({ success: true, message: "Withdrawal rejected" });
});

// @desc    Bulk approve withdrawals
// @route   POST /api/admin/finance/withdrawals/bulk-approve
// @access  Private/Admin
const bulkApproveWithdrawals = expressAsyncHandler(async (req, res) => {
  const { ids } = req.body;
  const payoutService = require("../services/payoutService");

  if (!ids || !Array.isArray(ids)) {
    return res.status(400).json({ message: "Provide an array of IDs" });
  }

  const results = { successCount: 0, failCount: 0, errors: [] };

  for (const id of ids) {
    try {
      const request = await WithdrawalRequest.findById(id);
      if (request && request.status === "pending") {
        await payoutService.approveWithdrawalCore(request, req.admin, req);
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

  if (transaction.status !== "cleared" && transaction.status !== "completed") {
    return res.status(400).json({ message: "Can only reverse cleared/completed transactions" });
  }

  const wallet = await Wallet.findById(transaction.walletId);
  if (!wallet) return res.status(404).json({ message: "Wallet not found" });

  // Reverse logic using new accounting fields
  wallet.refundClawbacks += transaction.netAmount; 
  await wallet.save();

  transaction.status = "failed"; // 'cancelled' might not be in enum depending on schema, let's use refund
  transaction.description += ` | FORCE REVERSED: ${reason}`;
  await transaction.save();

  // Create adjustment transaction for ledger history
  await WalletTransaction.create({
    walletId: wallet._id,
    type: "reconciliation_adjustment",
    amount: -transaction.netAmount,
    netAmount: -transaction.netAmount,
    referenceId: transaction.referenceId,
    description: `Force reversal of tx ${transaction._id}: ${reason}`,
    status: "completed",
    balanceAfter: wallet.availableBalance,
  });

  await logAuditSafe({
    action: "admin_force_reverse_transaction",
    entity: "WalletTransaction",
    entityId: transaction._id,
    performedBy: req.admin,
    req,
    description: `Force reversed tx ${transaction._id} (${transaction.netAmount} kobo): ${reason || "no reason"}`,
  });

  res.status(200).json({ success: true, message: "Transaction reversed successfully" });
});

// @desc    One-time backfill: credit wallets for all existing paid orders
// @route   POST /api/admin/finance/backfill-wallets
// @access  Private/Admin
const backfillWallets = expressAsyncHandler(async (req, res) => {
  const VendorSubscription = require('../models/vendorSubscriptionModel');

  const COMMISSION_RATES = { premium: 0.01, business: 0.02, growth: 0.03, starter: 0.04, free: 0.05 };

  const orders = await Order.find({
    $or: [
      { paymentStatus: 'paid' },
      { isPaid: true },
      { parentStatus: { $in: ['paid', 'in_fulfillment', 'partially_delivered', 'completed'] } },
    ]
  }).lean();

  let processed = 0, skipped = 0;
  const results = [];

  for (const order of orders) {
    if (!order.subOrders || order.subOrders.length === 0) { skipped++; continue; }

    for (const sub of order.subOrders) {
      const vendorId = sub.vendorId;
      const subtotal = sub.subtotal || 0;
      if (!vendorId || subtotal === 0) { skipped++; continue; }

      const isCancelled = ['cancelled', 'refunded', 'returned'].includes(sub.status);
      if (isCancelled) { skipped++; continue; }

      // Commission rate
      let commissionRate = 0.05;
      try {
        const vendorSub = await VendorSubscription.findOne({ vendor: vendorId, status: 'active' }).lean();
        if (vendorSub && COMMISSION_RATES[vendorSub.planSlug]) {
          commissionRate = COMMISSION_RATES[vendorSub.planSlug];
        }
      } catch (e) { /* default */ }

      const commissionAmount   = Math.round(subtotal * commissionRate);
      const vendorEarnedAmount = subtotal - commissionAmount;
      const isDelivered        = ['delivered', 'completed'].includes(sub.status);

      let wallet = await Wallet.findOne({ vendor: vendorId });
      if (!wallet) wallet = await Wallet.create({ vendor: vendorId });

      // Idempotency: skip if already processed
      const existing = await WalletTransaction.findOne({
        walletId: wallet._id,
        referenceId: order._id.toString(),
        type: { $in: ['order_credit', 'escrow_release'] },
      });
      if (existing) { skipped++; continue; }

      // Credit totalRevenue always
      wallet.totalRevenue            += vendorEarnedAmount;
      wallet.totalCommissionDeducted += commissionAmount;

      if (isDelivered) {
        // Already delivered — goes to availableBalance (don't add to pendingBalance)
        wallet.lastTransactionAt = new Date();
        await wallet.save();
        await WalletTransaction.create({
          walletId: wallet._id, type: 'escrow_release',
          amount: vendorEarnedAmount, fee: commissionAmount, netAmount: vendorEarnedAmount,
          referenceId: order._id.toString(),
          description: `[BACKFILL] Delivered order #${order.orderNumber || order._id}`,
          status: 'cleared', balanceAfter: wallet.availableBalance,
          metadata: { backfill: true },
        });
      } else {
        // Not yet delivered — sits in pendingBalance (escrow)
        wallet.pendingBalance    += vendorEarnedAmount;
        wallet.lastTransactionAt  = new Date();
        await wallet.save();
        await WalletTransaction.create({
          walletId: wallet._id, type: 'order_credit',
          amount: vendorEarnedAmount, fee: commissionAmount, netAmount: vendorEarnedAmount,
          referenceId: order._id.toString(),
          description: `[BACKFILL] Escrow held for order #${order.orderNumber || order._id}`,
          status: 'pending', balanceAfter: wallet.availableBalance,
          metadata: { backfill: true },
        });
      }

      results.push({ vendorId, orderId: order._id, earned: vendorEarnedAmount, isDelivered });
      processed++;
    }
  }

  // Final wallet state
  const wallets = await Wallet.find({}).lean();
  const walletSummary = wallets.map(w => ({
    vendorId: w.vendor,
    totalRevenue: w.totalRevenue,
    pendingBalance: w.pendingBalance,
    availableBalance: w.availableBalance,
  }));

  res.status(200).json({
    success: true,
    message: `Backfill complete. Processed: ${processed}, Skipped: ${skipped}`,
    processed,
    skipped,
    walletSummary,
  });
});

module.exports = {
  getFinanceSummary,
  getWithdrawalRequests,
  getLedger,
  approveWithdrawal,
  rejectWithdrawal,
  bulkApproveWithdrawals,
  forceReverseTransaction,
  backfillWallets,
};
