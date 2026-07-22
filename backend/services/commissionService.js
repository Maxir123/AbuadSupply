const Wallet = require("../models/walletModel");
const WalletTransaction = require("../models/walletTransactionModel");
const VendorSubscription = require("../models/vendorSubscriptionModel");

/**
 * Calculates commission and credits pending balance for an order
 * Supports multi-vendor sub-orders.
 * @param {Object} order - The populated Order mongoose document
 */
exports.processOrderPaymentCommission = async (order) => {
  try {
    // Process each sub-order for multi-vendor support
    if (order.subOrders && order.subOrders.length > 0) {
      let totalCommissionAmount = 0;
      let totalVendorEarned = 0;

      for (const sub of order.subOrders) {
        const vendorId = sub.vendorId;
        const subtotal = sub.subtotal;

        // Lookup vendor subscription to apply commission reduction
        let commissionRate = 0.10; // Base 10%
        try {
          const vendorSub = await VendorSubscription.findOne({ vendor: vendorId, status: "active" }).populate("plan");
          if (vendorSub && vendorSub.plan && vendorSub.plan.commissionReduction) {
            const reduction = vendorSub.plan.commissionReduction / 100;
            commissionRate = Math.max(0, commissionRate - reduction);
          }
        } catch (err) {
          console.error(`Error fetching subscription for vendor ${vendorId}:`, err);
        }

        const commissionAmount = Math.round(subtotal * commissionRate);
        const vendorEarnedAmount = subtotal - commissionAmount;

        totalCommissionAmount += commissionAmount;
        totalVendorEarned += vendorEarnedAmount;

        // Find or create wallet
        let wallet = await Wallet.findOne({ vendor: vendorId });
        if (!wallet) {
          wallet = await Wallet.create({ vendor: vendorId });
        }

        // Credit pending balance
        wallet.pendingBalance += vendorEarnedAmount;
        wallet.totalCommissionDeducted += commissionAmount;
        await wallet.save();

        // Create pending wallet transaction
        await WalletTransaction.create({
          walletId: wallet._id,
          type: "sale",
          amount: vendorEarnedAmount,
          fee: commissionAmount,
          netAmount: vendorEarnedAmount,
          referenceId: order.orderNumber || order._id.toString(),
          description: `Pending payout for Order #${order.orderNumber || order._id} (${(commissionRate * 100).toFixed(1)}% commission deducted)`,
          status: "pending",
          balanceAfter: wallet.balance, // Note: balance doesn't increase yet
        });
      }

      // Update root order commission fields for record-keeping
      order.commission = {
        marketplaceFee: totalCommissionAmount,
        commissionRate: 0, // variable per vendor
        commissionAmount: totalCommissionAmount,
        vendorEarnedAmount: totalVendorEarned,
        vendorPayout: totalVendorEarned, // legacy
        payoutStatus: "pending",
      };
      await order.save();
    } else {
      // Legacy single-vendor fallback
      const vendorId = order.vendorId || order.items[0]?.vendorId;
      if (!vendorId) return;

      let commissionRate = 0.10;
      try {
        const vendorSub = await VendorSubscription.findOne({ vendor: vendorId, status: "active" }).populate("plan");
        if (vendorSub && vendorSub.plan && vendorSub.plan.commissionReduction) {
          const reduction = vendorSub.plan.commissionReduction / 100;
          commissionRate = Math.max(0, commissionRate - reduction);
        }
      } catch (err) {
        console.error(`Error fetching subscription for vendor ${vendorId}:`, err);
      }

      const subtotal = order.subtotal;
      const commissionAmount = Math.round(subtotal * commissionRate);
      const vendorEarnedAmount = subtotal - commissionAmount;

      let wallet = await Wallet.findOne({ vendor: vendorId });
      if (!wallet) wallet = await Wallet.create({ vendor: vendorId });

      wallet.pendingBalance += vendorEarnedAmount;
      wallet.totalCommissionDeducted += commissionAmount;
      await wallet.save();

      await WalletTransaction.create({
        walletId: wallet._id,
        type: "sale",
        amount: vendorEarnedAmount,
        fee: commissionAmount,
        netAmount: vendorEarnedAmount,
        referenceId: order.orderNumber || order._id.toString(),
        description: `Pending payout for Order #${order.orderNumber || order._id} (${(commissionRate * 100).toFixed(1)}% commission deducted)`,
        status: "pending",
        balanceAfter: wallet.balance,
      });

      order.commission = {
        marketplaceFee: commissionAmount,
        commissionRate: commissionRate,
        commissionAmount: commissionAmount,
        vendorEarnedAmount: vendorEarnedAmount,
        vendorPayout: vendorEarnedAmount,
        payoutStatus: "pending",
      };
      await order.save();
    }
  } catch (error) {
    console.error("Error processing order payment commission:", error);
  }
};
