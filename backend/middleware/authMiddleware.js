const ErrorHandler = require('../utils/errorHandler');
const expressAsyncHandler = require("express-async-handler");
const { ClerkExpressWithAuth } = require('@clerk/clerk-sdk-node');
const User = require('../models/userModel');
const Vendor = require('../models/vendorModel');
const Admin = require('../models/adminModel');

const isAuthenticated = [
  ClerkExpressWithAuth(),
  expressAsyncHandler(async (req, res, next) => {
    if (!req.auth || !req.auth.userId) {
      return res.status(401).json({
        message: "Please sign in to continue.",
        code: "AUTH_REQUIRED",
      });
    }

    try {
      let user = await User.findOne({ clerkUserId: req.auth.userId });

      if (!user) {
        // Auto-create a minimal user record for new Clerk signups
        // The frontend /api/users/sync endpoint will fill in the full profile
        // This prevents 401s on first login before sync completes
        const { clerkClient } = require('@clerk/clerk-sdk-node');
        let clerkUser;
        try {
          clerkUser = await clerkClient.users.getUser(req.auth.userId);
        } catch (e) {
          // If we can't fetch Clerk user details, return 401 and let frontend call /sync first
          return res.status(401).json({
            message: "User not yet synced. Please refresh and try again.",
            code: "USER_NOT_SYNCED",
          });
        }

        const email = clerkUser.emailAddresses?.[0]?.emailAddress;
        if (!email) {
          return res.status(401).json({ message: "No email found in Clerk user.", code: "AUTH_REQUIRED" });
        }

        // Check for existing user by email (migration case)
        user = await User.findOne({ email });

        if (user) {
          // Bind clerkUserId to existing account
          user.clerkUserId = req.auth.userId;
          await user.save();
        } else {
          // Create brand-new user
          const firstName = clerkUser.firstName || "";
          const lastName = clerkUser.lastName || "";
          const name = [firstName, lastName].filter(Boolean).join(" ") || email.split("@")[0];
          const avatar = clerkUser.imageUrl || "";

          user = await User.create({
            clerkUserId: req.auth.userId,
            name,
            email,
            avatar: {
              public_id: `clerk_${req.auth.userId}`,
              url: avatar || "https://res.cloudinary.com/demo/image/upload/v1/avatars/default.png",
            },
            role: "user",
          });
        }
      }

      // Ensure every user always has a referral code (lazy-generate on first request)
      if (!user.referralCode) {
        const crypto = require('crypto');
        let code, exists;
        do {
          code = crypto.randomBytes(4).toString('hex').toUpperCase();
          exists = await User.findOne({ referralCode: code });
        } while (exists);
        user.referralCode = code;
        await User.findByIdAndUpdate(user._id, { referralCode: code });
      }

      req.user = user;
      next();
    } catch (error) {
      console.error("isAuthenticated error:", error.message);
      return next(new ErrorHandler("Authentication failed.", 401));
    }
  })
];

// Vendor Authentication
const isVendor = [
  ClerkExpressWithAuth(),
  expressAsyncHandler(async (req, res, next) => {
    if (!req.auth || !req.auth.userId) {
      return res.status(401).json({ error: "Vendor not authenticated. Please log in." });
    }

    try {
      const vendor = await Vendor.findOne({ clerkUserId: req.auth.userId }).select("-password");
      if (!vendor) {
        return res.status(401).json({ 
          error: "This account isn't registered as an approved vendor yet.",
          code: "NOT_A_VENDOR" 
        });
      }
      req.vendor = vendor;
      next();
    } catch (error) {
      console.error("Auth error:", error.message);
      return res.status(401).json({ error: "Invalid or expired session. Please log in again." });
    }
  })
];

// Admin Authentication
const isAdmin = [
  ClerkExpressWithAuth(),
  expressAsyncHandler(async (req, res, next) => {
    const log = (msg) => console.log(new Date().toISOString() + ' ' + msg);

    log(`isAdmin check started. req.auth.userId: ${req.auth?.userId}`);

    if (!req.auth || !req.auth.userId) {
      log('No req.auth.userId');
      return next(new ErrorHandler("Admin session required", 401));
    }

    try {
      let admin = await Admin.findOne({ clerkUserId: req.auth.userId });
      log(`Found admin by clerkUserId: ${!!admin}`);

      if (!admin) {
        log('Attempting to fetch clerkUser...');
        // Try to find admin by email (first-time Clerk login for existing admin accounts)
        const { clerkClient } = require('@clerk/clerk-sdk-node');
        let clerkUser;
        try {
          clerkUser = await clerkClient.users.getUser(req.auth.userId);
          log(`Fetched clerkUser successfully.`);
        } catch (e) {
          log(`Failed to fetch clerkUser: ${e.message}`);
          return next(new ErrorHandler("Admin not found", 404));
        }

        const email = clerkUser.emailAddresses?.[0]?.emailAddress;
        log(`clerkUser email: ${email}`);
        
        if (email) {
          admin = await Admin.findOne({ email });
          log(`Found admin by email: ${!!admin}`);
          if (admin) {
            // Bind clerkUserId to the existing admin account
            admin.clerkUserId = req.auth.userId;
            await admin.save();
            log(`Bound clerkUserId to admin.`);
          }
        }

        if (!admin) {
          log(`Admin is still null. Returning 403.`);
          return res.status(403).json({
            error: "Access denied. You do not have admin privileges.",
            code: "NOT_ADMIN",
          });
        }
      }

      log(`Setting req.admin and proceeding.`);
      req.admin = admin;

      // ── isActive gate (narrow exception — deactivated admins must be blocked here) ──
      if (admin.isActive === false) {
        log(`Admin is deactivated. Returning 403.`);
        return res.status(403).json({
          error: "This admin account has been deactivated.",
          code: "ADMIN_DEACTIVATED",
        });
      }

      next();
    } catch (error) {
      log(`Caught error in isAdmin: ${error.message}`);
      console.error("isAdmin error:", error.message);
      return next(new ErrorHandler("Invalid admin session", 401));
    }
  })
];


// ─── Superadmin gate ─────────────────────────────────────────────────────────
// Always used AFTER isAdmin in route chains (req.admin is guaranteed set).
// Apply ONLY to /api/superadmin/* routes — never retrofit onto existing routes.
const requireSuperAdmin = expressAsyncHandler(async (req, res, next) => {
  if (req.admin?.role !== "superadmin") {
    return res.status(403).json({
      error: "Access denied. Superadmin privileges required.",
      code: "NOT_SUPERADMIN",
    });
  }
  next();
});

module.exports = { isAuthenticated, isVendor, isAdmin, requireSuperAdmin };

