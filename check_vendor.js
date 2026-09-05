require('dotenv').config();
const mongoose = require('mongoose');

mongoose.connect(process.env.MONGODB_URI).then(async () => {
  const Vendor = require('./backend/models/vendorModel');
  const count = await Vendor.countDocuments({
    $or: [{ name: /Haad Marketplace/i }, { businessName: /Haad Marketplace/i }]
  });
  console.log('Haad Marketplace Count:', count);
  process.exit(0);
}).catch(console.error);
