const mongoose = require('mongoose');
const dotenv = require('dotenv');
const dns = require('node:dns');

dns.setServers(['8.8.8.8', '1.1.1.1']);
dotenv.config();

const Wallet = require('../models/walletModel');
const Order = require('../models/orderModel');
const WithdrawalRequest = require('../models/withdrawalRequestModel');
const Vendor = require('../models/vendorModel');
const WalletTransaction = require('../models/walletTransactionModel');

async function run() {
  await mongoose.connect(process.env.MONGO_URI);
  
  const wallets = await Wallet.find().populate('vendor', 'name');
  
  const results = [];
  const now = new Date();

  for (const wallet of wallets) {
    const vendorId = wallet.vendor._id || wallet.vendor;
    const vendorName = wallet.vendor.name || "Unknown";
    console.log(`\n==============================================`);
    console.log(`VENDOR: ${vendorName} (ID: ${vendorId})`);
    console.log(`==============================================`);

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

    console.log(`\n--- SUBORDERS ---`);
    for (const order of orders) {
      for (const sub of order.subOrders) {
        if (sub.vendorId.toString() !== vendorId.toString()) continue;
        if (!["pending_release", "released", "held_dispute"].includes(sub.payoutStatus)) continue;

        const amount = sub.vendorNetAmount || 0;
        let includedIn = "";

        if (sub.payoutStatus === 'released') {
          computedAvailable += amount;
          includedIn = "Available (and TotalEarned)";
        } else if (sub.payoutStatus === 'pending_release' || sub.payoutStatus === 'held_dispute') {
          if (sub.payoutReleaseAt && new Date(sub.payoutReleaseAt) <= now && sub.payoutStatus !== 'held_dispute') {
             computedAvailable += amount;
             includedIn = "Available (and TotalEarned) - Escrow Expired";
          } else {
             computedPending += amount;
             includedIn = "Pending";
          }
        }

        console.log(`SubOrder: ${sub._id} | Order: ${order._id}`);
        console.log(`  Subtotal: ${sub.subtotal} | Platform Comm: ${sub.platformCommission} | Net: ${sub.vendorNetAmount}`);
        console.log(`  Status: ${sub.payoutStatus} | Delivered At: ${order.deliveredAt || 'N/A'} | Release At: ${sub.payoutReleaseAt}`);
        console.log(`  Included In: ${includedIn}`);
      }
    }

    const computedTotalEarned = computedAvailable;

    console.log(`\n--- WITHDRAWALS ---`);
    // FIXED: Now including 'pending' status since requestWithdrawal deducts immediately
    const withdrawals = await WithdrawalRequest.find({
      vendor: vendorId,
      status: { $in: ['pending', 'approved', 'completed', 'paid'] }
    });

    for (const w of withdrawals) {
      console.log(`Withdrawal: ${w._id} | Amount: ${w.amount} | Status: ${w.status}`);
      computedAvailable -= w.amount;
    }

    console.log(`\n--- REFUNDS/CLAWBACKS ---`);
    const refunds = await WalletTransaction.find({
      vendor: vendorId,
      type: { $in: ['debit_refund', 'refund_clawback', 'reversal'] },
      status: 'cleared'
    });
    
    for (const r of refunds) {
      console.log(`Refund: ${r._id} | Amount: ${r.netAmount}`);
      if (r.netAmount < 0) {
        computedAvailable += r.netAmount; // netAmount is negative, adding it subtracts from available
      } else {
        computedAvailable -= r.netAmount;
      }
    }

    const pendingDelta = computedPending - wallet.pendingBalance;
    const availableDelta = computedAvailable - wallet.availableBalance;
    const earnedDelta = computedTotalEarned - wallet.totalEarned;

    results.push({
      Vendor: vendorName,
      "Pend (DB)": wallet.pendingBalance,
      "Pend (Comp)": computedPending,
      "Avail (DB)": wallet.availableBalance,
      "Avail (Comp)": computedAvailable,
      "Total (DB)": wallet.totalEarned,
      "Total (Comp)": computedTotalEarned,
    });
  }

  console.log(`\n==============================================`);
  console.log(`SUMMARY TABLE`);
  console.table(results);

  process.exit(0);
}

run();
