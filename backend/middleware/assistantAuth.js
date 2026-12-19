const crypto = require('crypto');

function safeCompareTokens(provided, expected) {
  if (typeof provided !== 'string' || typeof expected !== 'string' || !expected) {
    return false;
  }
  const hashA = crypto.createHash('sha256').update(provided).digest();
  const hashB = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

const requireAssistantToken = (req, res, next) => {
  const token = req.headers['x-assistant-token'];
  const expected = process.env.ASSISTANT_API_TOKEN;
  if (!safeCompareTokens(token, expected)) {
    return res.status(401).json({ error: 'Unauthorized — invalid assistant token' });
  }
  return next();
};

module.exports = { requireAssistantToken, safeCompareTokens };
