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
    const wallet = await Wallet.findOne({ vendor: currentRequest.vendor }).session(session);
    if (!wallet) {
      throw new Error("Vendor wallet not found");
    }

    if (wallet.availableBalance < currentRequest.amount) {
      throw new Error("Insufficient available balance for withdrawal");
    }

    // 3. Deduct from available balance
    wallet.availableBalance -= currentRequest.amount;
    wallet.lastWithdrawalAt = new Date();
    await wallet.save({ session });

    // 4. Create debit_withdrawal WalletTransaction
    await WalletTransaction.create(
      [
        {
          walletId: wallet._id,
          vendor: currentRequest.vendor,
          withdrawalRequest: currentRequest._id,
          type: "debit_withdrawal",
          amount: -currentRequest.amount,
          fee: currentRequest.fee || 0,
          netAmount: -currentRequest.netAmount,
          referenceId: currentRequest.requestId || currentRequest._id.toString(),
          reference: `WITHDRAWAL_${currentRequest._id}`,
          description: `Withdrawal request ${currentRequest.requestId || ""}`,
          status: "pending",
          balanceAfter: wallet.availableBalance, // Snapshot new balance
        },
      ],
      { session }
    );

    // 5. Initiate Paystack Transfer (We can do this inside the try-catch, but network calls inside transactions are risky. 
    // However, if the API call fails, the transaction is aborted. 
    // The reference must be strictly unique to avoid double-payouts in Paystack.
    const paystackTransferRef = `PAYOUT_${currentRequest._id}_${Date.now()}`;
    
    const recipientCode = currentRequest.bankDetailsSnapshot?.recipientCode || currentRequest.bankAccountDetails?.recipientCode;
    if (!recipientCode) {
        // We could theoretically resolve and create it here, but it should exist
        throw new Error("No Paystack recipient code found for this withdrawal");
    }

    let transferResult;
    try {
      transferResult = await initiateTransfer(
        currentRequest.amount,
        recipientCode,
        paystackTransferRef,
        "Withdrawal Payout"
      );
    } catch (paystackError) {
      throw new Error(`Paystack transfer failed: ${paystackError.message}`);
    }

    // 6. Update request status
    currentRequest.status = "processing";
    currentRequest.paystackTransferCode = transferResult.transfer_code;
    currentRequest.paystackTransferId = transferResult.id;
    currentRequest.reference = paystackTransferRef;
    
    if (admin) {
        currentRequest.approvedBy = admin._id;
        currentRequest.processedBy = admin._id; // Legacy
    }
    currentRequest.approvedAt = new Date();
    currentRequest.processedAt = new Date(); // Legacy
    
    await currentRequest.save({ session });

    // 7. Audit log
    await AuditLog.create(
      [
        {
          action: "withdrawal_approved",
          entity: "WithdrawalRequest",
          entityId: currentRequest._id,
          performedBy: admin ? { type: "admin", id: admin._id, name: admin.name } : { type: "system", id: "cron", name: "System Cron" },
          description: `Withdrawal of ₦${currentRequest.amount} approved and initiated via Paystack.`,
          ipAddress: req ? req.ip : "system",
        },
      ],
      { session }
    );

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
