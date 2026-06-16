const rateLimit = require("express-rate-limit");
const helmet = require("helmet");
const crypto = require("crypto");

// Rate limiting for general API
const apiLimiter = rateLimit({
  windowMs: process.env.RATE_LIMIT_WINDOW_MS ? parseInt(process.env.RATE_LIMIT_WINDOW_MS) : 15 * 60 * 1000,
  max: process.env.RATE_LIMIT_MAX ? parseInt(process.env.RATE_LIMIT_MAX) : 100,
  message: { error: "Too many requests, please try again later." },
  standardHeaders: true,
  legacyHeaders: false,
});

// Stricter rate limit for auth routes
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { error: "Too many authentication attempts, please try again later." },
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limit for password reset endpoints
const passwordResetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: { error: "Too many password reset attempts, please try again later." },
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limit for product creation
const createProductLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 50,
  message: { error: "Product creation limit reached. Please try again later." },
});

// Rate limit for search endpoints
const searchLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 30,
  message: { error: "Too many search requests, please slow down." },
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limit for order creation
const orderLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 20,
  message: { error: "Order creation limit reached. Please try again later." },
  standardHeaders: true,
  legacyHeaders: false,
});

// CSRF token generation (requires cookie-parser)
const generateCSRFToken = (req, res, next) => {
  if (!req.session) {
    req.session = {};
  }
  if (!req.session.csrfToken) {
    req.session.csrfToken = crypto.randomBytes(32).toString("hex");
  }
  res.locals.csrfToken = req.session.csrfToken;
  next();
};

// Validate CSRF token for state-changing requests
const validateCSRFToken = (req, res, next) => {
  // Skip CSRF for GET/HEAD/OPTIONS
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  
  const token = req.body._csrf || req.headers["x-csrf-token"];
  if (!token || token !== req.session?.csrfToken) {
    return res.status(403).json({ error: "Invalid CSRF token" });
  }
  next();
};

// Security headers configuration
const securityHeaders = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'", "https://js.paystack.co", "https://checkout.paystack.com"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      imgSrc: ["'self'", "data:", "https://res.cloudinary.com", "https://*.paystack.com"],
      connectSrc: ["'self'", "https://api.paystack.co", "https://*.paystack.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      frameSrc: ["'self'", "https://standard.paystack.com"],
    },
  },
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: { policy: "cross-origin" },
});

// Input sanitization middleware
const sanitizeInput = (req, res, next) => {
  if (req.body) {
    Object.keys(req.body).forEach((key) => {
      if (typeof req.body[key] === "string") {
        // Strip potential XSS but preserve safe characters
        req.body[key] = req.body[key]
          .replace(/[<>]/g, "")
          .trim();
      }
    });
  }
  if (req.query) {
    Object.keys(req.query).forEach((key) => {
      if (typeof req.query[key] === "string") {
        req.query[key] = req.query[key].trim();
      }
    });
  }
  next();
};

// JWT token blacklist (in-memory — use Redis in production)
const tokenBlacklist = new Set();

const checkTokenBlacklist = (req, res, next) => {
  const token = req.cookies?.user_token || req.cookies?.vendor_token || req.cookies?.admin_token;
  if (token && tokenBlacklist.has(token)) {
    return res.status(401).json({ error: "Token has been revoked" });
  }
  next();
};

const addToBlacklist = (token) => {
  tokenBlacklist.add(token);
  // Auto-remove after token expiry (7 days)
  setTimeout(() => tokenBlacklist.delete(token), 7 * 24 * 60 * 60 * 1000);
};

// Prevent MongoDB injection in query parameters
const preventNoSQLInjection = (req, res, next) => {
  const dangerous = ['$where', '$gt', '$gte', '$lt', '$lte', '$ne', '$regex', '$exists', '$in', '$nin'];
  
  const checkValue = (obj) => {
    if (!obj || typeof obj !== 'object') return false;
    return Object.keys(obj).some(key => {
      if (dangerous.includes(key)) return true;
      if (typeof obj[key] === 'object') return checkValue(obj[key]);
      return false;
    });
  };

  if (checkValue(req.query) || checkValue(req.body)) {
    return res.status(400).json({ error: "Invalid query parameters" });
  }
  next();
};

module.exports = {
  apiLimiter,
  authLimiter,
  passwordResetLimiter,
  createProductLimiter,
  searchLimiter,
  orderLimiter,
  generateCSRFToken,
  validateCSRFToken,
  securityHeaders,
  sanitizeInput,
  checkTokenBlacklist,
  addToBlacklist,
  preventNoSQLInjection,
};
