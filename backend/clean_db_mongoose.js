const mongoose = require('mongoose');

// Need to import models so they are registered
const Vendor = require('./models/vendorModel');
const VendorApplication = require('./models/vendorApplicationModel');

async function cleanDB() {
  await mongoose.connect('mongodb://127.0.0.1:27017/abuadsupply');
  
  const query = { email: { $not: /abuadsupply\.com$/i } };
  
  const vRes = await Vendor.deleteMany(query);
  console.log(`Deleted ${vRes.deletedCount} vendors`);
  
  const aRes = await VendorApplication.deleteMany(query);
  console.log(`Deleted ${aRes.deletedCount} vendor applications`);
  
  process.exit(0);
}

cleanDB().catch(console.error);
