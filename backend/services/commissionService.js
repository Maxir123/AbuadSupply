const Wallet = require('../models/walletModel');
const WalletTransaction = require('../models/walletTransactionModel');
const VendorSubscription = require('../models/vendorSubscriptionModel');
const { formatNairaFromKobo } = require('../core/money');

/**
 * Called when an order is paid (via Paystack webhook OR COD placed).
 * Calculates commission per sub-order in integer kobo and credits each vendor's
 * Wallet with pendingBalance (escrow) + totalRevenue idempotently.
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
        const subtotal = Math.round(Number(sub.subtotal || 0));

        let commissionRate = 0.05; // Base 5%
        try {
          const vendorSub = await VendorSubscription.findOne({
            vendor: vendorId,
            status: 'active',
          }).populate('plan');
          if (vendorSub?.plan?.commissionReduction) {
            const reduction = vendorSub.plan.commissionReduction / 100;
            commissionRate = Math.max(0, commissionRate - reduction);
          }
        } catch (err) {
          console.error(`[commissionService] Subscription fetch error for vendor ${vendorId}:`, err.message);
        }

        const commissionAmount = Math.round(subtotal * commissionRate);
        const vendorEarnedAmount = Math.max(0, subtotal - commissionAmount);

        sub.commissionAmount = commissionAmount;
        sub.vendorEarnedAmount = vendorEarnedAmount;

        totalCommissionAmount += commissionAmount;
        totalVendorEarned += vendorEarnedAmount;

        if (vendorEarnedAmount > 0) {
          let wallet = await Wallet.findOne({ vendor: vendorId });
          if (!wallet) {
            wallet = await Wallet.create({ vendor: vendorId });
          }

          // Idempotency guard per wallet + order + subOrder
          const existingTx = await WalletTransaction.findOne({
            walletId: wallet._id,
            type: 'order_credit',
            referenceId: order._id.toString(),
            'metadata.subOrderId': sub._id,
          }).lean();

          if (existingTx) {
            continue;
          }

          wallet.pendingBalance += vendorEarnedAmount;
          wallet.totalRevenue += vendorEarnedAmount;
          wallet.totalCommissionDeducted += commissionAmount;
          wallet.lastTransactionAt = new Date();
          await wallet.save();

          await WalletTransaction.create({
            walletId: wallet._id,
            type: 'order_credit',
            amount: vendorEarnedAmount,
            fee: commissionAmount,
            netAmount: vendorEarnedAmount,
            referenceId: order._id.toString(),
            description: `Escrow: earnings held for sub-order in order #${order.orderNumber || order._id}`,
            status: 'pending',
            balanceAfter: wallet.availableBalance,
            metadata: {
              subOrderId: sub._id,
              commissionRate,
            },
          });

          console.log(
            `[commissionService] Vendor ${vendorId} credited ${formatNairaFromKobo(vendorEarnedAmount)} (escrow). Commission: ${formatNairaFromKobo(commissionAmount)}`
          );
        }
      }

      order.commission = {
        marketplaceFee: totalCommissionAmount,
        commissionRate: 0,
        commissionAmount: totalCommissionAmount,
        vendorEarnedAmount: totalVendorEarned,
        vendorPayout: totalVendorEarned,
        payoutStatus: order.commission?.payoutStatus || 'pending',
      };
      await order.save();
    } else {
      const vendorId = order.vendorId || order.items?.[0]?.vendorId;
      if (!vendorId) return;

      let commissionRate = 0.05;
      try {
        const vendorSub = await VendorSubscription.findOne({
          vendor: vendorId,
          status: 'active',
        }).populate('plan');
        if (vendorSub?.plan?.commissionReduction) {
          const reduction = vendorSub.plan.commissionReduction / 100;
          commissionRate = Math.max(0, commissionRate - reduction);
        }
      } catch (err) {
        console.error('[commissionService] Subscription fetch error:', err.message);
      }

      const subtotal = Math.round(Number(order.subtotal || 0));
      const commissionAmount = Math.round(subtotal * commissionRate);
      const vendorEarnedAmount = Math.max(0, subtotal - commissionAmount);

      order.commission = {
        marketplaceFee: commissionAmount,
        commissionRate,
        commissionAmount,
        vendorEarnedAmount,
        vendorPayout: vendorEarnedAmount,
        payoutStatus: order.commission?.payoutStatus || 'pending',
      };
      await order.save();

      if (vendorEarnedAmount > 0) {
        let wallet = await Wallet.findOne({ vendor: vendorId });
        if (!wallet) wallet = await Wallet.create({ vendor: vendorId });

        const existingTx = await WalletTransaction.findOne({
          walletId: wallet._id,
          type: 'order_credit',
          referenceId: order._id.toString(),
        }).lean();

        if (!existingTx) {
          wallet.pendingBalance += vendorEarnedAmount;
          wallet.totalRevenue += vendorEarnedAmount;
          wallet.totalCommissionDeducted += commissionAmount;
          wallet.lastTransactionAt = new Date();
          await wallet.save();

          await WalletTransaction.create({
            walletId: wallet._id,
            type: 'order_credit',
            amount: vendorEarnedAmount,
            fee: commissionAmount,
            netAmount: vendorEarnedAmount,
            referenceId: order._id.toString(),
            description: `Escrow: earnings held for order #${order.orderNumber || order._id}`,
            status: 'pending',
            balanceAfter: wallet.availableBalance,
            metadata: { commissionRate },
          });
        }
      }
    }
  } catch (error) {
    console.error('[commissionService] Error processing commission:', error);
  }
};
