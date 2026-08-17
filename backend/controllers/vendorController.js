const { Readable } = require("stream");
const validator = require("validator");
const expressAsyncHandler = require("express-async-handler");
const Vendor = require("../models/vendorModel");
const createVendorToken = require("../utils/vendorToken");
const cloudinary = require("../utils/cloudinary");
const crypto = require("crypto");
const sendEmail = require("../utils/sendEmail");
const { buildEmailTemplate } = require("../utils/emailTemplate");
const Product = require("../models/productModel");
const Order = require("../models/orderModel");
const Sale = require("../models/saleModel");
const Notification = require("../models/notificationModel");
const VendorNotification = require("../models/vendorNotificationModel"); 
const SubscriptionService = require("../services/subscriptionService");
const axios = require("axios");
const mongoose = require('mongoose');
const { AUTH_MESSAGES } = require("../utils/errorMessages");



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

  const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/vendor/reset-password/${resetToken}`;
  const bodyHtml = `
    <p style="margin:0 0 16px;color:#374151;font-size:16px;">Hi <strong>${vendor.name || 'Vendor'}</strong>,</p>
    <p style="margin:0 0 24px;color:#6b7280;font-size:14px;">You requested a password reset for your AbuadSupply vendor account. Click below to set a new password.</p>
    <a href="${resetUrl}" style="display:inline-block;background:#10b981;color:#ffffff;font-weight:600;padding:12px 24px;border-radius:8px;text-decoration:none;font-size:14px;">Reset Password →</a>
    <p style="margin:24px 0 0;color:#9ca3af;font-size:12px;">If you didn't request this, you can safely ignore this email.</p>
  `;

  await sendEmail({
    to: vendor.email,
    subject: "Vendor Password Reset",
    html: buildEmailTemplate({ title: 'Reset Your Password', body: bodyHtml, preheader: 'Reset your AbuadSupply vendor password.' }),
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


// Get all vendors
const getAllVendors = expressAsyncHandler(async (req, res) => {
  try {
    const vendors = await Vendor.find().select("-password").lean();

    // Get product stats per vendor
    const stats = await Product.aggregate([
      { $lookup: { from: 'reviews', localField: '_id', foreignField: 'product', as: 'reviews' } },
      { $group: {
          _id: "$vendorId",
          productCount: { $sum: 1 },
          totalReviews: { $sum: { $size: "$reviews" } },
          avgRating: { $avg: "$reviews.rating" }
        }
      }
    ]);
    const statsMap = new Map(stats.map(s => [s._id.toString(), s]));

    // Get order stats per vendor
    const orderStats = await Order.aggregate([
      { $match: { vendorId: { $exists: true, $ne: null }, status: { $nin: ["cancelled", "failed", "refunded", "returned"] } } },
      { $group: {
          _id: "$vendorId",
          totalOrders: { $sum: 1 },
          totalSales: { $sum: "$totalPrice" }
        }
      }
    ]);
    const orderStatsMap = new Map(orderStats.map(o => [o._id.toString(), o]));

    // Get deals (sales) stats per vendor
    const dealStats = await Sale.aggregate([
      { $group: {
          _id: "$vendorId",
          activeSalesCount: { $sum: 1 }
        }
      }
    ]);
    const dealStatsMap = new Map(dealStats.map(d => [d._id.toString(), d]));

    const vendorsWithStats = vendors.map(v => ({
      ...v,
      productCount: statsMap.get(v._id.toString())?.productCount || 0,
      totalReviews: statsMap.get(v._id.toString())?.totalReviews || 0,
      rating: statsMap.get(v._id.toString())?.avgRating || 0,
      totalOrders: orderStatsMap.get(v._id.toString())?.totalOrders || 0,
      totalSales: orderStatsMap.get(v._id.toString())?.totalSales || 0,
      activeSalesCount: dealStatsMap.get(v._id.toString())?.activeSalesCount || 0,
    }));

    res.status(200).json({ success: true, vendors: vendorsWithStats });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get vendor profile information (Public View)
const getVendorInfo = expressAsyncHandler(async (req, res) => {
  try {
    const vendor = await Vendor.findById(req.params.id).select("-password").lean();
    if (!vendor) {
      throw new Error("Invalid vendor ID");
    }

    // Compute stats for this vendor
    const [stats] = await Product.aggregate([
      { $match: { vendorId: new mongoose.Types.ObjectId(req.params.id) } },
      { $lookup: { from: 'reviews', localField: '_id', foreignField: 'product', as: 'reviews' } },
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

    // Format joinedDate
    const joinedDateObj = new Date(vendor.createdAt);
    const joinedDate = joinedDateObj.toLocaleDateString("en-US", { month: "short", year: "numeric" });

    res.status(200).json({
      success: true,
      vendor: {
        ...vendor,
        rating: stats?.averageRating || 0,
        totalReviews: stats?.totalReviews || 0,
        productCount: stats?.productCount || 0,
        followerCount: 0, // Mock for now until followers feature exists
        joinedDate,
      }
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});


// Get Admin Profile
const getVendorProfile = expressAsyncHandler(async (req, res) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.set('Pragma', 'no-cache');
  res.set('Expires', '0');

  const vendor = await Vendor.findById(req.vendor._id).select("-password").lean(); 
  if (vendor) {
    const subscriptionInfo = await SubscriptionService.getVendorDashboardDetails(req.vendor._id);
    const Wallet = require("../models/walletModel");
    let wallet = await Wallet.findOne({ vendor: vendor._id }).lean();
    if (!wallet) {
      // Create empty wallet fallback if not exists
      const newWallet = await Wallet.create({ vendor: vendor._id });
      wallet = newWallet.toObject();
    }
    res.status(200).json({ 
      success: true, 
      vendor: {
        ...vendor,
        subscriptionDetails: subscriptionInfo,
        wallet
      }
    });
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
    if (req.body.storeNameColor) {
      vendor.storeNameColor = req.body.storeNameColor;
    }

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
      const uploadPromise = new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          { folder: "avatars", width: 150 },
          (error, result) => {
            if (error) reject(error);
            else resolve(result);
          }
        );
        stream.end(req.file.buffer);
      });
      const result = await uploadPromise;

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

// Update vendor banner
const updateVendorBanner = expressAsyncHandler(async (req, res) => {
  try {
    const vendor = await Vendor.findById(req.params.id);
    if (!vendor) {
      return res.status(404).json({ error: "Vendor not found" });
    }

    if (req.file) {
      // Delete existing banner from Cloudinary
      if (vendor.banner?.public_id) {
        await cloudinary.uploader.destroy(vendor.banner.public_id);
      }

      // Upload new banner to Cloudinary
      const uploadPromise = new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          { folder: "banners", width: 1200 },
          (error, result) => {
            if (error) reject(error);
            else resolve(result);
          }
        );
        stream.end(req.file.buffer);
      });
      const result = await uploadPromise;

      vendor.banner = {
        public_id: result.public_id,
        url: result.secure_url,
      };
    }

    await vendor.save();

    res.status(200).json({
      success: true,
      vendor,
      message: "Banner updated successfully"
    });
  } catch (error) {
    console.error("Error updating vendor banner:", error);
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
      { $lookup: { from: 'reviews', localField: '_id', foreignField: 'product', as: 'reviews' } },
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
    const { accountHolderName, bankName, bankAccountNumber } = req.body;

    const vendor = await Vendor.findById(vendorId);
    if (!vendor) return res.status(404).json({ message: "Vendor not found." });

    const { createTransferRecipient } = require('../utils/paystack');
    
    // Convert generic bank name to Paystack bank_code if needed.
    // For now, assuming bankName comes as bank_code from frontend, or we just pass it to paystack.
    // If not, we might need a bank resolution step. Assuming it's already a code or paystack handles it if name is exact.
    // The spec says: we pass the fields directly.
    let recipientCode = vendor.vendorBankInfo?.recipientCode || null;
    
    try {
      const recipient = await createTransferRecipient(
        accountHolderName,
        bankAccountNumber,
        bankName
      );
      recipientCode = recipient.recipient_code;
    } catch (paystackError) {
      console.error("Paystack recipient error:", paystackError.message);
      // We'll still save the details even if paystack fails, but warn the user.
      // But actually, it's safer to fail the update if recipient creation fails.
      return res.status(400).json({ message: "Failed to verify bank details with Paystack", error: paystackError.message });
    }

    vendor.vendorBankInfo = { 
      accountHolderName, 
      bankName, 
      bankAccountNumber, 
      recipientCode 
    };
    vendor.bankDetailsLastUpdatedAt = new Date();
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
  getAllVendors,
  getVendorInfo,
  getVendorProfile,
  updateVendorProfile,
  updateVendorAvatar,
  updateVendorBanner,
  getVendorStatistics,
  createOrUpdateBankInfo,
  getVendorNotifications,
  getVendorNotificationCount,
  markVendorNotificationAsRead,
  deleteVendorNotification,
};
