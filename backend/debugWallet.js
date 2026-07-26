const mongoose = require('mongoose');
const Wallet = require('./models/walletModel');

require('dotenv').config();

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true });
  const wallet = await Wallet.findOne({}); // Just grab first wallet
  console.log("Wallet Data:", wallet);
  process.exit(0);
}
run();
