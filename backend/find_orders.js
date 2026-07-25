const dns = require('dns');
dns.setServers(['8.8.8.8', '8.8.4.4']);
const mongoose = require('mongoose');
require('dotenv').config();
const WalletTransaction = require('./models/walletTransactionModel');

mongoose.connect(process.env.MONGO_URI).then(async () => {
  try {
    const txs = await WalletTransaction.find({ vendor: '6a5436ffb014711ceef95527' }).lean();
    console.log('Transactions:', txs);
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
});
