require('dotenv').config();
const connectDB = require('./config/db');
require('colors');

async function testAll() {
  try {
    await connectDB();
    console.log("Connected to MongoDB.");

    const { getWithdrawals, adminGetAllWithdrawals } = require('./controllers/walletController');

    const req = {
      vendor: { _id: "6a5436ffb014711ceef95527" },
      query: { page: 1, limit: 10 }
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
      console.log("\n--- Testing getWithdrawals ---");
      await getWithdrawals(req, res);
    } catch (err) {
      console.error("API Call Failed with exception:", err);
    }

    try {
      console.log("\n--- Testing adminGetAllWithdrawals ---");
      await adminGetAllWithdrawals(req, res);
    } catch (err) {
      console.error("API Call Failed with exception:", err);
    }

    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

testAll();
