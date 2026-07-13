require("dotenv").config();
const mongoose = require("mongoose");
const Admin = require("./models/adminModel");

(async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    const admins = await Admin.find({});
    console.log("Found admins:", admins.map(a => ({ id: a._id, email: a.email, clerkUserId: a.clerkUserId })));
  } catch (err) {
    console.error(err);
  } finally {
    await mongoose.disconnect();
  }
})();
