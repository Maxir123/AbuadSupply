const { createClerkClient, verifyToken } = require('@clerk/express');
const expressAsyncHandler = require('express-async-handler');
const ErrorHandler = require('../utils/errorHandler');
const User = require('../models/userModel');
const Vendor = require('../models/vendorModel');
const Admin = require('../models/adminModel');

let _clerkClient = null;
function getClerkClient() {
  if (!_clerkClient) {
    _clerkClient = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });
  }
  return _clerkClient;
}

/**
 * Extract Bearer JWT from Authorization header or Clerk __session cookie.
 */
function extractBearerToken(req) {
  const authHeader = req.headers?.authorization || req.headers?.Authorization;
  if (typeof authHeader === 'string' && /^Bearer\s+/i.test(authHeader)) {
    return authHeader.replace(/^Bearer\s+/i, '').trim();
  }
  if (req.cookies?.__session) {
    return req.cookies.__session;
  }
  return null;
}

/**
 * Verify Clerk session JWT strictly with CLERK_SECRET_KEY (no publishableKey needed).
 */
async function verifyClerkRequest(req) {
  const token = extractBearerToken(req);
  if (!token) return null;
  if (!process.env.CLERK_SECRET_KEY) {
    throw new Error('CLERK_SECRET_KEY is not configured');
  }
  const payload = await verifyToken(token, { secretKey: process.env.CLERK_SECRET_KEY });
  if (!payload || !payload.sub) return null;
  req.auth = { userId: payload.sub, sessionId: payload.sid || null };
  return req.auth;
}

/**
 * Extract primary email & verification status from a Clerk User object.
 */
function getPrimaryEmailInfo(clerkUser) {
  if (!clerkUser?.emailAddresses?.length) {
    return { email: null, isVerified: false };
  }
  const primary =
    clerkUser.emailAddresses.find((e) => e.id === clerkUser.primaryEmailAddressId) ||
    clerkUser.emailAddresses[0];
  const email = primary?.emailAddress ? String(primary.emailAddress).toLowerCase().trim() : null;
  const isVerified = primary?.verification?.status === 'verified';
  return { email, isVerified };
}

/**
 * Customer / User Clerk Authentication
 */
const isAuthenticated = expressAsyncHandler(async (req, res, next) => {
  let auth;
  try {
    auth = await verifyClerkRequest(req);
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: 'Please sign in to continue.',
      code: 'AUTH_REQUIRED',
    });
  }

  if (!auth?.userId) {
    return res.status(401).json({
      success: false,
      message: 'Please sign in to continue.',
      code: 'AUTH_REQUIRED',
    });
  }

  try {
    let user = await User.findOne({ clerkUserId: auth.userId });

    if (!user) {
      let clerkUser;
      try {
        clerkUser = await getClerkClient().users.getUser(auth.userId);
      } catch (e) {
        return res.status(401).json({
          success: false,
          message: 'User session could not be verified. Please refresh and try again.',
          code: 'USER_NOT_SYNCED',
        });
      }

      const { email, isVerified } = getPrimaryEmailInfo(clerkUser);
      if (!email) {
        return res.status(401).json({
          success: false,
          message: 'No email found in Clerk user.',
          code: 'AUTH_REQUIRED',
        });
      }

      // Check existing unbound account by email ONLY if Clerk email is verified
      const existingByEmail = await User.findOne({ email });
      if (existingByEmail) {
        if (existingByEmail.clerkUserId && existingByEmail.clerkUserId !== auth.userId) {
          return res.status(403).json({
            success: false,
            message: 'This email is already linked to another account.',
            code: 'ACCOUNT_ALREADY_LINKED',
          });
        }
        if (!isVerified) {
          return res.status(403).json({
            success: false,
            message: 'Please verify your email address in Clerk to access this account.',
            code: 'EMAIL_VERIFICATION_REQUIRED',
          });
        }
        existingByEmail.clerkUserId = auth.userId;
        await existingByEmail.save();
        user = existingByEmail;
      } else {
        const firstName = clerkUser.firstName || '';
        const lastName = clerkUser.lastName || '';
        const name = [firstName, lastName].filter(Boolean).join(' ') || email.split('@')[0];
        const avatar = clerkUser.imageUrl || '';

        user = await User.create({
          clerkUserId: auth.userId,
          name,
          email,
          avatar: {
            public_id: `clerk_${auth.userId}`,
            url: avatar || 'https://res.cloudinary.com/demo/image/upload/v1/avatars/default.png',
          },
          role: 'user',
        });
      }
    }

    if (user.isBlocked || user.isDeleted) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been suspended or deactivated.',
        code: 'ACCOUNT_SUSPENDED',
      });
    }

    req.user = user;
    return next();
  } catch (error) {
    console.error('isAuthenticated error:', error.message);
    return next(new ErrorHandler('Authentication failed.', 401));
  }
});

/**
 * Marketplace Vendor Authentication — enforces approved + unblocked status.
 */
