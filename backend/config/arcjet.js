// backend/config/arcjet.js
//
// Arcjet uses ESM-only exports. Because this backend is CommonJS we must
// use a dynamic import() to load the SDK at startup. The exported helpers
// below are safe to call from any CJS route/middleware once `initArcjet()`
// has resolved.

let _aj = null;         // base client (shield + global rate limit)
let _ajModule = null;   // the full @arcjet/node module (for withRule, rules, etc.)

/**
 * Boot-time initializer. Call this once in server.js before routes are mounted.
 * Resolves with the base Arcjet client instance.
 */
async function initArcjet() {
  if (_aj) return _aj;

  _ajModule = await import('@arcjet/node');

  const arcjet      = _ajModule.default;
  const shield      = _ajModule.shield;
  const slidingWindow = _ajModule.slidingWindow;

  const key = process.env.ARCJET_KEY;
  if (!key) {
    console.warn(
      '⚠️  ARCJET_KEY is not set — Arcjet running in DRY_RUN mode (no enforcement)'
      .yellow
    );
  }

  _aj = arcjet({
    key: key || 'ajkey_000000000000000000000000', // placeholder keeps SDK happy; DRY_RUN rules never deny
    rules: [
      // ── Baseline 1: Shield (SQLi, XSS, common attacks) ──────────────────────
      shield({ mode: key ? 'LIVE' : 'DRY_RUN' }),

      // ── Baseline 2: Global abuse rate limit ─────────────────────────────────
      // 300 requests per 60 seconds per IP — generous enough for real users,
      // low enough to catch automated sweeps. Complements the existing
      // express-rate-limit but enforces via Arcjet's ML-enriched decision engine.
      slidingWindow({ mode: key ? 'LIVE' : 'DRY_RUN', interval: 60, max: 300 }),
    ],
  });

  return _aj;
}

/**
 * Returns the shared base client. Throws if called before initArcjet() resolves.
 */
function getArcjet() {
  if (!_aj) throw new Error('Arcjet has not been initialised yet. Ensure initArcjet() is awaited at startup.');
  return _aj;
}

/**
 * Returns the full @arcjet/node module so callers can build withRule() clients.
 */
function getArcjetModule() {
  if (!_ajModule) throw new Error('Arcjet module not loaded yet.');
  return _ajModule;
}

/**
 * Express middleware factory.
 *
 * Accepts:
 *   - Nothing           → lazily resolves the base client on first request
 *   - A pre-built client → uses it directly
 *   - A factory function → called once on the first request, result is cached
 *
 * Usage:
 *   // Global — base rules only
 *   app.use(arcjetMiddleware());
 *
 *   // Per-route escalation — pass a factory that returns a withRule() client
 *   router.post('/apply', arcjetMiddleware(() => {
 *     const { detectBot } = getArcjetModule();
 *     return getArcjet().withRule(detectBot({ mode: 'LIVE', deny: ['AUTOMATED'] }));
 *   }), handler);
 */
function arcjetMiddleware(clientOrFactory) {
  let _client = null; // cached once per middleware instance

  return async function (req, res, next) {
    try {
      if (!_client) {
        _client =
          typeof clientOrFactory === 'function'
            ? clientOrFactory()            // lazy factory — build on first request
            : (clientOrFactory || getArcjet()); // pre-built client or base
      }
      const aj = _client;
      const decision = await aj.protect(req, { requested: 1 });

      if (decision.isErrored()) {
        // SDK failed open — log but allow the request through
        console.error('⚠️  Arcjet decision errored:', decision.reason);
        return next();
      }

      if (decision.isDenied()) {
        if (decision.reason.isRateLimit()) {
          return res.status(429).json({
            success: false,
            message: 'Too many requests. Please slow down and try again.',
          });
        }
        // Shield, bot, filter → 403
        return res.status(403).json({
          success: false,
          message: 'Request blocked by security policy.',
        });
      }

      next();
    } catch (err) {
      // Fail open — never block a real request because of an Arcjet internal error
      console.error('⚠️  Arcjet middleware threw unexpectedly:', err.message);
      next();
    }
  };
}

module.exports = { initArcjet, getArcjet, getArcjetModule, arcjetMiddleware };
