const { Readable } = require("stream");
const validator = require("validator");
const expressAsyncHandler = require("express-async-handler");
const Vendor = require("../models/vendorModel");
const createVendorToken = require("../utils/vendorToken");
const cloudinary = require("../utils/cloudinary");
const crypto = require("crypto");
const sendEmail = require("../utils/sendMail");
const Product = require("../models/productModel");
const Notification = require("../models/notificationModel");
const VendorNotification = require("../models/vendorNotificationModel"); 
const axios = require("axios");
const mongoose = require('mongoose');
const { AUTH_MESSAGES } = require("../utils/errorMessages");
const aiVerificationService = require('../services/aiVerificationService');
// Register a new vendor with file upload

const registerVendor = expressAsyncHandler(async (req, res) => {
  const { name, matricNumber, department, phoneNumber, email, password } = req.body;

  // Validation
  if (!name || !matricNumber || !department || !phoneNumber || !email || !password) {
    return res.status(400).json({ error: "All fields are required" });
  }
  if (await Vendor.findOne({ email })) {
    return res.status(400).json({ error: "Email already in use" });
  }
  if (await Vendor.findOne({ matricNumber })) {
    return res.status(400).json({ error: "Matric number already registered" });
  }
  if (!validator.isEmail(email)) {
    return res.status(400).json({ error: "Invalid email" });
  }
  // Allow any password as long as it's at least 8 characters
  if (typeof password !== 'string' || password.length < 8) {
    return res.status(400).json({ error: "Password must be at least 8 characters" });
  }

  if (!req.file) {
    return res.status(400).json({ error: "Student ID card is required" });
  }

  // Local file path (multer already saved the file)
  const localFilePath = `/uploads/${req.file.filename}`;

  // NEW: AI Verification Integration (Phase 1)
  try {
    const fullLocalPath = require('path').join(__dirname, '..', localFilePath);
    const verificationResult = await aiVerificationService.verifyStudentId(fullLocalPath, matricNumber);
    
    if (verificationResult.confidenceScore < 50 || !verificationResult.matricNumberMatch) {
      return res.status(400).json({ error: "AI Verification failed. Please ensure the ID card is clear and matches the matric number provided." });
    }
  } catch (error) {
    console.error("AI Verification skipped/failed:", error.message);
    // Proceeding even on error to preserve backwards compatibility during Phase 1
  }

  // TODO: Consolidate this direct vendor creation with vendorApplicationController.js 
  // after the frontend is updated to use the full application flow.
  const vendor = await Vendor.create({
    name,
    matricNumber,
    department,
    phoneNumber,
    email,
    password,
    studentIdCard: {
      url: localFilePath,
      public_id: req.file.filename,
    },
    status: "pending",
    registrationFeePaid: false,
    subscription: {
      plan: "intro-3-months",
      price: 25000,
      status: "inactive",
    },
  });

  // ✅ Auto‑login after registration – sets the auth cookie
  createVendorToken(res, vendor._id);

  res.status(201).json({
    success: true,
    message: "Registration received. Proceed to pay the registration fee.",
    vendorId: vendor._id,
    status: vendor.status,
    vendor: {
      _id: vendor._id,
      name: vendor.name,
      email: vendor.email,
      phoneNumber: vendor.phoneNumber,
      matricNumber: vendor.matricNumber,
      department: vendor.department,
      avatar: vendor.avatar,
      status: vendor.status,
      registrationFeePaid: vendor.registrationFeePaid,
      subscription: vendor.subscription,
      studentIdCard: vendor.studentIdCard,
    },
  });
});

