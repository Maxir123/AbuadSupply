const mongoose = require('mongoose');
const Vendor = require('./models/vendorModel');
require('dotenv').config();

const uri = process.env.DB_URI || process.env.MONGO_URI || "mongodb://127.0.0.1:27017/abuadsupply"; 

mongoose.connect(uri)
  .then(async () => {
    const email = "abuadstudent@gmail.com";
    let vendor = await Vendor.findOne({ email });
    
    if (vendor) {
      console.log(`Vendor found: ${vendor.name}`);
      vendor.password = "password"; 
      vendor.status = "approved"; // ensure they can log in
      await vendor.save();
      console.log("Vendor password reset to 'password'");
    } else {
      console.log("Vendor not found, creating new vendor...");
      vendor = new Vendor({
        name: "Abuad Student Vendor",
        email: email,
        password: "password",
        phoneNumber: "08012345678",
        vendorType: "student",
        status: "approved"
      });
      await vendor.save();
      console.log("Vendor created with password 'password'");
    }
    
    mongoose.disconnect();
  })
  .catch(err => {
    console.error(err);
    mongoose.disconnect();
  });
