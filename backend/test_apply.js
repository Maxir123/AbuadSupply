require("dotenv").config();
const mongoose = require("mongoose");
const { submitApplication } = require("./controllers/vendorApplicationController");
const User = require("./models/userModel");
const VendorApplication = require("./models/vendorApplicationModel");

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected to DB");

  // Find a test user
  let user = await User.findOne({ email: "testvendor123@example.com" });
  if (!user) {
    user = await User.create({
      name: "Test Vendor",
      email: "testvendor123@example.com",
      clerkUserId: "user_test_123",
      role: "user"
    });
  }

  // Delete existing application if any
  await VendorApplication.deleteMany({ user: user._id });

  const req = {
    user: user,
    body: {
      vendorType: "student",
      fullName: "Test Vendor Name",
      email: "testvendor123@example.com",
      phoneNumber: "08012345678",
      matricNumber: "123456789",
      department: "Computer Science",
      level: "400",
      bankName: "Access Bank",
      bankCode: "044",
      accountNumber: "0001234567",
      accountName: "Test Account Name"
    },
    files: {
      studentIdCard: [{
        buffer: Buffer.from("dummy image data"),
        mimetype: "image/jpeg",
        originalname: "id.jpg",
        size: 1024
      }]
    }
  };

  const res = {
    status: function(code) {
      this.statusCode = code;
      return this;
    },
    json: function(data) {
      console.log(`Response Status: ${this.statusCode}`);
      console.log("Response Body:", JSON.stringify(data, null, 2));
    }
  };

  try {
    await submitApplication(req, res);
  } catch (error) {
    console.error("Error running controller:", error);
  }

  // Wait a bit for async emails to finish
  setTimeout(() => {
    process.exit(0);
  }, 7000);
};

run();
