const mongoose = require('mongoose');
const expressAsyncHandler = require('express-async-handler');
const cloudinary = require('../utils/cloudinary');
const User = require('../models/userModel');
const Product = require('../models/productModel');
const Notification = require('../models/notificationModel');
const Wishlist = require('../models/wishlistModel');
const badgeService = require('../services/badgeService');
const { getClerkClient, getPrimaryEmailInfo } = require('../core/permissions');
const { z, isSafePublicUrl } = require('../core/validate');

const SAFE_USER_SELECT = '-password -resetPasswordToken -resetPasswordExpire';

const updateProfileSchema = z.object({
  name: z.string().trim().min(1, 'Name cannot be empty').max(100).optional(),
  phoneNumber: z.string().trim().max(25).optional(),
});

const addressSchema = z.object({
  country: z.string().trim().min(1).max(80).default('Nigeria'),
  state: z.string().trim().min(1, 'State is required').max(80),
  city: z.string().trim().min(1, 'City is required').max(80),
  street: z.string().trim().max(250).optional(),
  address1: z.string().trim().max(250).optional(),
  address2: z.string().trim().max(250).optional(),
  zipCode: z.union([z.number(), z.string().trim().max(20)]).optional(),
  addressType: z.string().trim().max(40).default('Home'),
  deliveryType: z.enum(['delivery', 'pickup']).default('delivery'),
  phoneNumber: z.string().trim().max(25).optional(),
  landmark: z.string().trim().max(150).optional(),
  isDefault: z.boolean().optional(),
});

const paymentMethodSchema = z.object({
  type: z.enum(['card', 'bank', 'paystack', '']).default('paystack'),
  lastFour: z.string().trim().max(4).default(''),
  cardBrand: z.string().trim().max(40).default(''),
  expiryMonth: z.string().trim().max(4).default(''),
  expiryYear: z.string().trim().max(4).default(''),
  paystackAuthorization: z.record(z.string(), z.unknown()).nullable().optional(),
});

// Update authenticated user profile (allowlist fields only; Clerk remains auth source)
const updateUserProfile = expressAsyncHandler(async (req, res) => {
  const userId = req.user?._id;
  if (!userId) {
    return res.status(401).json({ success: false, message: 'Authentication required' });
  }

  const parsed = updateProfileSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid profile fields',
    });
  }

  const user = await User.findById(userId).select(SAFE_USER_SELECT);
  if (!user) {
    return res.status(404).json({ success: false, message: 'User not found' });
  }

  if (parsed.data.name !== undefined) user.name = parsed.data.name;
  if (parsed.data.phoneNumber !== undefined) user.phoneNumber = parsed.data.phoneNumber;

  await user.save();

  if (user.clerkUserId) {
    try {
      const Vendor = require('../models/vendorModel');
      const Admin = require('../models/adminModel');
      const updateData = { name: user.name, phoneNumber: user.phoneNumber };
      await Vendor.updateMany({ clerkUserId: user.clerkUserId }, { $set: updateData });
      await Admin.updateMany({ clerkUserId: user.clerkUserId }, { $set: updateData });
    } catch (syncError) {
      console.error('Profile Sync Error:', syncError.message);
    }
  }

  res.status(200).json({
    success: true,
    user,
    message: 'User profile updated successfully!',
  });
});

// Get user summary (returns full safe profile to self/admin, public fields only otherwise)
const getUser = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ success: false, message: 'Invalid user ID' });
  }

  const user = await User.findById(id).select(SAFE_USER_SELECT).lean();
  if (!user) {
    return res.status(404).json({ success: false, message: "User doesn't exist" });
  }

  const isSelf = req.user?._id?.toString() === id.toString();
  const isAdminActor = Boolean(req.admin);

  if (!isSelf && !isAdminActor) {
    return res.status(200).json({
      success: true,
      user: {
        _id: user._id,
        name: user.name,
        avatar: user.avatar,
        createdAt: user.createdAt,
      },
      message: 'User fetched successfully',
    });
  }

  return res.status(200).json({
    success: true,
    user,
    message: 'User fetched successfully',
  });
});

