require('dotenv').config();
const mongoose = require('mongoose');
const VendorApplication = require('./models/vendorApplicationModel');

async function run() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to DB');
  
  // Find all applications that are pending_verification and delete them so the user can test again
  const result = await VendorApplication.deleteMany({ status: 'pending_verification' });
  console.log(`Deleted ${result.deletedCount} stuck applications in pending_verification state.`);
  
  await mongoose.disconnect();
}

run().catch(console.error);
