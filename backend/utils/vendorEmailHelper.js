const sendEmail = require('./sendEmail');
const path = require('path');
let getRenderer;
try {
  const renderEmail = require('./renderEmail');
  getRenderer = renderEmail.getRenderer;
} catch (err) {
  // Graceful degradation if renderEmail utility is missing
}

const frontendUrl = process.env.FRONTEND_URL || 'https://abuad-supply-kappa.vercel.app';
const adminFrontendUrl = process.env.ADMIN_FRONTEND_URL || 'https://abuad-supply-kappa.vercel.app/admin';

async function renderReactEmail(templateName, props) {
  try {
    if (!getRenderer) return null;
    const render = await getRenderer();
    const templatePath = path.join(__dirname, '../emails/templates', templateName);
    
    // We dynamically require the compiled component logic from our babel utility
    const requireJsx = require('./renderEmail').requireJsx;
    const Component = requireJsx(templatePath);
    
    return render(Component(props));
  } catch (err) {
    console.error(`[vendorEmailHelper] React Email render error for ${templateName}:`, err);
    return null;
  }
}

// Fallback HTML builder if React Email fails or for old templates
const { buildEmailTemplate } = require('./emailTemplate');

/**
 * 1. Vendor Application Received (To Vendor)
 */
async function sendApplicationReceivedEmail(vendorEmail, vendorName) {
  try {
    if (!vendorEmail) return;
    const reactHtml = await renderReactEmail('VendorApplicationReceivedEmail.jsx', { vendorName });
    
    // Fallback if compilation fails
    let html = reactHtml;
    if (!html) {
      const bodyHtml = `
        <p style="margin:0 0 16px;color:#334155;font-size:16px;">Hi <strong>${vendorName}</strong>, thanks so much for applying! 🎉</p>
        <p style="margin:0 0 20px;color:#64748b;font-size:14px;line-height:1.6;">We've received your vendor application and we're genuinely excited you want to sell on AbuadSupply. Our team is looking it over now, and we'll get back to you as soon as a decision is made — usually within a couple of days.</p>
        <div style="background:#f8fafc;border:1px solid #f1f5f9;border-radius:12px;padding:16px 20px;margin-bottom:24px;">
          <p style="margin:0;color:#64748b;font-size:14px;line-height:1.5;">In the meantime, feel free to check your application status anytime from your dashboard. No need to reapply or follow up — we'll email you the moment there's an update.</p>
        </div>
        <a href="${frontendUrl}/vendor" style="display:inline-block;background:#00B074;color:#ffffff;font-weight:600;padding:12px 24px;border-radius:8px;text-decoration:none;font-size:14px;box-shadow:0 1px 2px rgba(0,0,0,0.05);">Go to Dashboard →</a>
      `;
      html = buildEmailTemplate({ title: 'Application Received!', body: bodyHtml, preheader: `We've received your vendor application.` });
    }

    await sendEmail({
      to: vendorEmail,
      subject: `Application Received — Welcome to AbuadSupply!`,
      html
    });
  } catch (err) {
    console.error('[vendorEmailHelper] sendApplicationReceivedEmail Error:', err);
  }
}

/**
 * 2. Vendor Approved (To Vendor)
 */
async function sendVendorApprovedEmail(vendorEmail, vendorName) {
  try {
    if (!vendorEmail) return;
    const reactHtml = await renderReactEmail('VendorApprovedEmail.jsx', { vendorName });
    
    let html = reactHtml;
    if (!html) {
      const bodyHtml = `
        <p style="margin:0 0 16px;color:#334155;font-size:16px;">Congratulations, <strong>${vendorName}</strong> — you're officially a vendor! 🚀</p>
        <p style="margin:0 0 20px;color:#64748b;font-size:14px;line-height:1.6;">Welcome aboard! Your application was approved and we've set you up with a free subscription plan to get started, no strings attached. We can't wait to see what you bring to the marketplace.</p>
        <div style="background:#f8fafc;border:1px solid #f1f5f9;border-radius:12px;padding:16px 20px;margin-bottom:24px;">
          <p style="margin:0;color:#64748b;font-size:14px;line-height:1.5;">Head into your dashboard to add your first products, set up your store profile, and start reaching customers across Nigeria.</p>
        </div>
        <a href="${frontendUrl}/vendor/dashboard" style="display:inline-block;background:#00B074;color:#ffffff;font-weight:600;padding:12px 24px;border-radius:8px;text-decoration:none;font-size:14px;box-shadow:0 1px 2px rgba(0,0,0,0.05);">Access Your Dashboard →</a>
      `;
      html = buildEmailTemplate({ title: 'Account Approved!', body: bodyHtml, preheader: `Your vendor account has been approved.` });
    }

    await sendEmail({
      to: vendorEmail,
      subject: `Account Approved — You can now sell on AbuadSupply!`,
      html
    });
  } catch (err) {
    console.error('[vendorEmailHelper] sendVendorApprovedEmail Error:', err);
  }
}

