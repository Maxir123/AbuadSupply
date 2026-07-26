const fs = require('fs');
let code = fs.readFileSync('c:/projects/AbuadSupply/backend/controllers/orderController.js', 'utf8');

// 1. Add commission calc to createOrder
const createOrderSubOrderLogic = `
    const subOrders = [];
    let grandTotalPrice = 0;

    const VendorSubscription = require("../models/vendorSubscriptionModel");
    
    for (const [vendorId, vendorItems] of vendorOrdersMap) {
      const vendorTotalPrice = vendorItems.reduce(
        (acc, item) => acc + item.price * item.quantity,
        0
      );
      grandTotalPrice += vendorTotalPrice;

      // Calculate commission
      const sub = await VendorSubscription.findOne({ vendor: vendorId, status: "active" });
      const plan = sub ? sub.planSlug : "free";
      let commissionRate = 0.05;
      if (plan === "premium") commissionRate = 0.01;
      else if (plan === "business") commissionRate = 0.02;
      else if (plan === "growth") commissionRate = 0.03;
      else if (plan === "starter") commissionRate = 0.04;
      
      const commissionAmount = vendorTotalPrice * commissionRate;
      const vendorEarnedAmount = vendorTotalPrice - commissionAmount;

      subOrders.push({
        vendorId,
        vendorName: 'Vendor',
        items: vendorItems.map((item) => ({
          productId: item.productId,
          name:      item.name,
          quantity:  item.quantity,
          price:     item.price,
          total:     item.price * item.quantity,
          image:     item.image,
          sku:       item.sku || undefined,
        })),
        subtotal: vendorTotalPrice,
        commissionAmount,
        vendorEarnedAmount,
        status: subOrderStatus,
        statusHistory: [{ status: subOrderStatus, timestamp: new Date(), note: 'Order created' }],
      });
    }
`;

code = code.replace(
/    const subOrders = \[\];[\s\S]*?grandTotalPrice \+= vendorTotalPrice;[\s\S]*?statusHistory: \[\{ status: subOrderStatus, timestamp: new Date\(\), note: 'Order created' \}\],[\s\S]*?\}\],[\s\S]*?\}\);[\s\S]*?\}/, 
createOrderSubOrderLogic.trim()
);

// 2. Add wallet update to createOrder
const walletUpdateLogic = `
    const savedOrder = await newOrder.save();

    // UPDATE VENDOR WALLET(S) AS PENDING
    for (const sub of savedOrder.subOrders) {
      let wallet = await Wallet.findOne({ vendor: sub.vendorId });
      if (!wallet) wallet = await Wallet.create({ vendor: sub.vendorId });
      wallet.pendingBalance += sub.vendorEarnedAmount;
      wallet.totalRevenue += sub.vendorEarnedAmount;
      wallet.totalCommissionDeducted += sub.commissionAmount;
      await wallet.save();
    }
`;
code = code.replace("    const savedOrder = await newOrder.save();", walletUpdateLogic.trim());

// 3. Update updateOrderStatus logic for delivered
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
console.log('Patched orderController.js');
