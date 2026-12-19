// utils/sendEmail.js
// Fire-and-forget email sender for AbuadSupply platform notifications.
// Uses Resend API for lightning-fast serverless delivery.
//
// CRITICAL: This function NEVER throws. Any failure is logged and silently
// swallowed so that no business operation (order creation, product creation,
// vendor registration) can be blocked by an email failure.
//
// Required .env variables:
//   RESEND_API_KEY       - From resend.com (must be set — no hardcoded fallback)
//   RESEND_FROM_EMAIL    - Verified sender address e.g. hello@support.abuadsupply.com
//   ADMIN_EMAIL          - Destination for all admin notification emails

const { Resend } = require('resend');

let _resendClient = null;
function getResendClient() {
  if (!_resendClient && process.env.RESEND_API_KEY) {
    _resendClient = new Resend(process.env.RESEND_API_KEY);
  }
  return _resendClient;
}

/**
 * Send a platform notification email using Resend API.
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
  try {
    const fromEmail = process.env.RESEND_FROM_EMAIL;
    const fromName = 'AbuadSupply';

    // Guard: if RESEND_FROM_EMAIL is missing, skip sending rather than falling
    // into sandbox mode or hitting a Resend validation error.
    if (!fromEmail) {
      console.error('[sendEmail] ❌ RESEND_FROM_EMAIL is not set. Email skipped. Set it to your verified domain address (e.g. hello@support.abuadsupply.com).');
      return;
    }

    if (!process.env.RESEND_API_KEY) {
      console.error('[sendEmail] ❌ RESEND_API_KEY is not set. Email skipped.');
      return;
    }

    const resend = getResendClient();
    const { data, error } = await resend.emails.send({
      from: `${fromName} <${fromEmail}>`,
      to,
      subject,
      html,
      text: text || html.replace(/<[^>]*>/g, ''), // strip tags as plain-text fallback
    });

    if (error) {
      console.error(`[sendEmail] ❌ Resend API Error when sending to ${to}:`, error);
      return;
    }

    console.log(`[sendEmail] ✉️  Sent to ${to} via Resend — messageId: ${data?.id}`);
  } catch (err) {
    // Log but never propagate — email failure must not block business operations
    console.error(`[sendEmail] ❌ Failed to send to ${to} (subject: "${subject}"):`, err);
  }
}

module.exports = sendEmail;
