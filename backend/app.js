const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const cookieParser = require('cookie-parser');
const compression = require('compression');
const morgan = require('morgan');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');
const { arcjetMiddleware } = require('./config/arcjet');
const {
  apiLimiter,
  securityHeaders,
  sanitizeInput,
  preventNoSQLInjection,
} = require('./utils/security');
const { registerAllModules } = require('./modules');

function getAllowedOrigins() {
  const extra = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  return [
    'http://localhost:3000',
    'http://localhost:3001',
    process.env.FRONTEND_URL?.replace(/\/+$/, ''),
    process.env.ADMIN_URL?.replace(/\/+$/, ''),
    process.env.ADMIN_FRONTEND_URL?.replace(/\/+$/, ''),
    ...extra,
  ].filter(Boolean);
}

const ARCJET_EXCLUDED_PATHS = new Set([
  '/api/paystack/webhook',
  '/api/subscriptions/webhook',
  '/api/webhooks/clerk',
]);

function createApp({ skipArcjet = process.env.NODE_ENV === 'test' } = {}) {
  const app = express();
  app.set('etag', false);

  const allowedOrigins = getAllowedOrigins();
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (allowedOrigins.includes(origin)) return callback(null, true);
        return callback(new Error('CORS not allowed for this origin'), false);
      },
      credentials: true,
    })
  );

  app.use(securityHeaders);
  app.use(compression());
  if (process.env.NODE_ENV !== 'test') {
    app.use(morgan('dev'));
  }

  // Raw-body webhook mounted BEFORE JSON parser so Svix can verify raw signature
  app.use(
    '/api/webhooks/clerk',
    bodyParser.raw({ type: 'application/json' }),
    require('./routes/clerkWebhookRoutes')
  );

  app.use(cookieParser());
  // Preserve raw bytes in req.rawBody so Paystack HMAC verification never re-serializes JSON
  app.use(
    bodyParser.json({
      limit: '10mb',
      verify: (req, _res, buf) => {
        req.rawBody = buf;
      },
    })
  );
  app.use(bodyParser.urlencoded({ extended: true, limit: '10mb' }));

  app.use('/api/', (req, res, next) => {
    const fullPath = (req.baseUrl + req.path).replace(/\/+$/, '') || '/';
    if (ARCJET_EXCLUDED_PATHS.has(fullPath)) {
      return next();
    }
    return apiLimiter(req, res, next);
  });

  app.use('/api/', preventNoSQLInjection);
  app.use(sanitizeInput);

  if (!skipArcjet) {
    app.use('/api/', (req, res, next) => {
      const fullPath = (req.baseUrl + req.path).replace(/\/+$/, '') || '/';
      if (ARCJET_EXCLUDED_PATHS.has(fullPath)) {
        return next();
      }
      return arcjetMiddleware()(req, res, next);
    });
  }

  // Health check
  app.get('/', (req, res) => {
    res.status(200).send('API is running.');
  });
  app.head('/', (req, res) => {
    res.status(200).end();
  });
  app.get('/api/health', (req, res) => {
    res.status(200).json({ ok: true });
  });

  // Register domain modules
  registerAllModules(app);

  // Error handling pipeline
  app.use(notFound);
  app.use(errorHandler);

  return { app, allowedOrigins };
}

module.exports = { createApp, getAllowedOrigins, ARCJET_EXCLUDED_PATHS };
