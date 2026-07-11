const mongoose = require("mongoose");
const User = require("./models/userModel");
const Vendor = require("./models/vendorModel");
require("dotenv").config();

mongoose.connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(async () => {
    console.log("Connected to MongoDB.");
    const email = "Abuadstudent@gmail.com";
    const user = await User.findOne({ email }).select("+password");
    
    if (user && user.password) {
      const vendor = await Vendor.findOne({ email });
      if (vendor) {
        await Vendor.updateOne({ _id: vendor._id }, { $set: { password: user.password } });
        console.log(`Successfully synced password for ${email}`);
      } else {
        console.log("Vendor not found.");
      }
    } else {
      console.log("User not found or no password.");
    }
    
    mongoose.connection.close();
  })
  .catch(err => console.error("MongoDB connection error:", err));
