const cron = require('node-cron');
const Order = require('../models/orderModel');
const Wallet = require('../models/walletModel');
const WalletTransaction = require('../models/walletTransactionModel');
const WithdrawalRequest = require('../models/withdrawalRequestModel');
const Vendor = require('../models/vendorModel');

const startPayoutJobs = () => {
  // 1. Release Job: Runs every hour
  cron.schedule('0 * * * *', async () => {
    console.log('Running Hourly Wallet Release Job...');
    try {
      const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      
      const ordersToClear = await Order.find({
        status: 'delivered',
        deliveredAt: { $lte: twentyFourHoursAgo },
        'commission.payoutStatus': 'pending',
      });

      for (const order of ordersToClear) {
        // Iterate through pending order_credit transactions associated with this order
        const transactions = await WalletTransaction.find({
          referenceId: order._id.toString(),
          type: 'order_credit',
          status: 'pending',
        });

        for (const tx of transactions) {
          const wallet = await Wallet.findById(tx.walletId);
          if (wallet && wallet.pendingBalance >= tx.netAmount) {
            wallet.pendingBalance -= tx.netAmount;
            // availableBalance will naturally increase because pendingBalance decreases?
            // Actually availableBalance = totalRevenue - totalWithdrawn - refundClawbacks
            // It was already increased when totalRevenue increased on delivery.
            // Wait, if it was already increased on delivery, they could withdraw it immediately!
            // Let's check walletModel pre-save hook.
            await wallet.save();

            tx.status = 'completed';
            tx.balanceAfter = wallet.availableBalance;
            await tx.save();
          }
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
      const wallets = await Wallet.find();
      
      for (const wallet of wallets) {
        if (wallet.availableBalance <= 0) continue;

        const vendor = await Vendor.findById(wallet.vendor);
        if (!vendor || !vendor.vendorBankInfo) continue;

        // Auto-generate withdrawal request (pending)
        const withdrawal = await WithdrawalRequest.create({
          vendorId: vendor._id,
          amount: wallet.availableBalance,
          netAmount: wallet.availableBalance, 
          bankAccountDetails: {
            accountName: vendor.vendorBankInfo.accountHolderName,
            bankName: vendor.vendorBankInfo.bankName,
            accountNumber: vendor.vendorBankInfo.bankAccountNumber,
            recipientCode: vendor.vendorBankInfo.recipientCode,
          },
          status: 'pending',
          reference: `WD-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        });

        console.log(`Auto-generated pending withdrawal for Vendor ${vendor.name} - Amount: ${withdrawal.amount}`);
      }
    } catch (error) {
      console.error('Error in Weekly Payout Batch Job:', error);
    }
  });
};

module.exports = startPayoutJobs;
