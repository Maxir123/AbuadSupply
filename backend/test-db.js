const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

mongoose.connect(process.env.MONGO_URI).then(async () => {
  const User = require('./models/userModel.js');
  const Vendor = require('./models/vendorModel.js');
  
  const users = await User.countDocuments();
  const vendors = await Vendor.countDocuments();
  
  console.log('Total Users:', users);
  console.log('Total Vendors:', vendors);
  
  const recentUser = await User.findOne().sort({ createdAt: -1 });
  console.log('Most recent user:', recentUser ? recentUser.email : 'None');
  
  process.exit(0);
}).catch(err => {
  console.error('DB Error:', err.message);
  process.exit(1);
});
