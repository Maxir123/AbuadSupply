const expressAsyncHandler = require('express-async-handler');
const mongoose = require('mongoose');
const Vendor = require('../models/vendorModel');
const cloudinary = require('../utils/cloudinary');
const Product = require('../models/productModel');
const Order = require('../models/orderModel');
const Sale = require('../models/saleModel');
const VendorNotification = require('../models/vendorNotificationModel');
const SubscriptionService = require('../services/subscriptionService');
const paystackBankService = require('../services/paystackBankService');
const { z } = require('../core/validate');
const { logAuditSafe } = require('../core/audit');

const PUBLIC_VENDOR_EXCLUDE =
  '-password -resetPasswordToken -resetPasswordExpire -vendorBankInfo -bankDetails -governmentId -utilityBill -cacCertificate -guarantorName -guarantorPhone -guarantorRelationship -clerkUserId -paystackReference';

const updateVendorProfileSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  businessName: z.string().trim().min(1).max(140).optional(),
  description: z.string().trim().max(2000).optional(),
  address: z.string().trim().max(300).optional(),
  state: z.string().trim().max(80).optional(),
  city: z.string().trim().max(80).optional(),
  phoneNumber: z.string().trim().max(25).optional(),
  zipCode: z.union([z.number(), z.string().trim().max(20)]).optional(),
  storeNameColor: z.string().trim().max(30).optional(),
});

const bankInfoSchema = z.object({
  bankCode: z.string().trim().min(2).max(20).optional(),
  bankName: z.string().trim().min(2).max(120).optional(),
  bankAccountNumber: z.string().trim().regex(/^\d{10}$/, 'Account number must be a valid 10-digit NUBAN').optional(),
  accountNumber: z.string().trim().regex(/^\d{10}$/, 'Account number must be a valid 10-digit NUBAN').optional(),
  accountHolderName: z.string().trim().max(120).optional(),
});

// Get supported Nigerian banks for vendor payout setup
const getSupportedBanks = expressAsyncHandler(async (req, res) => {
  const banks = await paystackBankService.getBanks();
  res.status(200).json({ success: true, banks });
});

// Get all approved public vendors (sensitive KYC/bank fields stripped)
const getAllVendors = expressAsyncHandler(async (req, res) => {
  const vendors = await Vendor.find({ status: 'approved', isBlocked: { $ne: true } })
    .select(PUBLIC_VENDOR_EXCLUDE)
    .lean();

  const stats = await Product.aggregate([
    { $lookup: { from: 'reviews', localField: '_id', foreignField: 'product', as: 'reviews' } },
    {
      $group: {
        _id: '$vendorId',
        productCount: { $sum: 1 },
        totalReviews: { $sum: { $size: '$reviews' } },
        avgRating: { $avg: '$reviews.rating' },
      },
    },
  ]);
  const statsMap = new Map(stats.filter((s) => s._id).map((s) => [s._id.toString(), s]));

  const orderStats = await Order.aggregate([
    { $match: { vendorId: { $exists: true, $ne: null }, status: { $nin: ['cancelled', 'failed', 'refunded', 'returned'] } } },
    {
      $group: {
        _id: '$vendorId',
        totalOrders: { $sum: 1 },
      },
    },
  ]);
  const orderStatsMap = new Map(orderStats.filter((o) => o._id).map((o) => [o._id.toString(), o]));

  const dealStats = await Sale.aggregate([
    { $group: { _id: '$vendorId', activeSalesCount: { $sum: 1 } } },
  ]);
  const dealStatsMap = new Map(dealStats.filter((d) => d._id).map((d) => [d._id.toString(), d]));

  const vendorsWithStats = vendors.map((v) => ({
    ...v,
    productCount: statsMap.get(v._id.toString())?.productCount || 0,
    totalReviews: statsMap.get(v._id.toString())?.totalReviews || 0,
    rating: statsMap.get(v._id.toString())?.avgRating || 0,
    totalOrders: orderStatsMap.get(v._id.toString())?.totalOrders || 0,
    activeSalesCount: dealStatsMap.get(v._id.toString())?.activeSalesCount || 0,
  }));

  res.status(200).json({ success: true, vendors: vendorsWithStats });
});