// Update user avatar (strictly self-owned)
const updateUserAvatar = expressAsyncHandler(async (req, res) => {
  const targetId = req.params.id;
  const requesterId = req.user?._id?.toString();

  if (!requesterId) {
    return res.status(401).json({ success: false, error: 'Authentication required' });
  }
  if (targetId && targetId !== requesterId) {
    return res.status(403).json({ success: false, error: 'Forbidden: you can only update your own avatar' });
  }

  const user = await User.findById(requesterId).select(SAFE_USER_SELECT);
  if (!user) {
    return res.status(404).json({ success: false, error: 'User not found' });
  }

  if (req.file) {
    if (user.avatar?.public_id && !user.avatar.public_id.startsWith('clerk_')) {
      await cloudinary.uploader.destroy(user.avatar.public_id).catch(() => {});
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

    user.avatar = {
      public_id: result.public_id,
      url: result.secure_url,
    };
  }

  await user.save();

  if (user.clerkUserId && user.avatar?.url) {
    const Vendor = require('../models/vendorModel');
    const Admin = require('../models/adminModel');
    await Vendor.updateMany({ clerkUserId: user.clerkUserId }, { $set: { 'avatar.url': user.avatar.url } }).catch(() => {});
    await Admin.updateMany({ clerkUserId: user.clerkUserId }, { $set: { 'avatar.url': user.avatar.url } }).catch(() => {});
  }

  return res.status(200).json({
    success: true,
    user,
    message: 'Avatar updated successfully',
  });
});

// Add user address (validated allowlist, nationwide delivery/pickup)
const addUserAddress = expressAsyncHandler(async (req, res) => {
  const parsed = addressSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      error: parsed.error.issues[0]?.message || 'Invalid address data',
    });
  }

  const user = await User.findById(req.user._id).select(SAFE_USER_SELECT);
  if (!user) {
    return res.status(404).json({ success: false, error: 'User not found' });
  }

  const { address1, address2, street, zipCode, ...rest } = parsed.data;
  const normalizedStreet = street || [address1, address2].filter(Boolean).join(', ');
  const numericZip = zipCode !== undefined && zipCode !== '' && !Number.isNaN(Number(zipCode))
    ? Number(zipCode)
    : undefined;

  if (rest.isDefault) {
    user.addresses.forEach((addr) => {
      addr.isDefault = false;
    });
  }

  user.addresses.push({
    ...rest,
    street: normalizedStreet,
    ...(numericZip !== undefined ? { zipCode: numericZip } : {}),
  });

  await user.save();

  return res.status(200).json({
    success: true,
    user,
    message: 'Address added successfully',
  });
});

// Delete user address
const deleteUserAddress = expressAsyncHandler(async (req, res) => {
  const userId = req.user._id;
  const addressId = req.params.id;
  if (!mongoose.isValidObjectId(addressId)) {
    return res.status(400).json({ success: false, error: 'Invalid address ID' });
  }

  await User.updateOne(
    { _id: userId },
    { $pull: { addresses: { _id: addressId } } }
  );

  const user = await User.findById(userId).select(SAFE_USER_SELECT);

  return res.status(200).json({ success: true, user, message: 'Address deleted successfully' });
});

// Add tokenized payment method metadata (never raw card PAN/CVV)
const addPaymentMethod = expressAsyncHandler(async (req, res) => {
  const parsed = paymentMethodSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      error: parsed.error.issues[0]?.message || 'Invalid payment method data',
    });
  }

  const user = await User.findById(req.user._id).select(SAFE_USER_SELECT);
  if (!user) {
    return res.status(404).json({ success: false, error: 'User not found' });
  }

  user.paymentMethod = {
    type: parsed.data.type,
    lastFour: parsed.data.lastFour,
    cardBrand: parsed.data.cardBrand,
    expiryMonth: parsed.data.expiryMonth,
    expiryYear: parsed.data.expiryYear,
    paystackAuthorization: parsed.data.paystackAuthorization || null,
  };
  await user.save();

  return res.status(200).json({
    success: true,
    user,
    message: 'Payment method added successfully',
  });
});

// Delete payment method
const deletePaymentMethod = expressAsyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select(SAFE_USER_SELECT);
  if (!user) {
    return res.status(404).json({ success: false, error: 'User not found' });
  }

  user.paymentMethod = {
    type: '',
    lastFour: '',
    cardBrand: '',
    expiryMonth: '',
    expiryYear: '',
    paystackAuthorization: null,
  };
  await user.save();

  return res.status(200).json({
    success: true,
    user,
    message: 'Payment method deleted successfully',
  });
});