/**
 * 3. Registration Fee Payment Verified (To Vendor & Admin)
 */
async function sendRegistrationPaymentEmails(vendorEmail, vendorName, amount) {
  try {
    // To Vendor
    if (vendorEmail) {
      const vendorHtml = `
        <p style="margin:0 0 16px;color:#334155;font-size:16px;">Hi <strong>${vendorName}</strong>, we received your payment! 💳</p>
        <p style="margin:0 0 16px;color:#64748b;font-size:14px;line-height:1.6;">Your registration fee of <strong style="color:#334155;">₦${Number(amount).toLocaleString()}</strong> was successfully processed.</p>
        <p style="margin:0 0 24px;color:#64748b;font-size:14px;line-height:1.6;">Your payment is currently under review by our team. We will notify you once it's approved.</p>
      `;
      await sendEmail({
        to: vendorEmail,
        subject: `Payment Received — Registration Fee`,
        html: buildEmailTemplate({ title: 'Payment Received', body: vendorHtml, preheader: `Your registration fee payment of ₦${Number(amount).toLocaleString()} was successful.` })
      });
    }

    // To Admin
    if (process.env.ADMIN_EMAIL) {
      const adminHtml = `
        <p style="margin:0 0 16px;color:#334155;font-size:16px;">A new registration fee payment has been made.</p>
        <div style="background:#f8fafc;border:1px solid #f1f5f9;border-radius:12px;padding:16px 20px;margin-bottom:24px;">
          <p style="margin:0 0 8px;color:#64748b;font-size:14px;"><strong>Vendor:</strong> ${vendorName} (${vendorEmail || 'N/A'})</p>
          <p style="margin:0;color:#64748b;font-size:14px;"><strong>Amount:</strong> <span style="color:#00B074;font-weight:bold;">₦${Number(amount).toLocaleString()}</span></p>
        </div>
        <a href="${adminFrontendUrl}/vendor-payments" style="display:inline-block;background:#00B074;color:#ffffff;font-weight:600;padding:12px 24px;border-radius:8px;text-decoration:none;font-size:14px;box-shadow:0 1px 2px rgba(0,0,0,0.05);">Review Payments →</a>
      `;
      await sendEmail({
        to: process.env.ADMIN_EMAIL,
        subject: `Registration Fee Paid — ${vendorName}`,
        html: buildEmailTemplate({ title: 'New Vendor Payment', body: adminHtml, preheader: `${vendorName} paid their registration fee.` })
      });
    }
  } catch (err) {
    console.error('[vendorEmailHelper] sendRegistrationPaymentEmails Error:', err);
  }
}

/**
 * 4. Subscription Payment Verified (To Vendor & Admin)
 */
