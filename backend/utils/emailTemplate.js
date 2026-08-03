const buildEmailTemplate = ({ title, body, preheader = '' }) => {
  const currentYear = new Date().getFullYear();
  const brandColor = '#10b981';       // emerald-500
  const brandColorDark = '#0d9488';   // teal-600
  const pageBg    = '#f3f4f6';        // gray-100
  const cardBg    = '#ffffff';
  const textDark  = '#1f2937';        // gray-800
  const textMuted = '#6b7280';        // gray-500
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
  const logoUrl = process.env.EMAIL_LOGO_URL || '';
  const supportEmail = process.env.SUPPORT_EMAIL || 'support@abuadsupply.com';

  const logoHtml = logoUrl
    ? `<img src="${logoUrl}" alt="AbuadSupply" height="36" style="display:block;height:36px;" />`
    : `<span style="display:inline-block;font-size:26px;font-weight:800;color:${brandColor};letter-spacing:-0.5px;">
         Abuad<span style="color:${textDark};">Supply</span>
       </span>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title} — AbuadSupply</title>
  <!--[if mso]><noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><![endif]-->
</head>
<body style="margin:0;padding:0;background-color:${pageBg};font-family:'Segoe UI',Arial,sans-serif;">
  ${preheader ? `<span style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${preheader}</span>` : ''}

  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:${pageBg};">
    <tr>
      <td align="center" style="padding:40px 16px;">
        <table width="100%" style="max-width:600px;" cellpadding="0" cellspacing="0">

          <!-- Header / Logo -->
          <tr>
            <td align="center" style="padding-bottom:24px;">
              <a href="${frontendUrl}" style="text-decoration:none;">${logoHtml}</a>
            </td>
          </tr>

          <!-- Main card -->
          <tr>
            <td style="background:${cardBg};border-radius:16px;overflow:hidden;border:1px solid #e5e7eb;box-shadow:0 2px 12px rgba(0,0,0,0.05);">
              <div style="height:4px;background:linear-gradient(90deg,${brandColor},${brandColorDark});"></div>
              <div style="padding:40px 40px 36px;">
                <h1 style="margin:0 0 20px;font-size:22px;font-weight:700;color:${textDark};line-height:1.3;">
                  ${title}
                </h1>
                <div style="color:${textDark};font-size:15px;line-height:1.7;">
                  ${body}
                </div>
              </div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="padding:28px 12px 0;">
              <p style="margin:0 0 10px;font-size:13px;color:${textMuted};">
                Questions? We're happy to help — just reply or reach us at
                <a href="mailto:${supportEmail}" style="color:${brandColor};text-decoration:none;">${supportEmail}</a>.
              </p>
              <p style="margin:0 0 6px;font-size:12px;color:${textMuted};">
                This is an automated notification from AbuadSupply.
              </p>
              <p style="margin:0;font-size:12px;color:#9ca3af;">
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
