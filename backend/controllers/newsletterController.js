const expressAsyncHandler = require('express-async-handler');
const Newsletter = require('../models/newsletterModel');
const sendEmail = require('../utils/sendEmail');
const { buildEmailTemplate } = require('../utils/emailTemplate');
const { escapeHtml } = require('../core/validate');

// POST /api/newsletter/subscribe
const subscribe = expressAsyncHandler(async (req, res) => {
  const { email } = req.body;

  if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
    return res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
  }

  const existing = await Newsletter.findOne({ email: email.toLowerCase() });

  if (existing) {
    if (existing.isActive) {
      return res.status(400).json({ success: false, message: 'This email is already subscribed!' });
    }
    // Re-subscribe if they previously unsubscribed
    existing.isActive = true;
    existing.subscribedAt = new Date();
    await existing.save();
  } else {
    await Newsletter.create({ email: email.toLowerCase() });
  }

  // Welcome email to subscriber (fire-and-forget)
  const welcomeBody = `
    <p style="margin:0 0 16px;color:#374151;font-size:16px;">Welcome to the AbuadSupply community! 🎉</p>
    <p style="margin:0 0 20px;color:#6b7280;">You're now subscribed to our newsletter. Here's what you'll get:</p>
    <ul style="margin:0 0 24px;padding-left:20px;color:#374151;line-height:2;">
      <li>🛍️ Exclusive deals and flash sales</li>
      <li>📦 New product arrivals across Nigeria</li>
      <li>✨ Marketplace updates and announcements</li>
    </ul>
    <p style="margin:0 0 24px;color:#6b7280;font-size:14px;">We'll never spam you. Unsubscribe any time.</p>
    <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/products" 
       style="display:inline-block;background:#10b981;color:#ffffff;font-weight:600;padding:12px 24px;border-radius:8px;text-decoration:none;font-size:14px;">
      Start Shopping →
    </a>
  `;
  sendEmail({
    to: email,
    subject: '🎉 Welcome to AbuadSupply Newsletter!',
    html: buildEmailTemplate({
      title: 'Welcome to AbuadSupply!',
      body: welcomeBody,
      preheader: 'Thanks for subscribing — deals, drops, and marketplace updates are on their way.',
    }),
  }).catch(err => console.error('[newsletterController] Welcome email error:', err));

  // Notify admin of new subscriber (fire-and-forget)
  sendEmail({
    to: process.env.ADMIN_EMAIL,
    subject: `New Newsletter Subscriber: ${email}`,
    html: buildEmailTemplate({
      title: 'New Newsletter Subscriber',
      body: `<p style="color:#374151;">A new user has subscribed to the newsletter.</p>
             <p style="color:#111827;font-weight:600;font-size:16px;">${escapeHtml(email)}</p>`,
      preheader: `${escapeHtml(email)} just subscribed to the AbuadSupply newsletter.`,
    }),
  }).catch(err => console.error('[newsletterController] Admin notify error:', err));

  res.status(201).json({
    success: true,
    message: "You're subscribed! Check your inbox for a welcome email.",
  });
});

// GET /api/newsletter/subscribers  (admin only)
const getSubscribers = expressAsyncHandler(async (req, res) => {
  const subscribers = await Newsletter.find({ isActive: true }).sort({ subscribedAt: -1 });
  res.json({ success: true, count: subscribers.length, subscribers });
});

// DELETE /api/newsletter/unsubscribe  (by email token or body)
const unsubscribe = expressAsyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ success: false, message: 'Email required.' });
  await Newsletter.findOneAndUpdate({ email: email.toLowerCase() }, { isActive: false });
  res.json({ success: true, message: 'You have been unsubscribed.' });
});

module.exports = { subscribe, getSubscribers, unsubscribe };
