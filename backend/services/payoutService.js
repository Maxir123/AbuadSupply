const mongoose = require("mongoose");
const Wallet = require("../models/walletModel");
const WalletTransaction = require("../models/walletTransactionModel");
const WithdrawalRequest = require("../models/withdrawalRequestModel");
const AuditLog = require("../models/auditLogModel");
const Vendor = require("../models/vendorModel");
const { initiateTransfer } = require("./paystackBankService");

/**
 * Shared utility function to approve a withdrawal and execute the wallet transaction.
 * Runs inside a MongoDB session to prevent race conditions.
 * @param {Object} request - The populated WithdrawalRequest document
 * @param {Object} admin - The Admin document (if manual approval) or null if automated
 * @param {Object} req - The Express request object for IP tracking (optional)
 * @returns {Object} The updated withdrawal request
 */
exports.approveWithdrawalCore = async (request, admin, req) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    // 1. Reload the request inside the transaction to ensure it's still pending
    const currentRequest = await WithdrawalRequest.findById(request._id).session(session);
    if (!currentRequest) {
      throw new Error("Withdrawal request not found");
    }
    if (currentRequest.status !== "pending") {
      throw new Error(`Withdrawal request is already ${currentRequest.status}. Conflict detected.`);
    }

    // 2. Reload the wallet inside the transaction
    const wallet = await Wallet.findOne({ vendor: currentRequest.vendorId }).session(session);
    if (!wallet) {
      throw new Error("Vendor wallet not found");
    }

    if (wallet.availableBalance < currentRequest.amount) {
      throw new Error("Insufficient available balance for withdrawal");
    }

    // 3. Deduct from available balance by increasing totalWithdrawn
    wallet.totalWithdrawn += currentRequest.amount;
    wallet.lastTransactionAt = new Date();
    await wallet.save({ session });

    // 4. Create payout transaction
    // Find the original pending transaction from the request and update it
    const existingTx = await WalletTransaction.findOne({ 
      walletId: wallet._id, 
      referenceId: currentRequest._id.toString(),
      type: "withdrawal_requested" 
    }).session(session);

    if (existingTx) {
      existingTx.status = "processing";
      existingTx.balanceAfter = wallet.availableBalance;
      await existingTx.save({ session });
    } else {
      // Fallback if not found (e.g. legacy request)
      await WalletTransaction.create(
        [{
          walletId: wallet._id,
          type: "withdrawal_paid", // will be completed in webhook
          amount: -currentRequest.amount,
          fee: currentRequest.fee || 0,
          netAmount: -currentRequest.netAmount,
          referenceId: currentRequest._id.toString(),
          description: `Withdrawal request approved`,
          status: "processing",
          balanceAfter: wallet.availableBalance, // Snapshot new balance
        }],
        { session }
      );
    }

    const paystackTransferRef = `MANUAL_PAYOUT_${currentRequest._id}_${Date.now()}`;

    // 6. Update request status to paid immediately for manual payout
    currentRequest.status = "paid";
    currentRequest.paystackTransferId = paystackTransferRef;
    currentRequest.adminNotes = "Approved manually";
    currentRequest.processedBy = admin?._id;
    currentRequest.processedAt = new Date();
    await currentRequest.save({ session });

    // 7. If existingTx, mark it completed immediately
    if (existingTx) {
      existingTx.status = "completed";
      await existingTx.save({ session });
    } else {
      // Find the fallback transaction we just created
      const newTx = await WalletTransaction.findOne({
        walletId: wallet._id,
        referenceId: currentRequest._id.toString(),
        type: "withdrawal_paid"
      }).session(session);
      if (newTx) {
        newTx.status = "completed";
        await newTx.save({ session });
      }
    }

    // 8. Add Audit Log
    if (admin) {
      await AuditLog.create(
        [{
          action: "withdrawal_approved_manual",
          entity: "Withdrawal",
          entityId: currentRequest._id,
          performedBy: admin._id,
          performedByModel: "Admin",
          details: `Manual payout approved for vendor ${currentRequest.vendorId}. Ref: ${paystackTransferRef}`
        }],
        { session }
      );
    }

    // Commit transaction
    await session.commitTransaction();
    session.endSession();

    return currentRequest;
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    throw error;
  }
};