// Log in a vendor
const loginVendor = expressAsyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "All fields must be filled" });
  }
  try {
    const vendor = await Vendor.findOne({ email }).select("+password");
    if (!vendor) {
      return res.status(401).json({ error: AUTH_MESSAGES.INVALID_CREDENTIALS });
    }

    const isMatch = await require("bcryptjs").compare(password, vendor.password);
    
    if (!isMatch) {
      return res.status(401).json({ error: AUTH_MESSAGES.INVALID_CREDENTIALS });
    }

    if (vendor.isBlocked) {
      return res.status(403).json({ error: "Your account has been deactivated. Please contact support." });
    }
  
    createVendorToken(res, vendor._id);
     return res.status(200).json({
        success: true,
        message: "Vendor logged in successfully!",
        vendor: {
         _id: vendor._id,
        name: vendor.name,
        email: vendor.email,
        avatar: vendor.avatar,
        description: vendor.description || "",
        address: vendor.address || "",
        phoneNumber: vendor.phoneNumber || "",
        zipCode: vendor.zipCode || "",
        vendorBankInfo: vendor.vendorBankInfo || null,
      },
    });  
  } catch (error) {
    console.error("Vendor login error:", error);
    res.status(500).json({ error: "Login failed. Please try again." });
  }
});

// Forgot Vendor Password
const forgotVendorPassword = expressAsyncHandler(async (req, res) => {
  const { email } = req.body;
  const vendor = await Vendor.findOne({ email });
  if (!vendor) {
    return res.status(404).json({ error: "Vendor not found" });
  }

  const resetToken = crypto.randomBytes(20).toString("hex");
  vendor.resetPasswordToken = crypto.createHash("sha256").update(resetToken).digest("hex");
  vendor.resetPasswordExpire = Date.now() + 15 * 60 * 1000; // 15 mins
  await vendor.save();

  const resetUrl = `http://localhost:3000/vendor/reset-password/${resetToken}`;
  const message = `You requested a password reset. Click to reset: ${resetUrl}`;

  await sendEmail({
    to: vendor.email,
    subject: "Vendor Password Reset",
    text: message,
  });

  res.status(200).json({ message: "Vendor password reset email sent" });
});

// Reset Vendor Password
const resetVendorPassword = expressAsyncHandler(async (req, res) => {
  const hashedToken = crypto.createHash("sha256").update(req.body.token).digest("hex");

  const vendor = await Vendor.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpire: { $gt: Date.now() },
  });

  if (!vendor) {
    return res.status(400).json({ message: "Invalid or expired token" });
  }

  vendor.password = req.body.newPassword;
  vendor.resetPasswordToken = undefined;
  vendor.resetPasswordExpire = undefined;

  await vendor.save();

  res.status(200).json({ message: "Password reset successfully" });
});

// Log out a vendor
const logoutVendor = expressAsyncHandler(async (req, res) => {
  res.cookie("vendor_token", null, {
    httpOnly: true,
    expires: new Date(0),
  });
  res.status(200).json({ message: "Logged out successfully" });
});

