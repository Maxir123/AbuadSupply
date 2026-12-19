const Anthropic = require('@anthropic-ai/sdk');
const expressAsyncHandler = require('express-async-handler');
const { sanitizeRichText } = require('../core/validate');

// ── In-memory rate limiter: 10 calls per vendor per hour ──────────────────────
const rateLimitMap = new Map(); // vendorId → [timestamps]
const RATE_LIMIT = 10;
const WINDOW_MS = 60 * 60 * 1000; // 1 hour

function checkRateLimit(vendorId) {
  const now = Date.now();
  const timestamps = (rateLimitMap.get(vendorId) || []).filter(
    (t) => now - t < WINDOW_MS
  );
  if (timestamps.length >= RATE_LIMIT) {
    return { allowed: false, remaining: 0 };
  }
  timestamps.push(now);
  rateLimitMap.set(vendorId, timestamps);
  return { allowed: true, remaining: RATE_LIMIT - timestamps.length };
}

// ── POST /api/products/generate-details ───────────────────────────────────────
const generateProductDetails = expressAsyncHandler(async (req, res) => {
  const vendorId = req.vendor?._id?.toString();
  if (!vendorId) {
    return res.status(401).json({ message: 'Vendor not authenticated' });
  }

  // Rate limit check
  const rl = checkRateLimit(vendorId);
  if (!rl.allowed) {
    return res.status(429).json({
      message: 'AI generation limit reached (10 per hour). Please try again later.',
    });
  }

  const { name, mainCategory, subCategory, brand, existingAttributes, rawNotes } = req.body;

  if (!name || !mainCategory) {
    return res.status(400).json({ message: 'Product name and main category are required.' });
  }

  // Truncate rawNotes server-side to control token cost
  const truncatedNotes = rawNotes
    ? String(rawNotes).slice(0, 2000)
    : '';

  // Safely serialise existing attributes
  const existingAttrsText =
    existingAttributes && typeof existingAttributes === 'object' && Object.keys(existingAttributes).length > 0
      ? JSON.stringify(existingAttributes)
      : 'None provided';

  const systemPrompt = `You are an expert e-commerce copywriter for Abuad Supply, a trusted nationwide Nigerian online marketplace. 
Your job is to generate compelling, benefits-led product listings that resonate with shoppers across Nigeria.

Rules:
- Write the description in HTML using only these tags: <h3>, <p>, <ul>, <li>, <strong>, <em>. No <div>, no inline styles.
- Keep descriptions concise (150–250 words max). Lead with benefits, not specs.
- Use warm, confident Nigerian English — avoid British or American idioms that feel foreign.
- For suggestedAttributes: return ONLY keys that logically apply to the given category. Return an empty object {} if none apply.
- Respond with VALID JSON ONLY — no markdown fences, no explanation outside the JSON.

Output format (strict JSON):
{
  "description": "<h3>...</h3><p>...</p>",
  "suggestedAttributes": {
    "attributeKey": "value"
  }
}`;

  const userPrompt = `Generate product listing details for:
Product name: ${name}
Main Category: ${mainCategory}
Sub Category: ${subCategory || 'Not specified'}
Brand: ${brand || 'Not specified'}
Already-filled attributes: ${existingAttrsText}
${truncatedNotes ? `\nVendor's raw notes / spec sheet (use to inform specs and description):\n${truncatedNotes}` : ''}

Return JSON only.`;

  // Verify API key is set
  if (!process.env.ANTHROPIC_API_KEY) {
    console.error('[generateProductDetails] ANTHROPIC_API_KEY is not set');
    return res.status(502).json({
      message: 'AI service is not configured. Please ask the admin to set ANTHROPIC_API_KEY.',
    });
  }

  let anthropicResponse;
  try {
    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    anthropicResponse = await client.messages.create({
      model: 'claude-sonnet-4-5',
      max_tokens: 900,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }],
    });
  } catch (apiErr) {
    console.error('[generateProductDetails] Anthropic API error:', apiErr?.message || apiErr);
    return res.status(502).json({
      message: 'AI service is temporarily unavailable. Please try again in a moment.',
    });
  }

  // Extract and parse the text content
  const rawText = anthropicResponse?.content?.[0]?.text || '';

  // Strip markdown code fences if model wraps output despite instruction
  const cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch (parseErr) {
    console.error('[generateProductDetails] JSON parse error. Raw text:', rawText);
    return res.status(502).json({
      message: 'AI returned an unexpected format. Please try again.',
    });
  }

  const description =
    typeof parsed.description === 'string' ? sanitizeRichText(parsed.description) : '';
  const suggestedAttributes =
    parsed.suggestedAttributes && typeof parsed.suggestedAttributes === 'object'
      ? parsed.suggestedAttributes
      : {};

  return res.json({
    description,
    suggestedAttributes,
    remainingGenerations: rl.remaining,
  });
});

module.exports = { generateProductDetails };