// Get vendor profile information (Public View — never exposes KYC/bank details)
const getVendorInfo = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ success: false, error: 'Invalid vendor ID' });
  }

  const vendor = await Vendor.findById(id).select(PUBLIC_VENDOR_EXCLUDE).lean();
  if (!vendor) {
    return res.status(404).json({ success: false, error: 'Vendor not found' });
  }

  const [stats] = await Product.aggregate([
    { $match: { vendorId: new mongoose.Types.ObjectId(id) } },
    { $lookup: { from: 'reviews', localField: '_id', foreignField: 'product', as: 'reviews' } },
    { $unwind: { path: '$reviews', preserveNullAndEmptyArrays: false } },
    {
      $group: {
        _id: null,
        averageRating: { $avg: '$reviews.rating' },
        totalReviews: { $sum: 1 },
        productCount: { $addToSet: '$_id' },
      },
    },
    {
      $project: {
        averageRating: { $round: ['$averageRating', 1] },
        totalReviews: 1,
        productCount: { $size: '$productCount' },
      },
    },
  ]);

  const joinedDateObj = new Date(vendor.createdAt);
  const joinedDate = joinedDateObj.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });

  return res.status(200).json({
    success: true,
    vendor: {
      ...vendor,
      rating: stats?.averageRating || 0,
      totalReviews: stats?.totalReviews || 0,
      productCount: stats?.productCount || 0,
      followerCount: Array.isArray(vendor.followers) ? vendor.followers.length : 0,
      joinedDate,
    },
  });
});

// Get authenticated Vendor Profile
const getVendorProfile = expressAsyncHandler(async (req, res) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.set('Pragma', 'no-cache');
  res.set('Expires', '0');

  const vendor = await Vendor.findById(req.vendor._id)
    .select('-password -resetPasswordToken -resetPasswordExpire')
    .lean();
  if (!vendor) {
    return res.status(404).json({ success: false, message: 'Vendor not found' });
  }

  const subscriptionInfo = await SubscriptionService.getVendorDashboardDetails(req.vendor._id);
  const Wallet = require('../models/walletModel');
  let wallet = await Wallet.findOne({ vendor: vendor._id }).lean();
  if (!wallet) {
    const newWallet = await Wallet.create({ vendor: vendor._id });
    wallet = newWallet.toObject();
  }

  return res.status(200).json({
    success: true,
    vendor: {
      ...vendor,
      subscriptionDetails: subscriptionInfo,
      wallet,
    },
  });
});

// Update vendor profile (strictly self-owned allowlist)
const updateVendorProfile = expressAsyncHandler(async (req, res) => {
  const vendorId = req.vendor?._id;
  if (!vendorId) {
    return res.status(401).json({ success: false, message: 'Authentication required' });
  }

  const parsed = updateVendorProfileSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      error: parsed.error.issues[0]?.message || 'Invalid vendor profile update',
    });
  }

  const vendor = await Vendor.findById(vendorId).select('-password -resetPasswordToken -resetPasswordExpire');
  if (!vendor) {
    return res.status(404).json({ success: false, message: 'Vendor not found' });
  }

  const { zipCode, ...rest } = parsed.data;
  Object.entries(rest).forEach(([key, val]) => {
    if (val !== undefined) vendor[key] = val;
  });
  if (zipCode !== undefined && zipCode !== '' && !Number.isNaN(Number(zipCode))) {
    vendor.zipCode = Number(zipCode);
  }

  await vendor.save();

  return res.status(200).json({
    success: true,
    vendor,
    message: 'Vendor profile updated successfully!',
  });
});

