const cron = require('node-cron');
const Order = require('../models/orderModel');
const Wallet = require('../models/walletModel');
const WalletTransaction = require('../models/walletTransactionModel');
const WithdrawalRequest = require('../models/withdrawalRequestModel');
const Vendor = require('../models/vendorModel');
const SiteSetting = require('../models/siteSettingModel');

const DEFAULT_PENDING_HOLD_DAYS = 1; // 24h fallback
const DEFAULT_MIN_WITHDRAWAL_KOBO = 200000; // N2,000

const startPayoutJobs = () => {
  // 1. Release Job: Runs every hour
  cron.schedule('0 * * * *', async () => {
    console.log('Running Hourly Wallet Release Job...');
    try {
      const settings = await SiteSetting.findOne().select('walletSettings').lean();
      const holdDays = Number(settings?.walletSettings?.pendingHoldDays ?? DEFAULT_PENDING_HOLD_DAYS);
      const releaseBefore = new Date(Date.now() - Math.max(0, holdDays) * 24 * 60 * 60 * 1000);

      const ordersToClear = await Order.find({
        status: 'delivered',
        deliveredAt: { $lte: releaseBefore },
        'commission.payoutStatus': 'pending',
      });

      for (const order of ordersToClear) {
        const transactions = await WalletTransaction.find({
          referenceId: order._id.toString(),
          type: 'order_credit',
          status: 'pending',
        });

        for (const tx of transactions) {
          const wallet = await Wallet.findById(tx.walletId);
          if (!wallet) continue;

          // Guard against double-decrement if orderController already released escrow at delivery
          const alreadyReleased = await WalletTransaction.exists({
            walletId: wallet._id,
            type: 'escrow_release',
            referenceId: order._id.toString(),
          });

          if (!alreadyReleased && wallet.pendingBalance >= tx.netAmount) {
            wallet.pendingBalance = Math.max(0, wallet.pendingBalance - tx.netAmount);
            await wallet.save();

            await WalletTransaction.create({
              walletId: wallet._id,
              type: 'escrow_release',
              amount: tx.netAmount,
              fee: tx.fee || 0,
              netAmount: tx.netAmount,
              referenceId: order._id.toString(),
              description: `Escrow released after hold window (Order #${order.orderNumber || order._id})`,
              status: 'cleared',
              balanceAfter: wallet.availableBalance,
            });
          }

          tx.status = 'completed';
          tx.balanceAfter = wallet.availableBalance;
          await tx.save();
        }

        order.commission.payoutStatus = 'cleared';
        order.escrow.status = 'released';
        order.escrow.releasedToVendor = true;
        order.escrow.releaseDate = new Date();
        await order.save();

        console.log(`Cleared payout for Order #${order.orderNumber || order._id}`);
      }
    } catch (error) {
      console.error('Error in Hourly Release Job:', error);
    }
  });

  // 2. Weekly Payout Batch Job: Runs every Friday at 12:00 AM (00:00)
  cron.schedule('0 0 * * 5', async () => {
    console.log('Running Weekly Payout Batch Job...');
    try {
      const settings = await SiteSetting.findOne().select('walletSettings').lean();
      if (settings?.walletSettings?.payoutEnabled === false) return;
      const minWithdrawalKobo = Number(settings?.walletSettings?.minWithdrawalAmount ?? DEFAULT_MIN_WITHDRAWAL_KOBO);

      const wallets = await Wallet.find({ availableBalance: { $gte: minWithdrawalKobo } });

      for (const wallet of wallets) {
        const vendor = await Vendor.findById(wallet.vendor);
        if (!vendor || !vendor.vendorBankInfo?.bankAccountNumber) continue;

        const existingPending = await WithdrawalRequest.exists({
          vendorId: vendor._id,
          status: { $in: ['pending', 'approved', 'processing'] },
        });
        if (existingPending) continue;

        const amountKobo = Math.round(wallet.availableBalance);
        const withdrawal = await WithdrawalRequest.create({
          vendorId: vendor._id,
          amount: amountKobo,
          netAmount: amountKobo,
          bankAccountDetails: {
            accountName: vendor.vendorBankInfo.accountHolderName,
            bankName: vendor.vendorBankInfo.bankName,
            accountNumber: vendor.vendorBankInfo.bankAccountNumber,
            recipientCode: vendor.vendorBankInfo.recipientCode,
          },
          status: 'pending',
          reference: `WD-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
        });

        console.log(`Auto-generated pending withdrawal for Vendor ${vendor.name} - AmountKobo: ${withdrawal.amount}`);
      }
    } catch (error) {
      console.error('Error in Weekly Payout Batch Job:', error);
    }
  });
};

module.exports = startPayoutJobs;
