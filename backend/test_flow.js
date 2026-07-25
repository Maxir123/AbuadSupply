require('dotenv').config();
const connectDB = require('./config/db');
require('colors');
const mongoose = require('mongoose');

async function testWithdrawalFlow() {
  try {
    await connectDB();
    console.log("Connected to MongoDB.");

    const { requestWithdrawal } = require('./controllers/walletController');
    const { getWithdrawalRequests, approveWithdrawal } = require('./controllers/adminFinanceController');
    
    // 1. Vendor context
    const vendorId = "6a5436ffb014711ceef95527";
    
    // Check initial wallet balance
    const Wallet = require('./models/walletModel');
    let wallet = await Wallet.findOne({ vendor: vendorId });
    console.log("Initial Wallet:", {
      balance: wallet.balance,
      available: wallet.availableBalance,
      pending: wallet.pendingBalance
    });

    // Set vendor bank info first
    const Vendor = require('./models/vendorModel');
    await Vendor.updateOne(
      { _id: vendorId },
      { $set: { 
          'vendorBankInfo.bankName': 'GTB', 
          'vendorBankInfo.bankAccountNumber': '0123456789', 
          'vendorBankInfo.accountHolderName': 'Max Iroegbulam',
          'vendorBankInfo.recipientCode': 'RCP_mock123'
        } 
      }
    );

    // 2. Request withdrawal (Mock req/res)
    let withdrawalId = null;
    const reqWithdraw = {
      vendor: { 
        _id: vendorId,
        vendorBankInfo: {
          bankName: "Guaranty Trust Bank",
          bankAccountNumber: "0123456789",
          bankAccountName: "Max Iroegbulam"
        }
      },
      body: { amount: 2000 }
    };
    const resWithdraw = {
      status: function(code) { this.statusCode = code; return this; },
      json: function(data) { 
        console.log(`requestWithdrawal Status: ${this.statusCode}`);
        if(data.success && data.withdrawal) {
           withdrawalId = data.withdrawal._id;
           console.log("Created withdrawal ID:", withdrawalId);
        } else {
           console.log(data);
        }
      }
    };
    await requestWithdrawal(reqWithdraw, resWithdraw);

    if (!withdrawalId) {
      console.log("Failed to create withdrawal. Exiting flow.");
      process.exit(1);
    }

    // 3. Admin gets withdrawals
    const reqGet = { query: { page: 1, limit: 10 } };
    const resGet = {
      status: function(code) { this.statusCode = code; return this; },
      json: function(data) { 
        console.log(`getWithdrawalRequests Status: ${this.statusCode}`);
        console.log("Found requests:", data.data.length);
      }
    };
    await getWithdrawalRequests(reqGet, resGet);

    // 4. Admin approves withdrawal
    const reqApprove = {
      params: { id: withdrawalId },
      admin: { _id: new mongoose.Types.ObjectId() } // Fake admin ID
    };
    const resApprove = {
      status: function(code) { this.statusCode = code; return this; },
      json: function(data) { 
        console.log(`approveWithdrawal Status: ${this.statusCode}`);
        console.log(data.message || data.error || "Success");
      }
    };
    await approveWithdrawal(reqApprove, resApprove);

    // Check final wallet balance
    wallet = await Wallet.findOne({ vendor: vendorId });
    console.log("Final Wallet:", {
      balance: wallet.balance,
      available: wallet.availableBalance,
      pending: wallet.pendingBalance
    });

    process.exit(0);
  } catch (err) {
    console.error("Test Flow Failed:", err);
    process.exit(1);
  }
}

testWithdrawalFlow();