// Toggle product in wishlist
const toggleWishlist = expressAsyncHandler(async (req, res) => {
  const userId = req.user._id;
  const { productId } = req.body;

  if (!mongoose.isValidObjectId(productId)) {
    return res.status(400).json({ success: false, message: 'Valid productId is required' });
  }

  const product = await Product.findById(productId).populate('vendorId', 'subscriptionPlan isVerified');
  if (!product) {
    return res.status(404).json({ success: false, message: 'Product not found' });
  }

  let wishlist = await Wishlist.findOne({ user: userId });
  if (!wishlist) {
    wishlist = await Wishlist.create({ user: userId, items: [] });
  }

  const existingIndex = wishlist.items.findIndex(
    (item) => item.product.toString() === productId.toString()
  );

  let message = '';
  if (existingIndex >= 0) {
    wishlist.items.splice(existingIndex, 1);
    message = 'Product removed from wishlist';
  } else {
    wishlist.items.push({ product: productId });
    message = 'Product added to wishlist';
  }

  await wishlist.save();
  await badgeService.refreshProductBadges(product, product.vendorId || null);

  return res.status(200).json({ success: true, message, wishlist });
});

/**
 * POST /api/users/sync
 * Syncs Clerk-authenticated identity into MongoDB using Clerk-verified email only.
 * Never allows client-supplied email to hijack another existing Clerk account.
 */
const syncUser = expressAsyncHandler(async (req, res) => {
  const clerkUserId = req.auth?.userId;
  if (!clerkUserId) {
    return res.status(401).json({ success: false, error: 'Clerk user ID missing' });
  }

  let clerkUser;
  try {
    clerkUser = await getClerkClient().users.getUser(clerkUserId);
  } catch (err) {
    return res.status(401).json({ success: false, error: 'Unable to verify Clerk identity' });
  }

  const { email: verifiedEmail, isVerified } = getPrimaryEmailInfo(clerkUser);
  if (!verifiedEmail) {
    return res.status(400).json({ success: false, error: 'Verified email missing on Clerk account' });
  }

  const rawName = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 100) : '';
  const clerkName = [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(' ').trim();
  const safeName = rawName || clerkName || verifiedEmail.split('@')[0];
  const rawPhone = typeof req.body?.phoneNumber === 'string' ? req.body.phoneNumber.trim().slice(0, 25) : '';
  const rawAvatar = typeof req.body?.avatar === 'string' && isSafePublicUrl(req.body.avatar)
    ? req.body.avatar
    : (typeof clerkUser.imageUrl === 'string' && isSafePublicUrl(clerkUser.imageUrl) ? clerkUser.imageUrl : '');

  let user = await User.findOne({ clerkUserId });

  if (!user) {
    if (!isVerified) {
      return res.status(403).json({
        success: false,
        error: 'Please verify your primary email in Clerk before syncing your account.',
      });
    }

    // Only bind an unbound record matching Clerk's verified primary email
    user = await User.findOne({
      email: verifiedEmail,
      $or: [{ clerkUserId: { $exists: false } }, { clerkUserId: null }, { clerkUserId: '' }],
    });

    if (!user) {
      const collision = await User.findOne({ email: verifiedEmail }).select('_id clerkUserId');
      if (collision && collision.clerkUserId && collision.clerkUserId !== clerkUserId) {
        return res.status(409).json({
          success: false,
          error: 'An account with this email is already bound to another Clerk login.',
        });
      }
    }
  }

  if (user) {
    user.clerkUserId = clerkUserId;
    if (safeName) user.name = safeName;
    if (rawPhone) user.phoneNumber = rawPhone;
    if (rawAvatar && (!user.avatar?.url || user.avatar.url.includes('clerk'))) {
      user.avatar = { public_id: `clerk_${clerkUserId}`, url: rawAvatar };
    }
    await user.save();
  } else {
    const avatarData = rawAvatar
      ? { public_id: `clerk_${clerkUserId}`, url: rawAvatar }
      : { public_id: 'default_avatar', url: 'https://res.cloudinary.com/demo/image/upload/v1/avatars/default.png' };

    user = await User.create({
      clerkUserId,
      name: safeName,
      email: verifiedEmail,
      avatar: avatarData,
      phoneNumber: rawPhone,
      role: 'user',
    });

    await Notification.create({
      type: 'new_user',
      message: `New user registered: ${user.name}`,
    }).catch(() => {});

    const { sendWelcomeEmail } = require('../utils/userEmailHelper');
    sendWelcomeEmail(user.email, user.name).catch((err) =>
      console.error('[syncUser] Welcome email error:', err.message)
    );
  }

  return res.status(200).json({
    success: true,
    user: {
      _id: user._id,
      clerkUserId: user.clerkUserId,
      name: user.name,
      email: user.email,
      avatar: user.avatar,
      role: user.role,
      phoneNumber: user.phoneNumber,
      addresses: user.addresses,
      paymentMethod: user.paymentMethod,
      createdAt: user.createdAt,
    },
  });
});

