// utils/sendEmail.js
// Fire-and-forget email sender for AbuadSupply platform notifications.
// Uses Nodemailer with SMTP credentials from environment variables.
//
// CRITICAL: This function NEVER throws. Any failure is logged and silently
// swallowed so that no business operation (order creation, product creation,
// vendor registration) can be blocked by an email failure.
//
// Required .env variables:
//   SMTP_HOST    - e.g. smtp.gmail.com | smtp.zoho.com | smtp.mailtrap.io
//   SMTP_PORT    - e.g. 465 (SSL) or 587 (STARTTLS)
//   SMTP_USER    - full email address used to authenticate
//   SMTP_PASS    - password or app-specific password
//   ADMIN_EMAIL  - destination address for all admin notification emails

const nodemailer = require('nodemailer');

// Lazily create the transporter once and reuse it across calls.
let _transporter = null;

function getTransporter() {
  if (_transporter) return _transporter;

  const port = parseInt(process.env.SMTP_PORT || '465', 10);
  const secure = port === 465; // true for SSL, false for STARTTLS (587)

  _transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
    connectionTimeout: 5000, // 5 seconds max to connect
    greetingTimeout: 3000,
    socketTimeout: 5000,
  });

  return _transporter;
}

/**
 * Send a platform notification email.
 *
 * @param {Object} opts
 * @param {string}  opts.to       - Recipient email address
 * @param {string}  opts.subject  - Email subject line
 * @param {string}  opts.html     - Full HTML body (use buildEmailTemplate)
 * @param {string}  [opts.text]   - Optional plain-text fallback
 *
 * @returns {Promise<void>} Always resolves — never rejects.
 */
async function sendEmail({ to, subject, html, text }) {
  // Skip silently if SMTP is not configured (e.g. in dev without .env setup)
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.warn('[sendEmail] SMTP not configured — skipping email to:', to);
    return;
  }

  try {
    const transporter = getTransporter();
    const info = await transporter.sendMail({
      from: `"AbuadSupply" <${process.env.SMTP_USER}>`,
      to,
      subject,
      html,
      text: text || html.replace(/<[^>]*>/g, ''), // strip tags as plain-text fallback
    });
    console.log(`[sendEmail] ✉️  Sent to ${to} — messageId: ${info.messageId}`);
  } catch (err) {
    // Log but never propagate — email failure must not block business operations
    console.error(`[sendEmail] ❌ Failed to send to ${to} (subject: "${subject}"):`, err);
  }
}

module.exports = sendEmail;