async function sendSubscriptionPaymentEmails(vendorEmail, vendorName, planName, amount) {
  try {
    if (vendorEmail) {
      const vendorHtml = `
        <p style="margin:0 0 16px;color:#334155;font-size:16px;">Hi <strong>${vendorName}</strong>, your subscription payment was successful! 💳</p>
        <p style="margin:0 0 16px;color:#64748b;font-size:14px;line-height:1.6;">We have received your payment of <strong style="color:#334155;">₦${Number(amount).toLocaleString()}</strong> for the <strong style="color:#334155;">${planName}</strong> plan.</p>
        <p style="margin:0 0 24px;color:#64748b;font-size:14px;line-height:1.6;">Your subscription has been successfully activated.</p>
        <a href="${frontendUrl}/vendor/subscription" style="display:inline-block;background:#00B074;color:#ffffff;font-weight:600;padding:12px 24px;border-radius:8px;text-decoration:none;font-size:14px;box-shadow:0 1px 2px rgba(0,0,0,0.05);">View Subscription →</a>
      `;
      await sendEmail({
        to: vendorEmail,
        subject: `Subscription Payment Successful`,
        html: buildEmailTemplate({ title: 'Subscription Renewed', body: vendorHtml, preheader: `Your subscription payment of ₦${Number(amount).toLocaleString()} was successful.` })
      });
    }

    if (process.env.ADMIN_EMAIL) {
      const adminHtml = `
        <p style="margin:0 0 16px;color:#334155;font-size:16px;">A vendor subscription payment has been made.</p>
        <div style="background:#f8fafc;border:1px solid #f1f5f9;border-radius:12px;padding:16px 20px;margin-bottom:24px;">
          <p style="margin:0 0 8px;color:#64748b;font-size:14px;"><strong>Vendor:</strong> ${vendorName} (${vendorEmail || 'N/A'})</p>
          <p style="margin:0 0 8px;color:#64748b;font-size:14px;"><strong>Plan:</strong> ${planName}</p>
          <p style="margin:0;color:#64748b;font-size:14px;"><strong>Amount:</strong> <span style="color:#00B074;font-weight:bold;">₦${Number(amount).toLocaleString()}</span></p>
        </div>
        <a href="${adminFrontendUrl}/vendor-payments" style="display:inline-block;background:#00B074;color:#ffffff;font-weight:600;padding:12px 24px;border-radius:8px;text-decoration:none;font-size:14px;box-shadow:0 1px 2px rgba(0,0,0,0.05);">Review Payments →</a>
      `;
      await sendEmail({
        to: process.env.ADMIN_EMAIL,
        subject: `Subscription Fee Paid — ${vendorName}`,
        html: buildEmailTemplate({ title: 'Subscription Payment', body: adminHtml, preheader: `${vendorName} paid for a subscription.` })
      });
    }
  } catch (err) {
    console.error('[vendorEmailHelper] sendSubscriptionPaymentEmails Error:', err);
  }
}

/**
 * 5. Boost Payment Verified (To Vendor & Admin)
 */
async function sendBoostPaymentEmails(vendorEmail, vendorName, amount) {
  try {
    if (vendorEmail) {
      const vendorHtml = `
        <p style="margin:0 0 16px;color:#334155;font-size:16px;">Hi <strong>${vendorName}</strong>, your product boost was successful! 🚀</p>
        <p style="margin:0 0 16px;color:#64748b;font-size:14px;line-height:1.6;">We have received your payment of <strong style="color:#334155;">₦${Number(amount).toLocaleString()}</strong>.</p>
        <p style="margin:0 0 24px;color:#64748b;font-size:14px;line-height:1.6;">Your product has now been boosted and will rank higher in searches and categories.</p>
        <a href="${frontendUrl}/vendor/products" style="display:inline-block;background:#00B074;color:#ffffff;font-weight:600;padding:12px 24px;border-radius:8px;text-decoration:none;font-size:14px;box-shadow:0 1px 2px rgba(0,0,0,0.05);">Manage Products →</a>
      `;
      await sendEmail({
        to: vendorEmail,
        subject: `Product Boost Activated! 🚀`,
        html: buildEmailTemplate({ title: 'Boost Activated', body: vendorHtml, preheader: `Your product boost payment of ₦${Number(amount).toLocaleString()} was successful.` })
      });
    }

    if (process.env.ADMIN_EMAIL) {
      const adminHtml = `
        <p style="margin:0 0 16px;color:#334155;font-size:16px;">A vendor has purchased a product boost.</p>
        <div style="background:#f8fafc;border:1px solid #f1f5f9;border-radius:12px;padding:16px 20px;margin-bottom:24px;">
          <p style="margin:0 0 8px;color:#64748b;font-size:14px;"><strong>Vendor:</strong> ${vendorName} (${vendorEmail || 'N/A'})</p>
          <p style="margin:0;color:#64748b;font-size:14px;"><strong>Amount:</strong> <span style="color:#00B074;font-weight:bold;">₦${Number(amount).toLocaleString()}</span></p>
        </div>
      `;
      await sendEmail({
        to: process.env.ADMIN_EMAIL,
        subject: `Product Boost Purchased — ${vendorName}`,
        html: buildEmailTemplate({ title: 'New Boost Payment', body: adminHtml, preheader: `${vendorName} purchased a product boost.` })
      });
    }
  } catch (err) {
    console.error('[vendorEmailHelper] sendBoostPaymentEmails Error:', err);
  }
}

module.exports = {
  sendApplicationReceivedEmail,
  sendVendorApprovedEmail,
  sendRegistrationPaymentEmails,
  sendSubscriptionPaymentEmails,
  sendBoostPaymentEmails
};