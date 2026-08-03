const expressAsyncHandler = require("express-async-handler");
const userToken = require("../utils/userToken");
const cloudinary = require("../utils/cloudinary");
const validator = require("validator");
const User = require("../models/userModel");
const Notification = require("../models/notificationModel");
const crypto = require("crypto");
const sendEmail = require("../utils/sendEmail");
const { buildEmailTemplate } = require("../utils/emailTemplate");
const { AUTH_MESSAGES } = require("../utils/errorMessages");
const Wishlist = require("../models/wishlistModel");
const badgeService = require("../services/badgeService");
const { ensureUserHasReferralCode } = require("./referralController");

const registerUser = expressAsyncHandler(async (req, res) => {
  const { name, email, password, avatar } = req.body;

  if (!name || !email || !password || (!avatar && !req.file) || !validator.isEmail(email)) {
    res.status(400).json({ error: "Invalid input data" });
    return;
  }

  try {
    const userExists = await User.findOne({ email });
    if (userExists) {
      res.status(400).json({ error: "User already exists" });
      return;
    }

    // Upload avatar to Cloudinary
    let myCloud;
    if (req.file) {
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
      myCloud = await uploadPromise;
    } else {
      myCloud = await cloudinary.uploader.upload(avatar, { folder: "avatars", width: 150 });
    }

    const newUser = {
      name,
      email,
      password,
      avatar: {
        public_id: myCloud.public_id,
        url: myCloud.secure_url,
      },
    };

    // Capture referral code from query param (?ref=CODE)
    const refCode = req.body.referralCode || req.query.ref;
    if (refCode) {
      const referrer = await User.findOne({ referralCode: refCode });
      if (referrer) {
        newUser.referredBy = referrer._id;
      }
    }

    const user = await User.create(newUser);
    // Assign a unique referral code immediately upon creation
    await ensureUserHasReferralCode(user._id);

    const token = userToken(res, user._id);
    
    // Create a notification for admins when new user registers
    await Notification.create({
      type: "new_user",
      message: `👤 New user registered: ${name}`,
    });

    // --- NEW: Send Welcome Email ---
    const { sendWelcomeEmail } = require('../utils/userEmailHelper');
    sendWelcomeEmail(user.email, user.name).catch(err => console.error('[registerUser] Welcome email error:', err.message));

    res.status(201).json({ success: true, user, token, message: "User registered successfully" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Server error" });
  }
});

// Log in user
const loginUser = expressAsyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400).json({ error: "All fields must be filled" });
    return;
  }

  const user = await User.findOne({ email });
  if (!user || !(await user.matchPassword(password))) {
    return res.status(401).json({ error: AUTH_MESSAGES.INVALID_CREDENTIALS });
  }

  userToken(res, user._id);
  res.status(200).json({
    success: true,
    user,
    message: "User logged in successfully!",
  });
});

