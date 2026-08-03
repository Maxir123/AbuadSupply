require('dotenv').config();
const mongoose = require('mongoose');
const { sendVendorApprovedEmail } = require('./utils/vendorEmailHelper');
const VendorApplication = require('./models/vendorApplicationModel');

const uri = 'mongodb://maxiroegbulam_db_user:VknHHX3sxuNvxzfz@ac-lqejkiu-shard-00-00.nmlbyfj.mongodb.net:27017,ac-lqejkiu-shard-00-01.nmlbyfj.mongodb.net:27017,ac-lqejkiu-shard-00-02.nmlbyfj.mongodb.net:27017/abuadsupply?ssl=true&replicaSet=atlas-vjx5pv-shard-0&authSource=admin&retryWrites=true&w=majority';

async function testEmail() {
  try {
    await mongoose.connect(uri);
    console.log("Connected to MongoDB.");
    
    // Find one application
    const app = await VendorApplication.findOne({ email: "maxiroegbulam@gmail.com" });
    if (!app) {
      console.log("Application not found.");
      process.exit(1);
    }
    
    console.log(`Found application for ${app.email}. Triggering approval email...`);
    
    // Fire the approval email manually for testing
    // wait for the promise to resolve so we can see the console.log from sendEmail.js
    await sendVendorApprovedEmail(app.email, app.fullName);
    
    console.log("Test email trigger completed.");
    process.exit(0);
  } catch (err) {
    console.error("Test failed:", err);
    process.exit(1);
  }
}

testEmail();
