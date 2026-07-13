const mongoose = require('mongoose');
const User = require('./models/userModel');
require('dotenv').config();

async function run() {
  await mongoose.connect(process.env.DB_URI || process.env.MONGO_URI || 'mongodb://localhost:27017/abuadsupply');
  
  const user = await User.findOne();
  console.log("Found user:", user?.email);
  
  if (user && !user.referralCode) {
    console.log("No referral code. Generating...");
    user.referralCode = 'TEST1234';
    try {
      await user.save();
      console.log("Saved successfully");
    } catch (e) {
      console.error("Save failed:", e.message);
    }
  } else if (user) {
    console.log("User already has referral code:", user.referralCode);
  }
  
  process.exit(0);
}
run();
