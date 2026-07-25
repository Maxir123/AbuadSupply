require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
require('colors');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Order = require('../models/orderModel');
const Wallet = require('../models/walletModel');
const WalletTransaction = require('../models/walletTransactionModel');
const Vendor = require('../models/vendorModel');

const migratePayoutLedger = async () => {
  try {
    await connectDB();
    console.log('Connected to MongoDB.');

    // Find orders that are paid
    const paidOrders = await Order.find({ paymentStatus: 'paid' }).populate('subOrders.vendorId');
    console.log(`Found ${paidOrders.length} paid orders to process.`);

    for (const order of paidOrders) {
      if (!order.subOrders || order.subOrders.length === 0) continue;

      const isDelivered = order.status === 'delivered';
      const isReleased = order.escrow?.status === 'released' || order.escrow?.releasedToVendor === true;

      for (const sub of order.subOrders) {
        if (!sub.vendorId) continue;
        const vendorId = sub.vendorId._id || sub.vendorId;
        
        // Ensure wallet exists
        let wallet = await Wallet.findOne({ vendor: vendorId });
        if (!wallet) {
          wallet = await Wallet.create({ vendor: vendorId, balance: 0, pendingBalance: 0, availableBalance: 0, totalEarned: 0, totalWithdrawn: 0 });
          console.log(`Created wallet for vendor ${vendorId}`);
        }

        const vendorAmount = sub.subtotal || 0; // assuming subtotal is what the vendor gets
        const platformCommission = sub.platformCommission || 0;
        const netAmount = sub.vendorNetAmount || (vendorAmount - platformCommission);

        // Update subOrder fields if missing
        if (!sub.payoutStatus) {
            if (isReleased) {
                sub.payoutStatus = 'released';
            } else if (isDelivered) {
                sub.payoutStatus = 'pending_release';
                sub.deliveredAt = order.deliveredAt || new Date();
                sub.payoutReleaseAt = order.escrow?.releaseDate || new Date(sub.deliveredAt.getTime() + 48 * 3600000);
            } else {
                sub.payoutStatus = 'pending_release'; // even if not delivered, it's held
            }
        }
        
        // Ensure transactions exist
        const pendingTxExists = await WalletTransaction.findOne({ order: order._id, vendor: vendorId, type: 'credit_pending' });
        
        if (!pendingTxExists) {
            // Create pending credit
            const pendingTx = await WalletTransaction.create({
                walletId: wallet._id,
                vendor: vendorId,
                order: order._id,
                type: 'credit_pending',
                amount: netAmount,
                netAmount: netAmount,
                reference: `MIGRATE_PENDING_${order._id}_${vendorId}`,
                description: `Payment received for Order #${order.orderNumber || order._id} (Migrated)`,
                status: isReleased ? 'cleared' : 'pending',
                balanceAfter: wallet.availableBalance
            });
            console.log(`Created pending tx for Order ${order._id}`);

            if (isReleased) {
                // If it was released legacy, create a release tx
                const releaseTxExists = await WalletTransaction.findOne({ order: order._id, vendor: vendorId, type: 'release' });
                if (!releaseTxExists) {
                    wallet.availableBalance += netAmount;
                    wallet.balance += netAmount; // legacy sync
                    wallet.totalEarned += netAmount;
                    
                    await WalletTransaction.create({
                        walletId: wallet._id,
                        vendor: vendorId,
                        order: order._id,
                        type: 'release',
                        amount: netAmount,
                        netAmount: netAmount,
                        reference: `MIGRATE_RELEASE_${order._id}_${vendorId}`,
                        description: `Escrow release for Order #${order.orderNumber || order._id} (Migrated)`,
                        status: 'cleared',
                        balanceAfter: wallet.availableBalance
                    });
                    console.log(`Created release tx for Order ${order._id}`);
                }
            } else {
                // Keep it in pending balance
                wallet.pendingBalance += netAmount;
            }
            
            await wallet.save();
        }
      }
      
      await order.save(); // save subOrder payoutStatus updates
    }

    console.log('Migration complete.');
    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
};

migratePayoutLedger();
