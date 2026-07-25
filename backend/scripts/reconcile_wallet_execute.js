const mongoose = require('mongoose');
const dns = require('node:dns');

dns.setServers(['8.8.8.8', '1.1.1.1']);

require('dotenv').config({ path: 'c:/projects/AbuadSupply/backend/.env' });

const Vendor = require('c:/projects/AbuadSupply/backend/models/vendorModel');
const Wallet = require('c:/projects/AbuadSupply/backend/models/walletModel');
const WalletTransaction = require('c:/projects/AbuadSupply/backend/models/walletTransactionModel');

async function executeReconciliation() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB.");

    const vendorId = "6a5436ffb014711ceef95527";

    const wallet = await Wallet.findOne({ vendor: vendorId });
    if (!wallet) {
      console.log("Wallet not found!");
      process.exit(1);
    }

    const oldAvailable = wallet.availableBalance;
    const oldTotal = wallet.totalEarned;
    
    // Set to new computed values
    wallet.availableBalance = 224000;
    wallet.totalEarned = 224000;
    // We also set balance since it mirrors availableBalance in the legacy system
    wallet.balance = 224000;

    await wallet.save();
    console.log(`Updated wallet. Available: ${oldAvailable} -> 224000, Total: ${oldTotal} -> 224000`);

    const delta = 224000 - oldAvailable;

    await WalletTransaction.create({
      walletId: wallet._id,
      vendor: vendorId,
      type: "adjustment",
      amount: delta,
      netAmount: delta,
      reference: `RECONCILIATION_${Date.now()}`,
      description: `Manual reconciliation adjustment. Old Value: ${oldAvailable} -> New Value: 224000 (Correcting manual patch inflation).`,
      status: "cleared",
      balanceAfter: 224000,
    });
    
    console.log("Created reconciliation_adjustment WalletTransaction.");

    process.exit(0);
  } catch (err) {
    console.error("Reconciliation failed:", err);
    process.exit(1);
  }
}

executeReconciliation();
