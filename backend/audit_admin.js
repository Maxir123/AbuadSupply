require('dotenv').config();
const connectDB = require('./config/db');
require('colors');

async function testAdmin() {
  try {
    await connectDB();
    console.log("Connected to MongoDB.");

    const { getFinanceSummary } = require('./controllers/adminFinanceController');

    const req = {};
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
      await getFinanceSummary(req, res);
    } catch (err) {
      console.error("API Call Failed with exception:", err);
    }

    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

testAdmin();
