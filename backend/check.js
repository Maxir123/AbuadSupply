const mongoose = require('mongoose');

const Vendor = require('./models/vendorModel');
const VendorApplication = require('./models/vendorApplicationModel');

async function check() {
  await mongoose.connect('mongodb://127.0.0.1:27017/abuadsupply');
  
  const vendors = await Vendor.find({});
  console.log("\n--- VENDORS ---");
  vendors.forEach(v => console.log(`${v._id} - ${v.email} - ${v.name} - ${v.vendorType}`));
  
  const apps = await VendorApplication.find({});
  console.log("\n--- VENDOR APPLICATIONS ---");
  apps.forEach(a => console.log(`${a._id} - ${a.user?.email || a.phoneNumber} - ${a.businessName || a.fullName} - ${a.status}`));
  
  process.exit(0);
}

check().catch(console.error);
