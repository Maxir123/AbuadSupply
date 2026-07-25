const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

const Wallet = require('./models/walletModel');
const Vendor = require('./models/vendorModel');
const Order = require('./models/orderModel');
const Withdrawal = require('./models/withdrawalRequestModel');

async function run() {
  await mongoose.connect(process.env.MONGO_URI);
  
  // Find a vendor
  const vendor = await Vendor.findOne();
  if (!vendor) return console.log("No vendor found");
  
  // Ensure bank info
  vendor.vendorBankInfo = { bankAccountNumber: "1234567890", bankName: "Test Bank", accountHolderName: "Test", recipientCode: "RCP_123" };
  await vendor.save();
  
  // Ensure wallet balance
  let wallet = await Wallet.findOne({ vendor: vendor._id });
  if (!wallet) wallet = new Wallet({ vendor: vendor._id });
  wallet.availableBalance = 5000;
  await wallet.save();
  
  // Ensure delivered order
  const order = new Order({
    user: new mongoose.Types.ObjectId(),
    subtotal: 100,
    subOrders: [{
      vendorId: vendor._id,
      status: 'delivered',
      payoutStatus: 'pending_release'
    }]
  });
  await order.save();
  
  console.log("Mock data set up for vendor", vendor._id);
  
  // Mock req, res
  const req = { vendor: vendor, body: { amount: 1500 } };
  let status, jsonResponse;
  const res = {
    status: (s) => { status = s; return res; },
    json: (j) => { jsonResponse = j; }
  };
  
  const { requestWithdrawal } = require('./controllers/walletController');
  
  // Test 1: First request
  console.log("--- First withdrawal request ---");
  await requestWithdrawal(req, res);
  console.log(status, jsonResponse);
  
  // Test 2: Second request (cooldown)
  console.log("--- Second withdrawal request ---");
  await requestWithdrawal(req, res);
  console.log(status, jsonResponse);
  
  process.exit(0);
}
run();
