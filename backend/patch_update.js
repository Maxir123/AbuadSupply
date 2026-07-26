const fs = require('fs');
let code = fs.readFileSync('c:/projects/AbuadSupply/backend/controllers/orderController.js', 'utf8');

const oldDeliveredLogic = `
    // Process wallet if delivered
    if (status === 'delivered' && previousStatus !== 'delivered') {
      const { Wallet } = require('../models/walletModel');
      let wallet = await Wallet.findOne({ vendor: vendorId });
      if (!wallet) wallet = await Wallet.create({ vendor: vendorId });
      
      const earned = subOrder.vendorEarnedAmount || 0;
      const commission = subOrder.commissionAmount || 0;
      wallet.pendingBalance += earned;
      wallet.totalRevenue += earned;
      wallet.totalCommissionDeducted += commission;
      await wallet.save();

      const WalletTransaction = require("../models/walletTransactionModel");
      await WalletTransaction.create({
        walletId: wallet._id,
        type: "order_credit",
        amount: earned,
        fee: commission,
        netAmount: earned,
        referenceId: order._id.toString(),
        description: \`Earnings credited for delivered suborder \${subOrder._id}\`,
        status: "pending",
      });
    }
`;

const newDeliveredLogic = `
    // Process wallet if delivered
    if (status === 'delivered' && previousStatus !== 'delivered') {
      const { Wallet } = require('../models/walletModel');
      let wallet = await Wallet.findOne({ vendor: vendorId });
      if (!wallet) wallet = await Wallet.create({ vendor: vendorId });
      
      const earned = subOrder.vendorEarnedAmount || 0;
      const commission = subOrder.commissionAmount || 0;
      
      // DECREASE pendingBalance so it moves to availableBalance!
      // (Since we added it to pendingBalance and totalRevenue at order creation)
      wallet.pendingBalance -= earned;
      await wallet.save();

      const WalletTransaction = require("../models/walletTransactionModel");
      await WalletTransaction.create({
        walletId: wallet._id,
        type: "order_credit",
        amount: earned,
        fee: commission,
        netAmount: earned,
        referenceId: order._id.toString(),
        description: \`Earnings cleared for delivered suborder \${subOrder._id}\`,
        status: "cleared",
      });
    }

    // Process wallet if cancelled and it wasn't delivered before
    if (status === 'cancelled' && previousStatus !== 'delivered') {
      const { Wallet } = require('../models/walletModel');
      let wallet = await Wallet.findOne({ vendor: vendorId });
      if (wallet) {
        const earned = subOrder.vendorEarnedAmount || 0;
        const commission = subOrder.commissionAmount || 0;
        // Revert both pendingBalance and totalRevenue
        wallet.pendingBalance -= earned;
        wallet.totalRevenue -= earned;
        wallet.totalCommissionDeducted -= commission;
        await wallet.save();
      }
    }
`;

code = code.replace(oldDeliveredLogic.trim(), newDeliveredLogic.trim());

fs.writeFileSync('c:/projects/AbuadSupply/backend/controllers/orderController.js', code);
console.log('Patched updateOrderStatus successfully');