const isVendor = expressAsyncHandler(async (req, res, next) => {
  let auth;
  try {
    auth = await verifyClerkRequest(req);
  } catch (err) {
    return res.status(401).json({
      success: false,
      error: 'Vendor not authenticated. Please log in.',
      code: 'AUTH_REQUIRED',
    });
  }

  if (!auth?.userId) {
    return res.status(401).json({
      success: false,
      error: 'Vendor not authenticated. Please log in.',
      code: 'AUTH_REQUIRED',
    });
  }

  try {
    const vendor = await Vendor.findOne({ clerkUserId: auth.userId }).select('-password');
    if (!vendor) {
      return res.status(401).json({
        success: false,
        error: "This account isn't registered as an approved vendor yet.",
        code: 'NOT_A_VENDOR',
      });
    }

    if (vendor.status !== 'approved') {
      return res.status(403).json({
        success: false,
        error: `Your vendor account status is currently "${vendor.status}".`,
        code: 'VENDOR_NOT_APPROVED',
      });
    }

    if (vendor.isBlocked) {
      return res.status(403).json({
        success: false,
        error: 'Your vendor account has been blocked. Please contact support.',
        code: 'VENDOR_BLOCKED',
      });
    }

    req.vendor = vendor;
    return next();
  } catch (error) {
    console.error('isVendor auth error:', error.message);
    return res.status(401).json({
      success: false,
      error: 'Invalid or expired session. Please log in again.',
    });
  }
});

/**
 * Admin Authentication — enforces verified Clerk email binding & active admin check.
 */
const isAdmin = expressAsyncHandler(async (req, res, next) => {
  let auth;
  try {
    auth = await verifyClerkRequest(req);
  } catch (err) {
    return next(new ErrorHandler('Admin session required', 401));
  }

  if (!auth?.userId) {
    return next(new ErrorHandler('Admin session required', 401));
  }

  try {
    let admin = await Admin.findOne({ clerkUserId: auth.userId });

    if (!admin) {
      let clerkUser;
      try {
        clerkUser = await getClerkClient().users.getUser(auth.userId);
      } catch (e) {
        return next(new ErrorHandler('Admin authentication failed', 401));
      }

      const { email, isVerified } = getPrimaryEmailInfo(clerkUser);
      if (email && isVerified) {
        const candidate = await Admin.findOne({
          email,
          $or: [{ clerkUserId: { $exists: false } }, { clerkUserId: null }, { clerkUserId: '' }],
        });
        if (candidate) {
          candidate.clerkUserId = auth.userId;
          await candidate.save();
          admin = candidate;
        }
      }

      if (!admin) {
        return res.status(403).json({
          success: false,
          error: 'Access denied. You do not have admin privileges.',
          code: 'NOT_ADMIN',
        });
      }
    }

    if (admin.isActive === false) {
      return res.status(403).json({
        success: false,
        error: 'This admin account has been deactivated.',
        code: 'ADMIN_DEACTIVATED',
      });
    }

    req.admin = admin;
    return next();
  } catch (error) {
    console.error('isAdmin error:', error.message);
    return next(new ErrorHandler('Invalid admin session', 401));
  }
});

const requireSuperAdmin = expressAsyncHandler(async (req, res, next) => {
  if (!req.admin || req.admin.role !== 'superadmin') {
    return res.status(403).json({
      success: false,
      error: 'Access denied. Superadmin privileges required.',
      code: 'NOT_SUPERADMIN',
    });
  }
  return next();
});

/**
 * Shared guard for inbox/messaging endpoints usable by Users, Vendors, or Admins.
 */
const requireAnyActor = expressAsyncHandler(async (req, res, next) => {
  let auth;
  try {
    auth = await verifyClerkRequest(req);
  } catch {
    return res.status(401).json({ success: false, message: 'Authentication required.' });
  }
  if (!auth?.userId) {
    return res.status(401).json({ success: false, message: 'Authentication required.' });
  }

  const [admin, vendor, user] = await Promise.all([
    Admin.findOne({ clerkUserId: auth.userId, isActive: { $ne: false } }).select('-password'),
    Vendor.findOne({ clerkUserId: auth.userId, status: 'approved', isBlocked: { $ne: true } }).select('-password'),
    User.findOne({ clerkUserId: auth.userId, isBlocked: { $ne: true }, isDeleted: { $ne: true } }).select('-password'),
  ]);

  if (!admin && !vendor && !user) {
    return res.status(403).json({ success: false, message: 'No active platform actor linked to session.' });
  }

  if (admin) req.admin = admin;
  if (vendor) req.vendor = vendor;
  if (user) req.user = user;
  req.actor = admin
    ? { id: admin._id.toString(), type: 'Admin', doc: admin }
    : vendor
      ? { id: vendor._id.toString(), type: 'Vendor', doc: vendor }
      : { id: user._id.toString(), type: 'User', doc: user };
  return next();
});

/**
 * Optional User Authentication — populates `req.user` when a valid Clerk Bearer
 * token is present, otherwise proceeds with `req.user = null` (never rejects guests).
 */
const optionalAuth = expressAsyncHandler(async (req, _res, next) => {
  try {
    const auth = await verifyClerkRequest(req);
    if (auth?.userId) {
      const user = await User.findOne({ clerkUserId: auth.userId, isBlocked: { $ne: true }, isDeleted: { $ne: true } });
      if (user) req.user = user;
    }
  } catch {
    // Public feed/profile routes gracefully fall back to anonymous view on bad/expired tokens
  }
  return next();
});

module.exports = {
  getClerkClient,
  extractBearerToken,
  verifyClerkRequest,
  getPrimaryEmailInfo,
  optionalAuth,
  isAuthenticated,
  isVendor,
  isAdmin,
  requireSuperAdmin,
  requireAnyActor,
};
