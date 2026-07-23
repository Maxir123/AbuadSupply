const sendEmail = require('./sendEmail');
const { buildEmailTemplate } = require('./emailTemplate');

const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';

async function sendWelcomeEmail(userEmail, userName) {
  try {
    if (!userEmail) return;
    
    const bodyHtml = `
      <p style="margin:0 0 16px;color:#374151;font-size:16px;">Hi <strong>${userName}</strong>, welcome to AbuadSupply! 🎉</p>
      <p style="margin:0 0 24px;color:#6b7280;font-size:14px;">We're excited to have you on board. Start exploring the best marketplace tailored for you!</p>
      <a href="${frontendUrl}" style="display:inline-block;background:#10b981;color:#ffffff;font-weight:600;padding:12px 24px;border-radius:8px;text-decoration:none;font-size:14px;">Start Shopping →</a>
    `;

    await sendEmail({
      to: userEmail,
      subject: `Welcome to AbuadSupply!`,
      html: buildEmailTemplate({ 
        title: 'Welcome Aboard!', 
        body: bodyHtml, 
        preheader: `We're excited to have you on board, ${userName}.` 
      })
    });
  } catch (err) {
    console.error('[userEmailHelper] sendWelcomeEmail Error:', err);
  }
}

module.exports = { sendWelcomeEmail };
