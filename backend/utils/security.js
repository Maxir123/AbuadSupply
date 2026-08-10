const helmet = require("helmet");
const crypto = require("crypto");
const { Redis } = require("@upstash/redis");
const { Ratelimit } = require("@upstash/ratelimit");

// Initialize Upstash Redis
// Falls back to dummy URL to prevent crashes in development without credentials
const redisUrl = process.env.UPSTASH_REDIS_REST_URL || "https://dummy-url.upstash.io";
const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN || "dummy-token";

const redis = new Redis({
  url: redisUrl,
  token: redisToken,
});

// Helper to create an express middleware from Upstash Ratelimit
const createUpstashLimiter = (options) => {
  const ratelimit = new Ratelimit({
    redis,
    limiter: options.limiter,
    analytics: true,
    prefix: options.prefix || "@upstash/ratelimit",
  });

  return async (req, res, next) => {
    // Bypass rate limiting entirely in development to prevent 429s during local testing
    if (process.env.NODE_ENV !== "production") {
      return next();
    }

    try {
      const identifier = req.ip || req.headers["x-forwarded-for"] || "127.0.0.1";
      const { success, limit, remaining, reset } = await ratelimit.limit(identifier);

      res.setHeader("X-RateLimit-Limit", limit);
      res.setHeader("X-RateLimit-Remaining", remaining);
      res.setHeader("X-RateLimit-Reset", reset);

      if (!success) {
        return res.status(429).json(options.message || { error: "Too many requests, please try again later." });
      }
      next();
    } catch (error) {
      console.error("Upstash rate limiting error:", error);
      // Fail open so the app doesn't go down if Redis is temporarily unreachable
      next();
    }
  };
};

// Rate limiting for general API: 100 req per 15 min
const apiLimiter = createUpstashLimiter({
  limiter: Ratelimit.slidingWindow(
    process.env.RATE_LIMIT_MAX ? parseInt(process.env.RATE_LIMIT_MAX) : 100,
    "15 m"
  ),
  prefix: "api_limit",
  message: { error: "Too many requests, please try again later." }
});

// Stricter rate limit for auth routes: 20 req per 15 min
const authLimiter = createUpstashLimiter({
  limiter: Ratelimit.slidingWindow(20, "15 m"),
  prefix: "auth_limit",
  message: { error: "Too many authentication attempts, please try again later." }
});

// Rate limit for password reset endpoints: 5 req per 15 min
const passwordResetLimiter = createUpstashLimiter({
  limiter: Ratelimit.slidingWindow(5, "15 m"),
  prefix: "pw_reset_limit",
  message: { error: "Too many password reset attempts, please try again later." }
});

// Rate limit for product creation: 50 req per 1 hr
const createProductLimiter = createUpstashLimiter({
  limiter: Ratelimit.slidingWindow(50, "1 h"),
  prefix: "create_prod_limit",
  message: { error: "Product creation limit reached. Please try again later." }
});

// Rate limit for search endpoints: 30 req per 1 min
const searchLimiter = createUpstashLimiter({
  limiter: Ratelimit.slidingWindow(30, "1 m"),
  prefix: "search_limit",
  message: { error: "Too many search requests, please slow down." }
});

// Rate limit for order creation: 20 req per 1 hr
const orderLimiter = createUpstashLimiter({
  limiter: Ratelimit.slidingWindow(20, "1 h"),
  prefix: "order_limit",
  message: { error: "Order creation limit reached. Please try again later." }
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
        if (!["description", "shortDescription", "content", "message"].includes(key)) {
          // Strip potential XSS but preserve safe characters
          req.body[key] = req.body[key]
            .replace(/[<>]/g, "")
            .trim();
        } else {
          req.body[key] = req.body[key].trim();
        }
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

// JWT token blacklist (Using Upstash Redis)
const checkTokenBlacklist = async (req, res, next) => {
  const token = req.cookies?.user_token || req.cookies?.vendor_token || req.cookies?.admin_token;
  if (token) {
    try {
      if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
        const isBlacklisted = await redis.get(`blacklist:${token}`);
        if (isBlacklisted) {
          return res.status(401).json({ error: "Token has been revoked" });
        }
      }
    } catch (err) {
      console.error("Redis blacklist check error:", err);
    }
  }
  next();
};

const addToBlacklist = async (token) => {
  try {
    if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
      // Auto-remove after token expiry (7 days)
      await redis.set(`blacklist:${token}`, "true", { ex: 7 * 24 * 60 * 60 });
    }
  } catch (err) {
    console.error("Redis blacklist set error:", err);
  }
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
