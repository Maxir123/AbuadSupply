// utils/emailTemplate.js
// Shared branded HTML email template for AbuadSupply platform notifications.
// Every notification email goes through this so branding is always consistent.

/**
 * @param {Object} opts
 * @param {string} opts.title      - Heading shown inside the email card
 * @param {string} opts.body       - Inner HTML for the main content block
 * @param {string} [opts.preheader]- Short preview text (hidden, shown in inbox preview)
 * @returns {string} Full HTML email string
 */
const buildEmailTemplate = ({ title, body, preheader = '' }) => {
  const currentYear = new Date().getFullYear();
  const brandColor = '#10b981'; // emerald-500, matches site theme
  const darkBg    = '#111827'; // gray-900
  const cardBg    = '#ffffff';
  const textDark  = '#1f2937'; // gray-800
  const textMuted = '#6b7280'; // gray-500
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title} — AbuadSupply</title>
  <!--[if mso]><noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><![endif]-->
</head>
<body style="margin:0;padding:0;background-color:${darkBg};font-family:'Segoe UI',Arial,sans-serif;">
  <!-- Pre-header (hidden preview text) -->
  ${preheader ? `<span style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${preheader}</span>` : ''}

  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:${darkBg};min-height:100vh;">
    <tr>
      <td align="center" style="padding:40px 16px;">
        <table width="100%" style="max-width:600px;" cellpadding="0" cellspacing="0">

          <!-- Header / Logo area -->
          <tr>
            <td align="center" style="padding-bottom:24px;">
              <a href="${frontendUrl}" style="text-decoration:none;">
                <span style="display:inline-block;font-size:26px;font-weight:800;color:${brandColor};letter-spacing:-0.5px;">
                  Abuad<span style="color:#ffffff;">Supply</span>
                </span>
              </a>
            </td>
          </tr>

          <!-- Main card -->
          <tr>
            <td style="background:${cardBg};border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.3);">
              <!-- Accent top bar -->
              <div style="height:4px;background:linear-gradient(90deg,${brandColor},#0d9488);"></div>

              <div style="padding:36px 40px;">
                <!-- Title -->
                <h1 style="margin:0 0 20px;font-size:22px;font-weight:700;color:${textDark};line-height:1.3;">
                  ${title}
                </h1>

                <!-- Body content injected here -->
                <div style="color:${textDark};font-size:15px;line-height:1.7;">
                  ${body}
                </div>
              </div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="padding:28px 0 0;">
              <p style="margin:0 0 6px;font-size:12px;color:${textMuted};">
                This is an automated notification from AbuadSupply. Please do not reply to this email.
              </p>
              <p style="margin:0;font-size:12px;color:${textMuted};">
                &copy; ${currentYear} AbuadSupply. All rights reserved.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
};

module.exports = { buildEmailTemplate };
