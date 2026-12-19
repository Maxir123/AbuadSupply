const helmet = require('helmet');
const crypto = require('crypto');
const { Redis } = require('@upstash/redis');
const { Ratelimit } = require('@upstash/ratelimit');
const { sanitizeRichText } = require('../core/validate');

const hasUpstashConfig = Boolean(
  process.env.UPSTASH_REDIS_REST_URL &&
  process.env.UPSTASH_REDIS_REST_TOKEN &&
  !process.env.UPSTASH_REDIS_REST_URL.includes('dummy-url')
);

const redis = hasUpstashConfig
  ? new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL,
      token: process.env.UPSTASH_REDIS_REST_TOKEN,
    })
  : null;

/**
 * In-memory fallback rate limiter for environments without Upstash (never disables all limits silently in staging/prod).
 */
const memoryBuckets = new Map();
function checkMemoryRateLimit(key, max, windowMs) {
  const now = Date.now();
  const entry = memoryBuckets.get(key);
  if (!entry || entry.resetAt <= now) {
    const fresh = { count: 1, resetAt: now + windowMs };
    memoryBuckets.set(key, fresh);
    return { success: true, limit: max, remaining: max - 1, reset: fresh.resetAt };
  }
  entry.count += 1;
  return {
    success: entry.count <= max,
    limit: max,
    remaining: Math.max(0, max - entry.count),
    reset: entry.resetAt,
  };
}

const createUpstashLimiter = (options) => {
  const ratelimit = redis
    ? new Ratelimit({
        redis,
        limiter: options.limiter,
        analytics: true,
        prefix: options.prefix || '@upstash/ratelimit',
      })
    : null;

  const fallbackMax = options.fallbackMax || 100;
  const fallbackWindowMs = options.fallbackWindowMs || 15 * 60 * 1000;

  return async (req, res, next) => {
    if (process.env.NODE_ENV === 'test') {
      return next();
    }

    const identifier = req.ip || req.headers['x-forwarded-for'] || '127.0.0.1';
    try {
      const result = ratelimit
        ? await ratelimit.limit(identifier)
        : checkMemoryRateLimit(`${options.prefix || 'rl'}:${identifier}`, fallbackMax, fallbackWindowMs);

      res.setHeader('X-RateLimit-Limit', result.limit);
      res.setHeader('X-RateLimit-Remaining', result.remaining);
      res.setHeader('X-RateLimit-Reset', result.reset);

      if (!result.success) {
        return res.status(429).json(
          options.message || { error: 'Too many requests, please try again later.' }
        );
      }
      return next();
    } catch (error) {
      console.error('Rate limiting error:', error.message);
      return next();
    }
  };
};

const apiLimiter = createUpstashLimiter({
  limiter: Ratelimit.slidingWindow(
    process.env.RATE_LIMIT_MAX ? parseInt(process.env.RATE_LIMIT_MAX, 10) : 120,
    '15 m'
  ),
  prefix: 'api_limit',
  fallbackMax: process.env.RATE_LIMIT_MAX ? parseInt(process.env.RATE_LIMIT_MAX, 10) : 120,
  fallbackWindowMs: 15 * 60 * 1000,
  message: { error: 'Too many requests, please try again later.' },
});

const createProductLimiter = createUpstashLimiter({
  limiter: Ratelimit.slidingWindow(50, '1 h'),
  prefix: 'create_prod_limit',
  fallbackMax: 50,
  fallbackWindowMs: 60 * 60 * 1000,
  message: { error: 'Product creation limit reached. Please try again later.' },
});

const searchLimiter = createUpstashLimiter({
  limiter: Ratelimit.slidingWindow(60, '1 m'),
  prefix: 'search_limit',
  fallbackMax: 60,
  fallbackWindowMs: 60 * 1000,
  message: { error: 'Too many search requests, please slow down.' },
});

const orderLimiter = createUpstashLimiter({
  limiter: Ratelimit.slidingWindow(20, '1 h'),
  prefix: 'order_limit',
  fallbackMax: 20,
  fallbackWindowMs: 60 * 60 * 1000,
  message: { error: 'Order creation limit reached. Please try again later.' },
});