// Forgot PWD
const forgotPassword = expressAsyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email });
  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }

  // Generate reset token
  const resetToken = crypto.randomBytes(20).toString("hex");

  user.resetPasswordToken = crypto.createHash("sha256").update(resetToken).digest("hex");
  user.resetPasswordExpire = Date.now() + 15 * 60 * 1000; // 15 minutes
  await user.save();

  const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/user/reset-password/${resetToken}`;
  const bodyHtml = `
    <p style="margin:0 0 16px;color:#374151;font-size:16px;">Hi <strong>${user.name || 'User'}</strong>,</p>
    <p style="margin:0 0 24px;color:#6b7280;font-size:14px;">You requested a password reset for your AbuadSupply account. Click below to set a new password.</p>
    <a href="${resetUrl}" style="display:inline-block;background:#10b981;color:#ffffff;font-weight:600;padding:12px 24px;border-radius:8px;text-decoration:none;font-size:14px;">Reset Password →</a>
    <p style="margin:24px 0 0;color:#9ca3af;font-size:12px;">If you didn't request this, you can safely ignore this email.</p>
  `;

  await sendEmail({
    to: user.email,
    subject: "Password Reset",
    html: buildEmailTemplate({ title: 'Reset Your Password', body: bodyHtml, preheader: 'Reset your AbuadSupply password.' }),
  });

  res.status(200).json({ message: "Password reset email sent" });
});

// Reset Password 
const resetPassword = expressAsyncHandler(async (req, res) => {
  const { token } = req.params;
  const { password } = req.body;

  const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpire: { $gt: Date.now() },
  });

  if (!user) {
    return res.status(400).json({ error: "Token is invalid or has expired" });
  }

  user.password = password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpire = undefined;

  await user.save();

  res.status(200).json({ message: "Password reset successful!" });
});

// Log out user
const logoutUser = (req, res) => {
  res.cookie("user_token", null, {
    httpOnly: true,
    expires: new Date(0),
  });
  res.status(200).json({ user: {}, message: "Logged out successfully" });
};

// Update user profile
const updateUserProfile = expressAsyncHandler(async (req, res) => {
  try {
    // SECURITY: Use authenticated user's ID only — never trust req.body.id
    const userId = req.user?._id;
    if (!userId) {
      return res.status(401).json({ message: "Authentication required" });
    }
    const user = await User.findById(userId); 
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    user.name = req.body.name || user.name;
    user.email = req.body.email || user.email;
    user.phoneNumber = req.body.phoneNumber || user.phoneNumber;

    if (req.body.password) {
      user.password = req.body.password; 
    }

    await user.save();

    // --- NEW: Sync profile changes to Vendor and Admin models if they exist ---
    if (user.clerkUserId) {
      try {
        const Vendor = require("../models/vendorModel");
        const Admin = require("../models/adminModel");
        const updateData = { name: user.name, email: user.email, phoneNumber: user.phoneNumber };
        await Vendor.updateMany({ clerkUserId: user.clerkUserId }, { $set: updateData });
        await Admin.updateMany({ clerkUserId: user.clerkUserId }, { $set: updateData });
      } catch (syncError) {
        console.error("Profile Sync Error:", syncError);
        return res.status(500).json({ error: "Failed to sync profile updates to all roles: " + syncError.message });
      }
    }

    res.status(200).json({
      success: true,
      user,
      message: "User profile updated successfully!",
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get user by user-id
const getUser = expressAsyncHandler(async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      res.status(400).json({ message: "User doesn't exist" });
    }
    res.status(200).json({
      success: true,
      user,
      message: "User fetched successfully",
    });
  } catch (error) {
    res.status(500).json({ message: "User not found" });
  }
});

// Update user avatar
const updateUserAvatar = expressAsyncHandler(async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    if (req.file) {
      // Delete existing avatar from Cloudinary
      if (user.avatar?.public_id) {
        await cloudinary.uploader.destroy(user.avatar.public_id);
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

      user.avatar = {
        public_id: result.public_id,
        url: result.secure_url,
      };
    }

    await user.save();

    // --- NEW: Sync avatar changes to Vendor and Admin models if they exist ---
    if (user.clerkUserId && user.avatar) {
      try {
        const Vendor = require("../models/vendorModel");
        const Admin = require("../models/adminModel");
        await Vendor.updateMany({ clerkUserId: user.clerkUserId }, { $set: { "avatar.url": user.avatar.url } });
        await Admin.updateMany({ clerkUserId: user.clerkUserId }, { $set: { "avatar.url": user.avatar.url } });
      } catch (syncError) {
        console.error("Avatar Sync Error:", syncError);
        return res.status(500).json({ error: "Failed to sync avatar updates to all roles: " + syncError.message });
      }
    }

    res.status(200).json({
      success: true,
      user,
      message: "Avatar updated successfully",
    });
  } catch (error) {
    console.error("Error updating user avatar:", error);
    res.status(500).json({ error: error.message });
  }
});

// Add user address
const addUserAddress = expressAsyncHandler(async (req, res) => {
  console.log("BODY", req.body)
  console.log("USER ID", req.user.id)
  try {
    const user = await User.findById(req.user.id);

    // If new address is set as default, unset default on all existing addresses
    if (req.body.isDefault) {
      user.addresses.forEach((addr) => {
        addr.isDefault = false;
      });
    }

    user.addresses.push(req.body);

    await user.save();

    res.status(200).json({
      success: true,
      user,
      message: "Address added successfully",
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete user address
const deleteUserAddress = expressAsyncHandler(async (req, res) => {
  try {
    const userId = req.user._id;
    const addressId = req.params.id;

    await User.updateOne(
      {
        _id: userId,
      },
      { $pull: { addresses: { _id: addressId } } }
    );

    const user = await User.findById(userId);

    res.status(200).json({ success: true, user, message: "Address deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update user password
const updateUserPassword = expressAsyncHandler(async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("+password");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const { oldPassword, newPassword, confirmPassword } = req.body;

    if (!oldPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({ message: "All password fields are required" });
    }

    const passwordMatch = await user.matchPassword(oldPassword);
    if (!passwordMatch) {
      return res.status(400).json({ message: "Old password is incorrect!" });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({ message: "Passwords do not match!" });
    }

    user.password = newPassword;
    await user.save();

    res.status(200).json({
      success: true,
      message: "Password updated successfully",
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Add payment method (tokenized - no raw card details stored)
const addPaymentMethod = expressAsyncHandler(async (req, res) => {
  const { type, lastFour, cardBrand, expiryMonth, expiryYear, paystackAuthorization, stripePaymentMethodId } = req.body;
  const userId = req.user.id;

  try {
    const user = await User.findById(userId);
    if (!user) {
      res.status(404);
      throw new Error("User not found");
    }

    user.paymentMethod = {
      type: type || "card",
      lastFour: lastFour || "",
      cardBrand: cardBrand || "",
      expiryMonth: expiryMonth || "",
      expiryYear: expiryYear || "",
      paystackAuthorization: paystackAuthorization || null,
      stripePaymentMethodId: stripePaymentMethodId || "",
    };
    await user.save();

    res.status(200).json({
      success: true,
      user,
      message: "Payment method added successfully",
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete payment method
const deletePaymentMethod = expressAsyncHandler(async (req, res) => {
  const { id } = req.user; 

  try {
    const user = await User.findById(id);
    if (!user) {
      res.status(404);
      throw new Error("User not found");
    }

    user.paymentMethod = {
      type: "",
      lastFour: "",
      cardBrand: "",
      expiryMonth: "",
      expiryYear: "",
      paystackAuthorization: null,
      stripePaymentMethodId: "",
    };
    await user.save();

    res.status(200).json({
      success: true,
      user,
      message: "Payment method deleted successfully",
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

const googleLogin = expressAsyncHandler(async (req, res) => {
  const { name, email, image } = req.body;

  if (!email) {
    return res.status(400).json({ error: "Email is required" });
  }

  let user = await User.findOne({ email });

  if (!user) {
    // Create user if not exists
    user = await User.create({
      name,
      email,
      avatar: {
        public_id: "google_avatar",
        url: image,
      },
      password: "", // No password for Google users
    });

    await Notification.create({
      type: "new_user",
      message: `👤 New Google user registered: ${name}`,
    });

    // --- NEW: Send Welcome Email ---
    const { sendWelcomeEmail } = require('../utils/userEmailHelper');
    sendWelcomeEmail(user.email, user.name).catch(err => console.error('[googleLogin] Welcome email error:', err.message));
  }

  // Issue cookie
  userToken(res, user._id);

  res.status(200).json({
    success: true,
    user,
    message: "Google login successful",
  });
});


// Toggle product in wishlist
const toggleWishlist = expressAsyncHandler(async (req, res) => {
  const userId = req.user._id;
  const { productId } = req.body;

  let wishlist = await Wishlist.findOne({ user: userId });
  if (!wishlist) {
    wishlist = await Wishlist.create({ user: userId, items: [] });
  }

  const existingIndex = wishlist.items.findIndex(
    (item) => item.product.toString() === productId
  );

  let message = "";
  if (existingIndex >= 0) {
    wishlist.items.splice(existingIndex, 1);
    message = "Product removed from wishlist";
  } else {
    wishlist.items.push({ product: productId });
    message = "Product added to wishlist";
  }

  await wishlist.save();
  await badgeService.refreshProductBadges(productId);

  res.status(200).json({ success: true, message, wishlist });
});

// ─── Clerk-Synced Endpoints ───────────────────────────────────────────────────

/**
 * POST /api/users/sync
 * Called by the frontend immediately after Clerk sign-up/sign-in.
 * Creates or updates the MongoDB user record from Clerk identity data.
 * Protected by isAuthenticated (Clerk token required).
 */
const syncUser = expressAsyncHandler(async (req, res) => {
  const clerkUserId = req.auth?.userId;
  if (!clerkUserId) {
    return res.status(401).json({ error: "Clerk user ID missing" });
  }

  const { name, email, avatar, phoneNumber } = req.body;

  if (!email) {
    return res.status(400).json({ error: "Email is required for sync" });
  }

  try {
    // Try to find by clerkUserId first, then by email as fallback (migrating old users)
    let user = await User.findOne({ clerkUserId });

    if (!user) {
      // Check if an old user with this email already exists
      user = await User.findOne({ email });
    }

    if (user) {
      // Update existing user with Clerk data
      user.clerkUserId = clerkUserId;
      if (name && !user.name) user.name = name;
      if (name) user.name = name; // always sync name from Clerk
      if (phoneNumber) user.phoneNumber = phoneNumber;
      // Update avatar only if Clerk provides one and user doesn't have a custom one
      if (avatar && (!user.avatar?.url || user.avatar?.url?.includes("clerk"))) {
        user.avatar = { public_id: `clerk_${clerkUserId}`, url: avatar };
      }
      await user.save();
    } else {
      // Create brand-new user from Clerk data
      const avatarData = avatar
        ? { public_id: `clerk_${clerkUserId}`, url: avatar }
        : { public_id: "default_avatar", url: "https://res.cloudinary.com/demo/image/upload/v1/avatars/default.png" };

      user = await User.create({
        clerkUserId,
        name: name || email.split("@")[0],
        email,
        avatar: avatarData,
        phoneNumber: phoneNumber || "",
        role: "user",
      });

      // Notify admins of new registration
      await Notification.create({
        type: "new_user",
        message: `👤 New user registered via Clerk: ${user.name}`,
      });

      // --- NEW: Send Welcome Email ---
      const { sendWelcomeEmail } = require('../utils/userEmailHelper');
      sendWelcomeEmail(user.email, user.name).catch(err => console.error('[syncClerkUser] Welcome email error:', err.message));
    }

    res.status(200).json({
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
  } catch (error) {
    console.error("syncUser error:", error);
    res.status(500).json({ error: "Failed to sync user" });
  }
});

/**
 * GET /api/users/me
 * Returns the full platform profile for the currently authenticated Clerk user.
 * Protected by isAuthenticated middleware.
 */
const getCurrentUser = expressAsyncHandler(async (req, res) => {
  // req.user is set by isAuthenticated middleware after Clerk token verification
  const user = req.user;

  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }

  // Check if user has an associated vendor account
  const Vendor = require("../models/vendorModel");
  const vendor = await Vendor.findOne({ clerkUserId: user.clerkUserId }).select("status name businessName");

  // Check if user has a pending vendor application
  const VendorApplication = require("../models/vendorApplicationModel");
  const vendorApplication = await VendorApplication.findOne({ user: user._id }).sort({ createdAt: -1 }).select("status");

  res.status(200).json({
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

// Follow a vendor
const followVendor = expressAsyncHandler(async (req, res) => {
  const userId = req.user?._id;
  const vendorId = req.params.vendorId;

  if (!userId) return res.status(401).json({ message: "Authentication required" });

  const Vendor = require("../models/vendorModel");
  const vendor = await Vendor.findById(vendorId);
  const user = await User.findById(userId);

  if (!vendor) return res.status(404).json({ message: "Vendor not found" });
  if (!user) return res.status(404).json({ message: "User not found" });

  if (!user.followingVendors.includes(vendorId)) {
    user.followingVendors.push(vendorId);
    await user.save();
  }

  if (!vendor.followers.includes(userId)) {
    vendor.followers.push(userId);
    await vendor.save();
  }

  res.status(200).json({ success: true, message: "Successfully followed vendor", followerCount: vendor.followers.length });
});

// Unfollow a vendor
const unfollowVendor = expressAsyncHandler(async (req, res) => {
  const userId = req.user?._id;
  const vendorId = req.params.vendorId;

  if (!userId) return res.status(401).json({ message: "Authentication required" });

  const Vendor = require("../models/vendorModel");
  const vendor = await Vendor.findById(vendorId);
  const user = await User.findById(userId);

  if (!vendor) return res.status(404).json({ message: "Vendor not found" });
  if (!user) return res.status(404).json({ message: "User not found" });

  user.followingVendors = user.followingVendors.filter(id => id.toString() !== vendorId.toString());
  await user.save();

  vendor.followers = vendor.followers.filter(id => id.toString() !== userId.toString());
  await vendor.save();

  res.status(200).json({ success: true, message: "Successfully unfollowed vendor", followerCount: vendor.followers.length });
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

