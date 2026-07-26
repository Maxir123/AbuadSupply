/**
 * BACKFILL SCRIPT — retroactively credit vendor wallets for all existing paid orders.
 * Run once: node backfill_wallets.js
 */
require('dotenv').config();
const mongoose = require('mongoose');

const MONGO_URI = process.env.MONGO_URI;

// Commission rates by plan slug
const COMMISSION_RATES = {
  premium:  0.01,
  business: 0.02,
  growth:   0.03,
  starter:  0.04,
  free:     0.05,
};

async function main() {
  console.log('Connecting to MongoDB...');
  await mongoose.connect(MONGO_URI);
  console.log('Connected.\n');

  const Order = mongoose.model('Order', require('./models/orderModel').schema);
  const Wallet = require('./models/walletModel');
  const WalletTransaction = require('./models/walletTransactionModel');
  const VendorSubscription = require('./models/vendorSubscriptionModel');

  // Process orders that are paid (both Paystack and COD)
  const orders = await Order.find({
    $or: [
      { paymentStatus: 'paid' },
      { isPaid: true },
      { parentStatus: { $in: ['paid', 'in_fulfillment', 'partially_delivered', 'completed'] } },
    ]
  }).lean();

  console.log(`Found ${orders.length} paid orders to backfill.\n`);

  let totalVendorsCredited = 0;
  let totalEarningsSet = 0;

  for (const order of orders) {
    if (!order.subOrders || order.subOrders.length === 0) {
      console.log(`[SKIP] Order ${order._id} — no sub-orders`);
      continue;
    }

    for (const sub of order.subOrders) {
      const vendorId = sub.vendorId;
      const subtotal = sub.subtotal || 0;

      if (!vendorId || subtotal === 0) continue;

      // Get commission rate
      let commissionRate = 0.05;
      try {
        const vendorSub = await VendorSubscription.findOne({ vendor: vendorId, status: 'active' }).lean();
        if (vendorSub && COMMISSION_RATES[vendorSub.planSlug]) {
          commissionRate = COMMISSION_RATES[vendorSub.planSlug];
        }
      } catch (e) { /* default */ }

      const commissionAmount  = Math.round(subtotal * commissionRate);
      const vendorEarnedAmount = subtotal - commissionAmount;

      // Determine if this sub-order has been delivered
      const isDelivered = ['delivered', 'completed'].includes(sub.status);
      const isCancelled = ['cancelled', 'refunded', 'returned'].includes(sub.status);

      if (isCancelled) {
        console.log(`[SKIP] Vendor ${vendorId} sub-order cancelled/refunded`);
        continue;
      }

      // Find or create wallet
      let wallet = await Wallet.findOne({ vendor: vendorId });
      if (!wallet) {
        wallet = await Wallet.create({ vendor: vendorId });
      }

      // Check for duplicate — skip if we already have a transaction for this order+vendor
      const existing = await WalletTransaction.findOne({
        walletId: wallet._id,
        referenceId: order._id.toString(),
        type: { $in: ['order_credit', 'escrow_release'] },
      });

      if (existing) {
        console.log(`[SKIP] Vendor ${vendorId} order ${order._id} — already processed`);
        continue;
      }

      // Credit wallet
      // totalRevenue always increases (gross net earnings)
      wallet.totalRevenue            += vendorEarnedAmount;
      wallet.totalCommissionDeducted += commissionAmount;

      if (isDelivered) {
        // Delivered: funds should be in availableBalance (pendingBalance stays 0)
        // availableBalance = totalRevenue - totalWithdrawn - pendingBalance (pre-save hook)
        // So just don't add to pendingBalance — the hook will compute availableBalance correctly
        wallet.lastTransactionAt = new Date();
        await wallet.save();

        await WalletTransaction.create({
          walletId:    wallet._id,
          type:        'escrow_release',
          amount:      vendorEarnedAmount,
          fee:         commissionAmount,
          netAmount:   vendorEarnedAmount,
          referenceId: order._id.toString(),
          description: `[BACKFILL] Delivered order #${order.orderNumber || order._id}`,
          status:      'cleared',
          balanceAfter: wallet.availableBalance,
          metadata:    { backfill: true },
        });

        console.log(`[DELIVERED] Vendor ${vendorId} +₦${vendorEarnedAmount} available`);
      } else {
        // Not yet delivered: funds stay in pendingBalance (escrow)
        wallet.pendingBalance    += vendorEarnedAmount;
        wallet.lastTransactionAt  = new Date();
        await wallet.save();

        await WalletTransaction.create({
          walletId:    wallet._id,
          type:        'order_credit',
          amount:      vendorEarnedAmount,
          fee:         commissionAmount,
          netAmount:   vendorEarnedAmount,
          referenceId: order._id.toString(),
          description: `[BACKFILL] Escrow held for order #${order.orderNumber || order._id}`,
          status:      'pending',
          balanceAfter: wallet.availableBalance,
          metadata:    { backfill: true },
        });

        console.log(`[ESCROW]    Vendor ${vendorId} +₦${vendorEarnedAmount} pending`);
      }

      totalVendorsCredited++;
      totalEarningsSet += vendorEarnedAmount;
    }
  }

  console.log(`\n✅ Backfill complete!`);
  console.log(`   Sub-orders processed: ${totalVendorsCredited}`);
  console.log(`   Total earnings set:   ₦${totalEarningsSet.toLocaleString()}`);

  // Print wallet summary
  const wallets = await Wallet.find({}).lean();
  console.log(`\nWallet Summary:`);
  for (const w of wallets) {
    console.log(`  Vendor ${w.vendor}: totalRevenue=₦${w.totalRevenue} pending=₦${w.pendingBalance} available=₦${w.availableBalance}`);
  }

  await mongoose.disconnect();
  console.log('\nDisconnected.');
}

main().catch(err => {
  console.error('Backfill failed:', err);
  process.exit(1);
});
