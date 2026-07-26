const mongoose = require('mongoose');
require('dotenv').config();
require('colors');
const connectDB = require('./config/db');

connectDB().then(async () => {
  const Wallet = require('./models/walletModel');
  const WalletTransaction = require('./models/walletTransactionModel');
  const WithdrawalRequest = require('./models/withdrawalRequestModel');

  await Wallet.deleteMany({});
  await WalletTransaction.deleteMany({});
  await WithdrawalRequest.deleteMany({});

  console.log('Cleared MongoDB wallet data!');
  process.exit(0);
}).catch(console.error);