/**
 * GET /api/users/me
 */
const getCurrentUser = expressAsyncHandler(async (req, res) => {
  const user = req.user;
  if (!user) {
    return res.status(404).json({ success: false, error: 'User not found' });
  }

  const Vendor = require('../models/vendorModel');
  const VendorApplication = require('../models/vendorApplicationModel');

  const [vendor, vendorApplication] = await Promise.all([
    Vendor.findOne({ clerkUserId: user.clerkUserId }).select('status name businessName').lean(),
    VendorApplication.findOne({ user: user._id }).sort({ createdAt: -1 }).select('status').lean(),
  ]);

  return res.status(200).json({
    success: true,
    user: {
      _id: user._id,
      clerkId: user.clerkUserId,
      name: user.name,
      email: user.email,
      avatar: user.avatar,
      role: user.role,
      phoneNumber: user.phoneNumber,
      addresses: user.addresses,
      paymentMethod: user.paymentMethod,
      createdAt: user.createdAt,
      vendorStatus: vendor?.status || null,
      vendorName: vendor?.businessName || vendor?.name || null,
      vendorApplicationStatus: vendorApplication?.status || null,
      followingVendors: user.followingVendors || [],
    },
  });
});

// Follow a vendor (atomic $addToSet prevents duplicates)
const followVendor = expressAsyncHandler(async (req, res) => {
  const userId = req.user?._id;
  const { vendorId } = req.params;

  if (!userId) return res.status(401).json({ success: false, message: 'Authentication required' });
  if (!mongoose.isValidObjectId(vendorId)) {
    return res.status(400).json({ success: false, message: 'Invalid vendor ID' });
  }

  const Vendor = require('../models/vendorModel');
  const [vendor, user] = await Promise.all([
    Vendor.findByIdAndUpdate(vendorId, { $addToSet: { followers: userId } }, { new: true }).select('followers'),
    User.findByIdAndUpdate(userId, { $addToSet: { followingVendors: vendorId } }, { new: true }).select('_id'),
  ]);

  if (!vendor) return res.status(404).json({ success: false, message: 'Vendor not found' });
  if (!user) return res.status(404).json({ success: false, message: 'User not found' });

  return res.status(200).json({
    success: true,
    message: 'Successfully followed vendor',
    followerCount: vendor.followers.length,
  });
});

// Unfollow a vendor (atomic $pull)
const unfollowVendor = expressAsyncHandler(async (req, res) => {
  const userId = req.user?._id;
  const { vendorId } = req.params;

  if (!userId) return res.status(401).json({ success: false, message: 'Authentication required' });
  if (!mongoose.isValidObjectId(vendorId)) {
    return res.status(400).json({ success: false, message: 'Invalid vendor ID' });
  }

  const Vendor = require('../models/vendorModel');
  const [vendor, user] = await Promise.all([
    Vendor.findByIdAndUpdate(vendorId, { $pull: { followers: userId } }, { new: true }).select('followers'),
    User.findByIdAndUpdate(userId, { $pull: { followingVendors: vendorId } }, { new: true }).select('_id'),
  ]);

  if (!vendor) return res.status(404).json({ success: false, message: 'Vendor not found' });
  if (!user) return res.status(404).json({ success: false, message: 'User not found' });

  return res.status(200).json({
    success: true,
    message: 'Successfully unfollowed vendor',
    followerCount: vendor.followers.length,
  });
});

module.exports = {
  updateUserProfile,
  updateUserAvatar,
  addUserAddress,
  deleteUserAddress,
  getUser,
  addPaymentMethod,
  deletePaymentMethod,
  toggleWishlist,
  syncUser,
  getCurrentUser,
  followVendor,
  unfollowVendor,
};
