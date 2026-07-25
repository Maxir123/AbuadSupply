const mongoose = require('mongoose');
const dotenv = require('dotenv');
const dns = require('node:dns');

dns.setServers(['8.8.8.8', '1.1.1.1']);

dotenv.config();

const Wallet = require('./models/walletModel');
const Order = require('./models/orderModel');
const WithdrawalRequest = require('./models/withdrawalRequestModel');
const Vendor = require('./models/vendorModel');

async function run() {
  await mongoose.connect(process.env.MONGO_URI);
  
  const wallets = await Wallet.find().populate('vendor', 'name');
  
  const results = [];
  const now = new Date();

  for (const wallet of wallets) {
    const vendorId = wallet.vendor._id || wallet.vendor;
    const vendorName = wallet.vendor.name || "Unknown";

    const orders = await Order.find({
      "subOrders": {
        $elemMatch: {
          vendorId: vendorId,
          payoutStatus: { $in: ["pending_release", "released", "held_dispute"] }
        }
      }
    });

    let computedPending = 0;
    let computedAvailable = 0;

    for (const order of orders) {
      for (const sub of order.subOrders) {
        if (sub.vendorId.toString() !== vendorId.toString()) continue;
        if (!["pending_release", "released", "held_dispute"].includes(sub.payoutStatus)) continue;

        const amount = sub.vendorNetAmount || 0;

        if (sub.payoutStatus === 'released') {
          computedAvailable += amount;
        } else if (sub.payoutStatus === 'pending_release' || sub.payoutStatus === 'held_dispute') {
          if (sub.payoutReleaseAt && new Date(sub.payoutReleaseAt) <= now && sub.payoutStatus !== 'held_dispute') {
             computedAvailable += amount;
          } else {
             computedPending += amount;
          }
        }
      }
    }

    const computedTotalEarned = computedAvailable;

    const withdrawals = await WithdrawalRequest.find({
      vendor: vendorId,
      status: { $in: ['approved', 'completed', 'paid'] }
    });

    for (const w of withdrawals) {
      computedAvailable -= w.amount;
    }

    const WalletTransaction = require('./models/walletTransactionModel');
    const refunds = await WalletTransaction.find({
      vendor: vendorId,
      type: { $in: ['debit_refund', 'refund_clawback', 'reversal'] },
      status: 'cleared'
    });
    
    for (const r of refunds) {
      if (r.netAmount < 0) {
        computedAvailable += r.netAmount;
      } else {
        computedAvailable -= r.netAmount;
      }
    }

    const pendingDelta = computedPending - wallet.pendingBalance;
    const availableDelta = computedAvailable - wallet.availableBalance;
    const earnedDelta = computedTotalEarned - wallet.totalEarned;

    results.push({
      vendorId: vendorId.toString(),
      vendorName,
      pendingBalance: { DB: wallet.pendingBalance, Computed: computedPending, Delta: pendingDelta },
      availableBalance: { DB: wallet.availableBalance, Computed: computedAvailable, Delta: availableDelta },
      totalEarned: { DB: wallet.totalEarned, Computed: computedTotalEarned, Delta: earnedDelta }
    });
  }

  // Print as a clean table
  console.table(results.map(r => ({
    Vendor: r.vendorName,
    "Pending (DB)": r.pendingBalance.DB,
    "Pending (Comp)": r.pendingBalance.Computed,
    "Pending (Delta)": r.pendingBalance.Delta,
    "Avail (DB)": r.availableBalance.DB,
    "Avail (Comp)": r.availableBalance.Computed,
    "Avail (Delta)": r.availableBalance.Delta,
    "Total (DB)": r.totalEarned.DB,
    "Total (Comp)": r.totalEarned.Computed,
    "Total (Delta)": r.totalEarned.Delta,
  })));

  process.exit(0);
}

run();