// Update vendor avatar (strictly self-owned)
const updateVendorAvatar = expressAsyncHandler(async (req, res) => {
  if (req.params.id && req.params.id !== req.vendor._id.toString()) {
    return res.status(403).json({ success: false, error: 'Forbidden: you can only update your own store avatar' });
  }

  const vendor = await Vendor.findById(req.vendor._id).select('-password -resetPasswordToken -resetPasswordExpire');
  if (!vendor) {
    return res.status(404).json({ success: false, error: 'Vendor not found' });
  }

  if (req.file) {
    if (vendor.avatar?.public_id) {
      await cloudinary.uploader.destroy(vendor.avatar.public_id).catch(() => {});
    }

    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder: 'avatars', width: 150 },
        (error, uploadRes) => {
          if (error) reject(error);
          else resolve(uploadRes);
        }
      );
      stream.end(req.file.buffer);
    });

    vendor.avatar = {
      public_id: result.public_id,
      url: result.secure_url,
    };
  }

  await vendor.save();

  return res.status(200).json({
    success: true,
    vendor,
    message: 'Avatar updated successfully',
  });
});

// Update vendor banner (strictly self-owned)
const updateVendorBanner = expressAsyncHandler(async (req, res) => {
  if (req.params.id && req.params.id !== req.vendor._id.toString()) {
    return res.status(403).json({ success: false, error: 'Forbidden: you can only update your own store banner' });
  }

  const vendor = await Vendor.findById(req.vendor._id).select('-password -resetPasswordToken -resetPasswordExpire');
  if (!vendor) {
    return res.status(404).json({ success: false, error: 'Vendor not found' });
  }

  if (req.file) {
    if (vendor.banner?.public_id) {
      await cloudinary.uploader.destroy(vendor.banner.public_id).catch(() => {});
    }

    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder: 'banners', width: 1200 },
        (error, uploadRes) => {
          if (error) reject(error);
          else resolve(uploadRes);
        }
      );
      stream.end(req.file.buffer);
    });

    vendor.banner = {
      public_id: result.public_id,
      url: result.secure_url,
    };
  }

  await vendor.save();

  return res.status(200).json({
    success: true,
    vendor,
    message: 'Banner updated successfully',
  });
});

// Combined function to get product count and average rating for a vendor
const getVendorStatistics = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ success: false, message: 'Invalid vendor ID' });
  }

  const [stats] = await Product.aggregate([
    { $match: { vendorId: new mongoose.Types.ObjectId(id) } },
    { $lookup: { from: 'reviews', localField: '_id', foreignField: 'product', as: 'reviews' } },
    { $unwind: { path: '$reviews', preserveNullAndEmptyArrays: false } },
    {
      $group: {
        _id: null,
        averageRating: { $avg: '$reviews.rating' },
        totalReviews: { $sum: 1 },
        productCount: { $addToSet: '$_id' },
      },
    },
    {
      $project: {
        averageRating: { $round: ['$averageRating', 1] },
        totalReviews: 1,
        productCount: { $size: '$productCount' },
      },
    },
  ]);

  return res.status(200).json({
    productCount: stats?.productCount || 0,
    averageRating: stats?.averageRating || 0,
    reviewCount: stats?.totalReviews || 0,
  });
});

