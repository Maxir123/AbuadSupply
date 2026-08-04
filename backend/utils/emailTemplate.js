const buildEmailTemplate = ({ title, body, preheader = '' }) => {
  const currentYear = new Date().getFullYear();
  const brandColor = '#00B074';       // Main brand green
  const pageBg    = '#f8fafc';        // Soft off-white background
  const cardBg    = '#ffffff';        // Pure white card
  const cardBorder = '#f1f5f9';       // Soft slate border
  const textDark  = '#334155';        // Slate-700
  const textMuted = '#64748b';        // Slate-500
  const frontendUrl = process.env.FRONTEND_URL || 'https://abuad-supply-kappa.vercel.app';
  const logoUrl = process.env.EMAIL_LOGO_URL || 'https://abuad-supply-kappa.vercel.app/logo.png';
  const supportEmail = process.env.SUPPORT_EMAIL || 'support@abuadsupply.com';

  const logoHtml = logoUrl
    ? `<img src="${logoUrl}" alt="AbuadSupply" height="40" style="display:block;height:40px;width:auto;" />`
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
<body style="margin:0;padding:0;background-color:${pageBg};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;">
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
            <td style="background:${cardBg};border-radius:16px;overflow:hidden;border:1px solid ${cardBorder};box-shadow:0 2px 12px rgba(0,0,0,0.02);">
              <div style="height:4px;background-color:${brandColor};"></div>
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
                <a href="mailto:${supportEmail}" style="color:${brandColor};text-decoration:none;font-weight:600;">${supportEmail}</a>.
              </p>
              <p style="margin:0 0 6px;font-size:12px;color:${textMuted};">
                This is an automated notification from AbuadSupply.
              </p>
              <p style="margin:0;font-size:12px;color:#94a3b8;">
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