const securityHeaders = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", 'https://js.paystack.co', 'https://checkout.paystack.com'],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      imgSrc: ["'self'", 'data:', 'https://res.cloudinary.com', 'https://*.paystack.com'],
      connectSrc: ["'self'", 'https://api.paystack.co', 'https://*.paystack.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com'],
      frameSrc: ["'self'", 'https://standard.paystack.com'],
    },
  },
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: { policy: 'cross-origin' },
});

const RICH_HTML_KEYS = new Set(['description', 'shortDescription']);
const PLAIN_LONG_KEYS = new Set(['content', 'message', 'text']);
const WEBHOOK_RAW_PATHS = ['/api/paystack/webhook', '/api/subscriptions/webhook', '/api/webhooks/clerk'];

function sanitizeValue(val, keyName = '') {
  if (typeof val === 'string') {
    if (RICH_HTML_KEYS.has(keyName)) {
      return sanitizeRichText(val);
    }
    if (PLAIN_LONG_KEYS.has(keyName)) {
      return val.trim();
    }
    return val.replace(/[<>]/g, '').trim();
  }
  if (Array.isArray(val)) {
    return val.map((item) => sanitizeValue(item, keyName));
  }
  if (val && typeof val === 'object') {
    for (const k of Object.keys(val)) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') {
        delete val[k];
        continue;
      }
      val[k] = sanitizeValue(val[k], k);
    }
    return val;
  }
  return val;
}

const sanitizeInput = (req, res, next) => {
  const fullPath = (req.baseUrl + req.path).replace(/\/+$/, '') || '/';
  if (WEBHOOK_RAW_PATHS.includes(fullPath)) {
    return next();
  }
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    sanitizeValue(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    for (const key of Object.keys(req.query)) {
      if (typeof req.query[key] === 'string') {
        req.query[key] = req.query[key].trim();
      }
    }
  }
  return next();
};

const PROTOTYPE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function containsDangerousKey(obj, depth = 0) {
  if (!obj || typeof obj !== 'object' || depth > 12) return false;
  if (Buffer.isBuffer(obj)) return false;
  if (Array.isArray(obj)) {
    return obj.some((item) => containsDangerousKey(item, depth + 1));
  }
  return Object.keys(obj).some((key) => {
    if (key.startsWith('$') || PROTOTYPE_KEYS.has(key)) {
      return true;
    }
    const val = obj[key];
    if (val && typeof val === 'object') {
      return containsDangerousKey(val, depth + 1);
    }
    return false;
  });
}

/**
 * Recursively blocks MongoDB $ operators and prototype pollution keys across query, body, and params.
 * MUST be registered AFTER bodyParser.json / bodyParser.urlencoded.
 */
const preventNoSQLInjection = (req, res, next) => {
  const fullPath = (req.baseUrl + req.path).replace(/\/+$/, '') || '/';
  if (WEBHOOK_RAW_PATHS.includes(fullPath)) {
    return next();
  }
  if (
    containsDangerousKey(req.query) ||
    containsDangerousKey(req.body) ||
    containsDangerousKey(req.params)
  ) {
    return res.status(400).json({
      success: false,
      error: 'Invalid or forbidden query/payload operator detected.',
    });
  }
  return next();
};

function hashSha512(secret, buffer) {
  return crypto.createHmac('sha512', secret).update(buffer).digest('hex');
}

function verifyPaystackHmac(req, secret = process.env.PAYSTACK_SECRET_KEY) {
  const signature = req.headers['x-paystack-signature'];
  if (!secret || typeof signature !== 'string' || !signature) return false;
  const rawPayload = Buffer.isBuffer(req.rawBody)
    ? req.rawBody
    : Buffer.isBuffer(req.body)
      ? req.body
      : Buffer.from(JSON.stringify(req.body || {}), 'utf8');
  const expectedHex = hashSha512(secret, rawPayload);
  const sigBuf = Buffer.from(signature, 'utf8');
  const expBuf = Buffer.from(expectedHex, 'utf8');
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

module.exports = {
  redis,
  apiLimiter,
  createProductLimiter,
  searchLimiter,
  orderLimiter,
  securityHeaders,
  sanitizeInput,
  preventNoSQLInjection,
  verifyPaystackHmac,
  containsDangerousKey,
};
