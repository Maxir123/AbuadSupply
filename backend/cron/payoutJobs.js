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
        // Iterate through transactions associated with this order
        const transactions = await WalletTransaction.find({
          referenceId: order.orderNumber || order._id.toString(),
          status: 'pending',
        });

        for (const tx of transactions) {
          const wallet = await Wallet.findById(tx.walletId);
          if (wallet && wallet.pendingBalance >= tx.netAmount) {
            wallet.pendingBalance -= tx.netAmount;
            wallet.balance += tx.netAmount;
            wallet.totalEarned += tx.netAmount;
            await wallet.save();

            tx.status = 'cleared';
            tx.balanceAfter = wallet.balance;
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
      const wallets = await Wallet.find({ balance: { $gt: 0 } });
      
      for (const wallet of wallets) {
        const vendor = await Vendor.findById(wallet.vendor);
        if (!vendor || !vendor.vendorBankInfo) continue;

        // Auto-generate withdrawal request
        const withdrawal = await WithdrawalRequest.create({
          vendorId: vendor._id,
          amount: wallet.balance,
          netAmount: wallet.balance, // Fee is 0 for now
          bankAccountDetails: {
            accountName: vendor.vendorBankInfo.accountHolderName,
            bankName: vendor.vendorBankInfo.bankName,
            accountNumber: vendor.vendorBankInfo.bankAccountNumber,
            recipientCode: vendor.vendorBankInfo.recipientCode,
          },
          status: 'pending',
          reference: `WD-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        });

        // Create a transaction to reflect the withdrawal
        await WalletTransaction.create({
          walletId: wallet._id,
          type: 'withdrawal',
          amount: -wallet.balance,
          netAmount: wallet.balance,
          referenceId: withdrawal._id.toString(),
          description: 'Auto-generated weekly payout',
          status: 'pending',
          balanceAfter: 0,
        });

        // Deduct from available balance immediately
        wallet.totalWithdrawn += wallet.balance;
        wallet.balance = 0;
        await wallet.save();

        console.log(`Auto-generated withdrawal for Vendor ${vendor.name} - Amount: ${withdrawal.amount}`);
      }
    } catch (error) {
      console.error('Error in Weekly Payout Batch Job:', error);
    }
  });
};

module.exports = startPayoutJobs;
