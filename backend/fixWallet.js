const mongoose = require('mongoose');
const Wallet = require('./models/walletModel');

require('dotenv').config();

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true });
  
  const wallet = await Wallet.findOne({ totalRevenue: 514800, pendingBalance: 39600 });
  if (wallet) {
    wallet.totalRevenue = 475200;
    wallet.pendingBalance = 0;
    await wallet.save();
    console.log("Wallet corrected successfully.");
  } else {
    console.log("Wallet not found or already corrected.");
  }
  process.exit(0);
}
run();
