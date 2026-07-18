require('dotenv').config();
const dns = require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);
const mongoose = require('mongoose');
const Admin = require('./models/adminModel');

async function testAdmin() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected to MongoDB.");

  const testUserId = "user_3GVMXis7anoW60YG2eEyt88WGrt"; // maxchibugom@gmail.com
  let admin = await Admin.findOne({ clerkUserId: testUserId });
  
  if (!admin) {
    console.log("Admin not found by clerkUserId!");
    // we know from previous db dump it IS found.
  } else {
    console.log("Found admin by clerkUserId. Role:", admin.role, "isActive:", admin.isActive);
  }

  if (admin.isActive === false) {
    console.log("Returning 403 ADMIN_DEACTIVATED");
    process.exit(1);
  }

  // Next is getCurrentAdmin logic
  console.log("getCurrentAdmin returning:");
  console.log({
    success: true,
    admin: {
      _id: admin._id,
      clerkId: admin.clerkUserId,
      name: admin.name,
      email: admin.email,
      avatar: admin.avatar,
      role: admin.role,
      phoneNumber: admin.phoneNumber,
      createdAt: admin.createdAt,
    },
  });

  mongoose.disconnect();
}

testAdmin().catch(console.error);