const initiateRegistrationPayment = expressAsyncHandler(async (req, res) => {
  const vendor = await Vendor.findById(req.params.vendorId);
  if (!vendor) return res.status(404).json({ error: "Vendor not found" });
  if (vendor.registrationFeePaid) return res.status(400).json({ error: "Registration fee already paid" });

  try {
    const response = await axios.post(
      "https://api.paystack.co/transaction/initialize",
      {
        email: vendor.email,
        amount: 2500000,
        metadata: { vendorId: vendor._id.toString(), type: "registration_fee" },
        callback_url: `${process.env.BACKEND_URL || 'http://localhost:5000'}/api/paystack/callback?vendorId=${vendor._id}`,
      },
      {
        headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` },
        timeout: 10000, // 10 seconds
      }
    );
    res.status(200).json({
      paymentUrl: response.data.data.authorization_url,
      reference: response.data.data.reference,
    });
  } catch (error) {
    console.error("Paystack error:", error.message);
    if (error.code === 'ENOTFOUND') {
      return res.status(500).json({ error: "Network error: Cannot reach Paystack. Check your internet/DNS." });
    }
    res.status(500).json({ error: "Payment initialization failed. Please try again later." });
  }
});

// Same for initiateSubscription – add timeout and ENOTFOUND handling

const initiateSubscription = expressAsyncHandler(async (req, res) => {
  // TODO: Remove this duplicated logic and migrate to SubscriptionService.initiatePayment
  // after the frontend is updated to pass the correct metadata (planSlug, billingCycle).
  const vendor = await Vendor.findById(req.params.vendorId);

  if (!vendor) {
    return res.status(404).json({ error: "Vendor not found" });
  }

  const approvalStatus = vendor.status || vendor.isApproved;
  if (approvalStatus !== "approved") {
    return res.status(403).json({ error: "Only approved vendors can subscribe" });
  }

  const isFirstCycle = !vendor.subscription?.startDate;
  const amount = isFirstCycle ? 2500000 : 2000000; // ₦25,000 then ₦20,000

  const response = await axios.post(
    "https://api.paystack.co/transaction/initialize",
    {
      email: vendor.email,
      amount,
      metadata: {
        vendorId: vendor._id.toString(),
        type: "subscription",
        cycle: isFirstCycle ? "intro" : "renewal",
      },
      callback_url: `${process.env.BACKEND_URL || 'http://localhost:5000'}/api/paystack/callback?vendorId=${vendor._id}`,
    },
    {
      headers: {
        Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
        "Content-Type": "application/json",
      },
    }
  );

  return res.status(200).json({
    success: true,
    paymentUrl: response.data.data.authorization_url,
    reference: response.data.data.reference,
  });
});

const verifySubscription = expressAsyncHandler(async (req, res) => {
  // TODO: Remove this duplicated manual verification logic and fully rely on 
  // SubscriptionService.verifyAndActivate once frontend correctly passes metadata.
  const { reference } = req.query;

  if (!reference) {
    return res.status(400).json({ error: "Payment reference is required" });
  }

  const response = await axios.get(
    `https://api.paystack.co/transaction/verify/${reference}`,
    {
      headers: {
        Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
      },
    }
  );

  const paymentData = response.data.data;

  if (paymentData.status !== "success") {
    return res.status(400).json({ error: "Payment failed" });
  }

  const vendorId = paymentData.metadata?.vendorId;
  const vendor = await Vendor.findById(vendorId);

  if (!vendor) {
    return res.status(404).json({ error: "Vendor not found" });
  }

  const isFirstCycle = !vendor.subscription?.startDate;
  const now = new Date();

  const expiryDate = new Date(now);
  expiryDate.setDate(expiryDate.getDate() + (isFirstCycle ? 90 : 30));

  vendor.subscription = {
    status: "active",
    startDate: isFirstCycle ? now : vendor.subscription?.startDate || now,
    expiresAt: expiryDate,
    plan: isFirstCycle ? "3-month" : "ongoing",
  };

  await vendor.save();

  return res.status(200).json({
    success: true,
    message: "Subscription activated successfully",
    subscription: vendor.subscription,
  });
});

const verifyRegistrationPayment = expressAsyncHandler(async (req, res) => {
  const { reference } = req.query;

  const response = await axios.get(
    `https://api.paystack.co/transaction/verify/${reference}`,
    { headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` } }
  );

  const paymentData = response.data.data;
  const { status, metadata, amount, currency } = paymentData;
  
  if (status !== "success")
    return res.status(400).json({ error: "Payment not successful" });

  const vendor = await Vendor.findByIdAndUpdate(
    metadata.vendorId,
    { registrationFeePaid: true, paystackReference: reference },
    { new: true }
  );

  // Import VendorPayment model
  const VendorPayment = require("../models/vendorPaymentModel");

  // Create vendor payment record
  let vendorPayment = await VendorPayment.findOne({ paystackReference: reference });
  
  if (!vendorPayment) {
    vendorPayment = await VendorPayment.create({
      vendor: metadata.vendorId,
      type: 'registration_fee',
      amount: amount / 100, // Convert from kobo to Naira
      currency: currency,
      paystackReference: reference,
      paymentStatus: 'completed',
      approvalStatus: 'pending',
      paystackResponse: paymentData,
      metadata: {
        vendorEmail: vendor.email,
        vendorName: vendor.name,
        paymentCycle: 'registration',
      },
    });
  }

  // Notify admin
  await Notification.create({
    type: "vendor_payment",
    message: `💳 Vendor ${vendor.name} (${vendor.email}) paid registration fee. Awaiting approval.`,
  });

  res.status(200).json({ 
    success: true, 
    message: "Payment confirmed. Your application is under review.",
    vendorPayment,
  });
});

// Get all vendors
const getAllVendors = expressAsyncHandler(async (req, res) => {
  try {
    const vendors = await Vendor.find().select("-password").lean();

    // Get product stats per vendor
    const stats = await Product.aggregate([
      { $group: {
          _id: "$vendorId",
          productCount: { $sum: 1 },
          totalReviews: { $sum: { $size: "$reviews" } },
          avgRating: { $avg: "$reviews.rating" }
        }
      }
    ]);

    const statsMap = new Map(stats.map(s => [s._id.toString(), s]));

    const vendorsWithStats = vendors.map(v => ({
      ...v,
      productCount: statsMap.get(v._id.toString())?.productCount || 0,
      totalReviews: statsMap.get(v._id.toString())?.totalReviews || 0,
      rating: statsMap.get(v._id.toString())?.avgRating || 0,
    }));

    res.status(200).json({ success: true, vendors: vendorsWithStats });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get vendor profile information
const getVendorInfo = expressAsyncHandler(async (req, res) => {
  try {
    const vendor = await Vendor.findById(req.params.id).select("-password");
    if (!vendor) {
      throw new Error("Invalid vendor ID");
    }

    res.status(200).json({
      success: true,
      vendor,
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});


// Get Admin Profile
const getVendorProfile = expressAsyncHandler(async (req, res) => {
  const vendor = await Vendor.findById(req.vendor._id).select("-password"); 
  if (vendor) {
    res.status(200).json({ success: true, vendor });
  } else {
    return res.status(404).json({ message: "Vendor not found" });
  }
});
// Update vendor profile
const updateVendorProfile = expressAsyncHandler(async (req, res) => {
  try {
    // SECURITY: Use authenticated vendor's ID only — never trust req.body.id
    const vendorId = req.vendor?._id;
    if (!vendorId) {
      return res.status(401).json({ message: "Authentication required" });
    }
    const vendor = await Vendor.findById(vendorId); 
    if (!vendor) {
      return res.status(404).json({ message: "vendor not found" });
    }
    // Update vendor fields with provided data or retain existing values
    vendor.name = req.body.name || vendor.name;
    vendor.description = req.body.description || vendor.description;
    vendor.address = req.body.address || vendor.address;  
    vendor.phoneNumber = req.body.phoneNumber || vendor.phoneNumber;
    vendor.zipCode = req.body.zipCode || vendor.zipCode;
    vendor.email = req.body.email || vendor.email;

    await vendor.save();


    res.status(200).json({
      success: true,
      vendor,
      message: "vendor profile updated successfully!",
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update vendor avatar
const updateVendorAvatar = expressAsyncHandler(async (req, res) => {
  try {
    const vendor = await Vendor.findById(req.params.id);
    if (!vendor) {
      return res.status(404).json({ error: "Vendor not found" });
    }

    if (req.file) {
      // Delete existing avatar from Cloudinary
      if (vendor.avatar?.public_id) {
        await cloudinary.uploader.destroy(vendor.avatar.public_id);
      }

      // Upload new avatar to Cloudinary
      const result = await cloudinary.uploader.upload(req.file.path, {
        folder: "avatars",
        width: 150,
      });

      vendor.avatar = {
        public_id: result.public_id,
        url: result.secure_url,
      };
    }

    await vendor.save();

    res.status(200).json({
      success: true,
      vendor,
      message: "Avatar updated successfully",
    });
  } catch (error) {
    console.error("Error updating vendor avatar:", error);
    res.status(500).json({ error: error.message });
  }
});

// Combined function to get product count and average rating for a vendor
const getVendorStatistics = expressAsyncHandler(async (req, res) => {
  try {
    const vendorId = req.params.id;

    // Use aggregation to compute product count, total reviews, and average rating in one go
    const [stats] = await Product.aggregate([
      { $match: { vendorId: new mongoose.Types.ObjectId(vendorId) } },
      { $unwind: { path: "$reviews", preserveNullAndEmptyArrays: false } },
      {
        $group: {
          _id: null,
          averageRating: { $avg: "$reviews.rating" },
          totalReviews: { $sum: 1 },
          productCount: { $addToSet: "$_id" }
        }
      },
      {
        $project: {
          averageRating: { $round: ["$averageRating", 1] },
          totalReviews: 1,
          productCount: { $size: "$productCount" }
        }
      }
    ]);

    res.status(200).json({
      success: true,
      productCount: stats?.productCount || 0,
      averageRating: stats?.averageRating || 0,
      reviewCount: stats?.totalReviews || 0,
    });
  } catch (error) {
    console.error("Error in vendor statistics:", error);
    res.status(500).json({ error: error.message });
  }
});

//create & update bank info
const createOrUpdateBankInfo = expressAsyncHandler(async (req, res) => {

  try {
    const { vendorId } = req.params;
    const { accountHolderName, bankName, bankAccountNumber, iban } = req.body;

    const vendor = await Vendor.findById(vendorId);
    if (!vendor) return res.status(404).json({ message: "Vendor not found." });

    vendor.vendorBankInfo = { accountHolderName, bankName, bankAccountNumber, iban };
    await vendor.save();

    res.status(200).json(vendor);
  } catch (error) {
    res.status(500).json({ message: "Internal Server Error.", error });
  }
});

// Get all notifications for a vendor
const getVendorNotifications = expressAsyncHandler(async (req, res) => {
  const vendorId = req.vendor?._id || req.query.vendorId;
  if (!vendorId) {
    return res.status(400).json({ message: "Vendor ID required" });
  }

  const notifications = await VendorNotification.find({ vendor: vendorId }).sort({ createdAt: -1 });
  res.status(200).json({ notifications });
});

// Get unread count for vendor
const getVendorNotificationCount = expressAsyncHandler(async (req, res) => {
  const vendorId = req.vendor?._id || req.query.vendorId;

  if (!vendorId) {
    return res.status(400).json({ message: "Vendor ID required" });
  }

  const count = await VendorNotification.countDocuments({ vendor: vendorId, isRead: false });
  res.status(200).json({ count });
});

// Mark a vendor notification as read
const markVendorNotificationAsRead = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;

  await VendorNotification.findByIdAndUpdate(id, { isRead: true });
  res.status(200).json({ message: "Vendor notification marked as read" });
});

// Delete a vendor notification
const deleteVendorNotification = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;

  const deleted = await VendorNotification.findByIdAndDelete(id);
  if (!deleted) {
    return res.status(404).json({ message: "Notification not found" });
  }

  res.status(200).json({ message: "Notification deleted successfully" });
});


module.exports = {
  registerVendor,
  loginVendor,
  forgotVendorPassword,
  resetVendorPassword,
  logoutVendor,
  getAllVendors,
  getVendorInfo,
  getVendorProfile,
  updateVendorProfile,
  updateVendorAvatar,
  getVendorStatistics,
  createOrUpdateBankInfo,
  getVendorNotifications,
  getVendorNotificationCount,
  markVendorNotificationAsRead,
  deleteVendorNotification,
  initiateRegistrationPayment,
  verifyRegistrationPayment,
  initiateSubscription,
  verifySubscription,
};
