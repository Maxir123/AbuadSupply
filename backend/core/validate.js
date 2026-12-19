const { z } = require('zod');
const sanitizeHtmlLib = require('sanitize-html');
const net = require('net');

/**
 * Zod request validation middlewares (strips unexpected fields on body/query/params).
 */
function formatZodIssues(issues) {
  return issues.map((issue) => ({
    path: issue.path.join('.') || 'root',
    message: issue.message,
  }));
}

function validateBody(schema) {
  return (req, res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Validation failed',
        errors: formatZodIssues(parsed.error.issues),
      });
    }
    req.body = parsed.data;
    return next();
  };
}

function validateQuery(schema) {
  return (req, res, next) => {
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Invalid query parameters',
        errors: formatZodIssues(parsed.error.issues),
      });
    }
    req.query = parsed.data;
    return next();
  };
}

function validateParams(schema) {
  return (req, res, next) => {
    const parsed = schema.safeParse(req.params);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Invalid route parameters',
        errors: formatZodIssues(parsed.error.issues),
      });
    }
    req.params = parsed.data;
    return next();
  };
}

/**
 * Allowlist rich-text HTML sanitizer for product descriptions & AI outputs.
 * Eliminates scripts, inline event handlers, iframes, SVG, and javascript: URIs.
 */
function sanitizeRichText(dirtyHtml = '') {
  if (typeof dirtyHtml !== 'string') return '';
  return sanitizeHtmlLib(dirtyHtml, {
    allowedTags: [
      'p', 'br', 'b', 'strong', 'i', 'em', 'u', 's',
      'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4',
      'blockquote', 'span', 'div',
    ],
    allowedAttributes: {
      span: ['class'],
      div: ['class'],
    },
    allowedSchemes: ['https', 'http'],
    disallowedTagsMode: 'discard',
  }).trim();
}

function escapeRegex(str = '') {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * SSRF guard for remote image/media URLs submitted to Cloudinary fetchers.
 */
function isSafePublicUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return false;
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host === '0.0.0.0' ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return false;
  }
  if (net.isIP(host)) {
    // Reject loopback, private RFC1918, link-local metadata 169.254.0.0/16, IPv6 ULA/loopback
    if (
      host.startsWith('127.') ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
      host === '::1' ||
      host.startsWith('fe80:') ||
      host.startsWith('fc') ||
      host.startsWith('fd')
    ) {
      return false;
    }
  }
  return true;
}

const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ObjectId format');

module.exports = {
  z,
  objectIdSchema,
  validateBody,
  validateQuery,
  validateParams,
  sanitizeRichText,
  escapeRegex,
  escapeHtml,
  isSafePublicUrl,
};
