require('dotenv').config();
const mongoose = require('mongoose');
const { releaseEscrowFunds } = require('./cron/payoutJobs');
const connectDB = require('./config/db');
const Wallet = require('./models/walletModel');

async function run() {
  await connectDB();
  console.log("Triggering manual release of escrow funds...");
  await releaseEscrowFunds();
  console.log("Escrow release finished.");
  
  const vId = '6a5436ffb014711ceef95527';
  const wallet = await Wallet.findOne({ vendor: vId });
  console.log(`New Wallet State: availableBalance=${wallet?.availableBalance}, pendingBalance=${wallet?.pendingBalance}`);
  
  process.exit(0);
}

run().catch(console.error);
