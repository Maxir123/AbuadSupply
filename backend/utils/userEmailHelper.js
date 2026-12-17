const sendEmail = require('./sendEmail');
const { buildEmailTemplate } = require('./emailTemplate');

const frontendUrl = process.env.FRONTEND_URL || 'https://abuad-supply-kappa.vercel.app';

async function sendWelcomeEmail(userEmail, userName) {
  try {
    if (!userEmail) return;
    
    const bodyHtml = `
      <p style="margin:0 0 16px;color:#334155;font-size:16px;">Hi <strong>${userName}</strong>, welcome to AbuadSupply! 🎉</p>
      
      <p style="margin:0 0 24px;color:#64748b;font-size:14px;line-height:1.6;">
        We're thrilled to have you join the number one marketplace built exclusively for the Afe Babalola University campus. Whether you're looking for a quick bite, trendy fashion, or everyday essentials, we've got you covered.
      </p>

      <h3 style="margin:0 0 16px;color:#334155;font-size:15px;font-weight:600;">Explore popular categories:</h3>

      <!-- 2x2 Grid for Categories (Using tables for universal email client support) -->
      <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:32px;">
        <tr>
          <td width="48%" style="background:#f8fafc;border:1px solid #f1f5f9;border-radius:12px;padding:16px;text-align:center;">
            <span style="font-size:24px;display:block;margin-bottom:8px;">🍔</span>
            <strong style="color:#334155;font-size:14px;display:block;margin-bottom:4px;">Food & Snacks</strong>
            <span style="color:#64748b;font-size:12px;">Delivered hot & fast</span>
          </td>
          <td width="4%"></td> <!-- Spacer -->
          <td width="48%" style="background:#f8fafc;border:1px solid #f1f5f9;border-radius:12px;padding:16px;text-align:center;">
            <span style="font-size:24px;display:block;margin-bottom:8px;">👕</span>
            <strong style="color:#334155;font-size:14px;display:block;margin-bottom:4px;">Fashion</strong>
            <span style="color:#64748b;font-size:12px;">Trendy campus styles</span>
          </td>
        </tr>
        <tr><td height="12" colspan="3"></td></tr> <!-- Row Spacer -->
        <tr>
          <td width="48%" style="background:#f8fafc;border:1px solid #f1f5f9;border-radius:12px;padding:16px;text-align:center;">
            <span style="font-size:24px;display:block;margin-bottom:8px;">📚</span>
            <strong style="color:#334155;font-size:14px;display:block;margin-bottom:4px;">Study Essentials</strong>
            <span style="color:#64748b;font-size:12px;">Stationery & supplies</span>
          </td>
          <td width="4%"></td> <!-- Spacer -->
          <td width="48%" style="background:#f8fafc;border:1px solid #f1f5f9;border-radius:12px;padding:16px;text-align:center;">
            <span style="font-size:24px;display:block;margin-bottom:8px;">📱</span>
            <strong style="color:#334155;font-size:14px;display:block;margin-bottom:4px;">Gadgets</strong>
            <span style="color:#64748b;font-size:12px;">Accessories you need</span>
          </td>
        </tr>
      </table>

      <div style="text-align:center;">
        <a href="${frontendUrl}" style="display:inline-block;background:#00B074;color:#ffffff;font-weight:600;padding:14px 28px;border-radius:8px;text-decoration:none;font-size:14px;box-shadow:0 1px 2px rgba(0,0,0,0.05);">Start Shopping →</a>
      </div>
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