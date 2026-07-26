const Wallet = require("../models/walletModel");
const WalletTransaction = require("../models/walletTransactionModel");
const VendorSubscription = require("../models/vendorSubscriptionModel");

/**
 * Called when an order is paid (via Paystack webhook OR COD placed).
 * Calculates commission per sub-order and credits each vendor's
 * Wallet with pendingBalance (escrow) + totalRevenue.
 *
 * @param {Object} order - The populated Order mongoose document
 */
exports.processOrderPaymentCommission = async (order) => {
  try {
    if (order.subOrders && order.subOrders.length > 0) {
      let totalCommissionAmount = 0;
      let totalVendorEarned = 0;

      for (const sub of order.subOrders) {
        const vendorId = sub.vendorId;
        const subtotal = sub.subtotal || 0;

        // ── Commission rate (lower for higher-tier subscribers) ──────────
        let commissionRate = 0.05; // Base 5%
        try {
          const vendorSub = await VendorSubscription.findOne({
            vendor: vendorId,
            status: "active",
          }).populate("plan");
          if (vendorSub && vendorSub.plan && vendorSub.plan.commissionReduction) {
            const reduction = vendorSub.plan.commissionReduction / 100;
            commissionRate = Math.max(0, commissionRate - reduction);
          }
        } catch (err) {
          console.error(`[commissionService] Subscription fetch error for vendor ${vendorId}:`, err.message);
        }

        const commissionAmount = Math.round(subtotal * commissionRate);
        const vendorEarnedAmount = subtotal - commissionAmount;

        // ── Persist amounts back onto the sub-order ──────────────────────
        sub.commissionAmount = commissionAmount;
        sub.vendorEarnedAmount = vendorEarnedAmount;

        totalCommissionAmount += commissionAmount;
        totalVendorEarned += vendorEarnedAmount;

        // ── Credit vendor wallet (escrow / pending) ──────────────────────
        if (vendorEarnedAmount > 0) {
          let wallet = await Wallet.findOne({ vendor: vendorId });
          if (!wallet) {
            wallet = await Wallet.create({ vendor: vendorId });
          }

          wallet.pendingBalance          += vendorEarnedAmount; // funds in escrow
          wallet.totalRevenue            += vendorEarnedAmount; // gross net earnings
          wallet.totalCommissionDeducted += commissionAmount;
          wallet.lastTransactionAt        = new Date();
          await wallet.save();

          // Ledger entry — status "pending" = funds are in escrow
          await WalletTransaction.create({
            walletId:    wallet._id,
            type:        "order_credit",
            amount:      vendorEarnedAmount,
            fee:         commissionAmount,
            netAmount:   vendorEarnedAmount,
            referenceId: order._id.toString(),
            description: `Escrow: earnings held for sub-order in order #${order.orderNumber || order._id}`,
            status:      "pending",
            balanceAfter: wallet.availableBalance,
            metadata: {
              subOrderId: sub._id,
              commissionRate,
            },
          });

          console.log(
            `[commissionService] Vendor ${vendorId} credited ₦${vendorEarnedAmount} (escrow). Commission: ₦${commissionAmount}`
          );
        }
      }

      // ── Update root order commission summary ─────────────────────────
      order.commission = {
        marketplaceFee:    totalCommissionAmount,
        commissionRate:    0, // variable per vendor
        commissionAmount:  totalCommissionAmount,
        vendorEarnedAmount: totalVendorEarned,
        vendorPayout:       totalVendorEarned,
        payoutStatus:       "pending",
      };
      await order.save();

    } else {
      // ── Legacy single-vendor fallback ────────────────────────────────
      const vendorId = order.vendorId || order.items?.[0]?.vendorId;
      if (!vendorId) return;

      let commissionRate = 0.05;
      try {
        const vendorSub = await VendorSubscription.findOne({
          vendor: vendorId,
          status: "active",
        }).populate("plan");
        if (vendorSub && vendorSub.plan && vendorSub.plan.commissionReduction) {
          const reduction = vendorSub.plan.commissionReduction / 100;
          commissionRate = Math.max(0, commissionRate - reduction);
        }
      } catch (err) {
        console.error(`[commissionService] Subscription fetch error:`, err.message);
      }

      const subtotal = order.subtotal || 0;
      const commissionAmount  = Math.round(subtotal * commissionRate);
      const vendorEarnedAmount = subtotal - commissionAmount;

      order.commission = {
        marketplaceFee:    commissionAmount,
        commissionRate,
        commissionAmount,
        vendorEarnedAmount,
        vendorPayout:  vendorEarnedAmount,
        payoutStatus:  "pending",
      };
      await order.save();

      if (vendorEarnedAmount > 0) {
        let wallet = await Wallet.findOne({ vendor: vendorId });
        if (!wallet) wallet = await Wallet.create({ vendor: vendorId });

        wallet.pendingBalance          += vendorEarnedAmount;
        wallet.totalRevenue            += vendorEarnedAmount;
        wallet.totalCommissionDeducted += commissionAmount;
        wallet.lastTransactionAt        = new Date();
        await wallet.save();

        await WalletTransaction.create({
          walletId:    wallet._id,
          type:        "order_credit",
          amount:      vendorEarnedAmount,
          fee:         commissionAmount,
          netAmount:   vendorEarnedAmount,
          referenceId: order._id.toString(),
          description: `Escrow: earnings held for order #${order.orderNumber || order._id}`,
          status:      "pending",
          balanceAfter: wallet.availableBalance,
          metadata:    { commissionRate },
        });
      }
    }
  } catch (error) {
    console.error("[commissionService] Error processing commission:", error);
    // Non-fatal — do not rethrow so webhook still responds 200
  }
};