// Create or update verified Paystack bank payout info (strict owner check + paystackBankService)
const createOrUpdateBankInfo = expressAsyncHandler(async (req, res) => {
  const { vendorId } = req.params;
  if (!mongoose.isValidObjectId(vendorId)) {
    return res.status(400).json({ success: false, message: 'Invalid vendor ID' });
  }
  if (vendorId !== req.vendor._id.toString()) {
    return res.status(403).json({ success: false, message: 'Forbidden: you can only update your own bank details' });
  }

  const parsed = bankInfoSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid bank details',
    });
  }

  const acctNumber = parsed.data.bankAccountNumber || parsed.data.accountNumber;
  if (!acctNumber) {
    return res.status(400).json({ success: false, message: '10-digit NUBAN account number is required' });
  }

  const vendor = await Vendor.findById(req.vendor._id).select('-password -resetPasswordToken -resetPasswordExpire');
  if (!vendor) {
    return res.status(404).json({ success: false, message: 'Vendor not found.' });
  }

  let resolvedBankCode = parsed.data.bankCode;
  let resolvedBankName = parsed.data.bankName;

  if (!resolvedBankCode && resolvedBankName) {
    const banks = await paystackBankService.getBanks();
    const q = resolvedBankName.toLowerCase();
    const match = banks.find((b) => b.name?.toLowerCase() === q || b.code === resolvedBankName);
    if (match) {
      resolvedBankCode = match.code;
      resolvedBankName = match.name;
    }
  }

  if (!resolvedBankCode) {
    return res.status(400).json({ success: false, message: 'Valid Nigerian bankCode is required' });
  }

  let resolvedAccountName = parsed.data.accountHolderName;
  let recipient;
  try {
    const resolved = await paystackBankService.resolveAccount(acctNumber, resolvedBankCode);
    resolvedAccountName = resolved.account_name;
    recipient = await paystackBankService.createTransferRecipient(
      resolvedAccountName,
      acctNumber,
      resolvedBankCode
    );
  } catch (paystackError) {
    return res.status(400).json({
      success: false,
      message: 'Failed to verify bank details with Paystack',
      error: paystackError.message,
    });
  }

  const finalBankName = recipient.details?.bank_name || resolvedBankName || resolvedBankCode;
  const recipientCode = recipient.recipient_code;

  vendor.vendorBankInfo = {
    accountHolderName: resolvedAccountName,
    bankName: finalBankName,
    bankAccountNumber: acctNumber,
    recipientCode,
  };
  vendor.bankDetails = {
    bankName: finalBankName,
    bankCode: resolvedBankCode,
    accountName: resolvedAccountName,
    accountNumber: acctNumber,
    recipientCode,
    verified: true,
  };
  vendor.bankDetailsLastUpdatedAt = new Date();
  vendor.bankDetailsLastChangedAt = new Date();
  await vendor.save();

  await logAuditSafe({
    action: 'vendor_bank_updated',
    entity: 'Vendor',
    entityId: vendor._id,
    performedBy: req.vendor,
    req,
    description: `Vendor ${vendor.name} updated verified payout bank (${finalBankName})`,
  });

  return res.status(200).json({
    success: true,
    vendor,
    bankDetails: {
      bankName: finalBankName,
      bankCode: resolvedBankCode,
      accountName: resolvedAccountName,
      accountNumber: `******${acctNumber.slice(-4)}`,
      verified: true,
    },
  });
});

// Get all notifications for authenticated vendor only
const getVendorNotifications = expressAsyncHandler(async (req, res) => {
  const notifications = await VendorNotification.find({ vendor: req.vendor._id }).sort({ createdAt: -1 });
  res.status(200).json({ success: true, notifications });
});

// Get unread count for authenticated vendor only
const getVendorNotificationCount = expressAsyncHandler(async (req, res) => {
  const count = await VendorNotification.countDocuments({ vendor: req.vendor._id, isRead: false });
  res.status(200).json({ success: true, count });
});

// Mark a vendor notification as read (ownership enforced)
const markVendorNotificationAsRead = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ success: false, message: 'Invalid notification ID' });
  }

  const updated = await VendorNotification.findOneAndUpdate(
    { _id: id, vendor: req.vendor._id },
    { isRead: true },
    { new: true }
  );
  if (!updated) {
    return res.status(404).json({ success: false, message: 'Notification not found' });
  }
  return res.status(200).json({ success: true, message: 'Vendor notification marked as read' });
});

// Delete a vendor notification (ownership enforced)
const deleteVendorNotification = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ success: false, message: 'Invalid notification ID' });
  }

  const deleted = await VendorNotification.findOneAndDelete({ _id: id, vendor: req.vendor._id });
  if (!deleted) {
    return res.status(404).json({ success: false, message: 'Notification not found' });
  }

  return res.status(200).json({ success: true, message: 'Notification deleted successfully' });
});

module.exports = {
  getSupportedBanks,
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
