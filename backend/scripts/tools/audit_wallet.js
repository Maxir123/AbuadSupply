const mongoose = require('mongoose');
require('colors');
const dotenv = require('dotenv');
const jwt = require('jsonwebtoken');
const path = require('path');
const axios = require('axios');

dotenv.config({ path: path.join(__dirname, '.env') });

const Vendor = require('./models/vendorModel');
const Wallet = require('./models/walletModel');

const connectDB = require('./config/db');

async function runAudit() {
  try {
    await connectDB();
    console.log("Connected to MongoDB.");

    const vendorId = "6a5436ffb014711ceef95527";

    // 1. Check all wallets for this vendor ID
    const wallets = await Wallet.find({ vendor: vendorId }).lean();
    console.log(`\n--- WALLETS FOR VENDOR ${vendorId} ---`);
    console.log(`Found ${wallets.length} wallet(s).`);
    wallets.forEach((w, i) => {
      console.log(`Wallet ${i+1}: ID=${w._id}, Available=${w.availableBalance}, Pending=${w.pendingBalance}, Total=${w.totalEarned}`);
    });

    // 2. Check vendor record and duplicate emails
    const vendor = await Vendor.findById(vendorId).lean();
    console.log(`\n--- VENDOR RECORD ---`);
    if (vendor) {
      console.log(`Found vendor: ID=${vendor._id}, Name=${vendor.name}, Email=${vendor.email}`);
      const otherVendors = await Vendor.find({ email: vendor.email, _id: { $ne: vendorId } }).lean();
      if (otherVendors.length > 0) {
        console.log(`WARNING: Found ${otherVendors.length} OTHER vendors with the same email!`);
        otherVendors.forEach(ov => console.log(`Duplicate Vendor: ID=${ov._id}, Name=${ov.name}`));
      } else {
        console.log(`No other vendors share the email ${vendor.email}.`);
      }
    } else {
      console.log(`ERROR: Vendor ${vendorId} NOT FOUND.`);
    }

    // 3. Simulate API call
    console.log(`\n--- API SIMULATION ---`);
    if (vendor) {
      const { getVendorWallet } = require('./controllers/walletController');
      
      const req = {
        vendor: { _id: vendorId }
      };
      const res = {
        status: function(code) {
          this.statusCode = code;
          return this;
        },
        json: function(data) {
          console.log(`Status Code: ${this.statusCode}`);
          console.log(JSON.stringify(data, null, 2));
        }
      };

      try {
        await getVendorWallet(req, res);
      } catch (err) {
        console.error("API Call Failed with exception:", err);
      }
    }

    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

runAudit();
