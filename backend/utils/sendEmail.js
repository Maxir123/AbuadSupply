// utils/sendEmail.js
// Fire-and-forget email sender for AbuadSupply platform notifications.
// Uses Resend API for lightning-fast serverless delivery.
//
// CRITICAL: This function NEVER throws. Any failure is logged and silently
// swallowed so that no business operation (order creation, product creation,
// vendor registration) can be blocked by an email failure.
//
// Required .env variables:
//   RESEND_API_KEY - From resend.com
//   SMTP_USER or RESEND_FROM_EMAIL - e.g. hello@abuadsupply.com
//   ADMIN_EMAIL  - destination address for all admin notification emails

const { Resend } = require('resend');

// Initialize Resend with the provided API key (or fallback to the one provided by user)
const resend = new Resend(process.env.RESEND_API_KEY || 're_egvLEoJt_4F9ivARpAd8U65bcHEFVU8S1');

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
    // Note: Resend requires a verified domain to send from (e.g. support@yourdomain.com).
    // If you haven't verified a domain yet, use onboarding@resend.dev, but note that
    // it will ONLY send to the email address you registered your Resend account with.
    // Set RESEND_FROM_EMAIL in your Vercel .env once you verify your custom domain!
    const fromEmail = process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev';
    const fromName = "AbuadSupply";

    // If the fromEmail is the default onboarding address, we are in a testing sandbox.
    // In this case, Resend ONLY allows sending to the verified owner's email address.
    // We try to override the `to` address with ADMIN_EMAIL so the tester actually receives it.
    let finalTo = to;
    if (fromEmail === 'onboarding@resend.dev' && process.env.ADMIN_EMAIL) {
      console.warn(`[sendEmail] ⚠️  Sandbox mode detected. Overriding recipient '${to}' to ADMIN_EMAIL '${process.env.ADMIN_EMAIL}' to prevent Resend validation errors.`);
      finalTo = process.env.ADMIN_EMAIL;
    }

    const { data, error } = await resend.emails.send({
      from: `${fromName} <${fromEmail}>`,
      to: finalTo,
      subject: (finalTo !== to) ? `[TESTING for ${to}] ${subject}` : subject,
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
