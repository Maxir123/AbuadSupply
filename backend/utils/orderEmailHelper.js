const path = require('path');
const User = require('../models/userModel');
const Order = require('../models/orderModel');
const sendEmail = require('./sendEmail');
const { compileEmail } = require('./renderEmail');
const { buildEmailTemplate } = require('./emailTemplate');
const { koboToNaira, formatNairaFromKobo } = require('../core/money');
const { escapeHtml } = require('../core/validate');

async function sendOrderConfirmationEmails(orderId) {
  console.log('[sendOrderConfirmationEmails] Entered helper with orderId:', orderId);
  try {
    const savedOrder = await Order.findById(orderId).lean();
    console.log('[sendOrderConfirmationEmails] Found savedOrder:', !!savedOrder);
    if (!savedOrder) return;

    const buyer = await User.findById(savedOrder.user).select('name email').lean();
    console.log('[sendOrderConfirmationEmails] Found buyer:', !!buyer, 'Email:', buyer?.email);
    const buyerEmail = buyer?.email;
    const buyerName  = buyer?.name || 'Customer';

    const adminFrontendUrl = process.env.ADMIN_FRONTEND_URL || 'https://abuad-supply-kappa.vercel.app/admin';
    const orderAdminLink    = `${adminFrontendUrl}/orders/${savedOrder._id}`;

    // Map order data for React Email
    // Flatten items from subOrders (the order schema stores items inside subOrders[].items,
    // not as a top-level items array)
    const allItems = [];
    if (savedOrder.subOrders && savedOrder.subOrders.length > 0) {
      for (const sub of savedOrder.subOrders) {
        if (sub.items && Array.isArray(sub.items)) {
          allItems.push(...sub.items);
        }
      }
    }
    // Fallback: if top-level items exists and subOrders is empty, use it directly
    if (allItems.length === 0 && savedOrder.items && savedOrder.items.length > 0) {
      allItems.push(...savedOrder.items);
    }

    // Ensure image URLs are absolute for email clients
    const baseUrl = process.env.FRONTEND_URL || 'https://abuad-supply-kappa.vercel.app';
    const processedItems = allItems.map(item => {
      let imageUrl = item.image;
      if (imageUrl && !imageUrl.startsWith('http')) {
        imageUrl = `${baseUrl}${imageUrl.startsWith('/') ? '' : '/'}${imageUrl}`;
      }
      return { ...item, image: imageUrl };
    });

    const mappedOrder = {
      _id: savedOrder._id.toString(),
      orderNumber: savedOrder.orderNumber || null,
      customerName: buyerName,
      customerEmail: buyerEmail,
      customerPhone: savedOrder.shippingAddress?.phone || buyer?.phone || null,
      items: processedItems.map((it) => ({
        ...it,
        price: koboToNaira(it.price || 0),
        total: koboToNaira(it.total || (it.price || 0) * (it.quantity || 1)),
      })),
      shippingAddress: savedOrder.shippingAddress || {},
      // Pass the full subOrders array for per-vendor product breakdown in admin email (Naira values for template)
      subOrders: savedOrder.subOrders
        ? savedOrder.subOrders.map(sub => ({
            vendorId: sub.vendorId?.toString(),
            vendorName: sub.vendorName || 'Unknown Vendor',
            subtotal: koboToNaira(sub.subtotal || 0),
            items: (sub.items || []).map(item => {
              let imageUrl = item.image;
              if (imageUrl && !imageUrl.startsWith('http')) {
                imageUrl = `${baseUrl}${imageUrl.startsWith('/') ? '' : '/'}${imageUrl}`;
              }
              return {
                ...item,
                image: imageUrl,
                price: koboToNaira(item.price || 0),
                total: koboToNaira(item.total || (item.price || 0) * (item.quantity || 1)),
              };
            }),
          }))
        : [],
      summary: {
        subtotal: koboToNaira(savedOrder.subtotal || 0),
        deliveryFee: koboToNaira(savedOrder.shippingCost || 0),
        discount: koboToNaira(savedOrder.discountAmount || savedOrder.couponDiscount || 0),
        total: koboToNaira(savedOrder.totalPrice || 0),
        paymentMethod: savedOrder.paymentInfo?.method || 'cod',
        estimatedDate: savedOrder.estimatedDeliveryAt || savedOrder.estimatedDelivery || null
      },
      subOrdersCount: savedOrder.subOrders ? savedOrder.subOrders.length : 1,
      orderAdminLink,
      isPaid: savedOrder.isPaid
    };

    const formattedOrderTotal = formatNairaFromKobo(savedOrder.totalPrice || 0);

    // --- Admin email ---
    if (process.env.ADMIN_EMAIL) {
      console.log('[sendOrderConfirmationEmails] Compiling and sending Admin email...');
      try {
        const adminTemplatePath = path.resolve(__dirname, '../emails/templates/AdminOrderNotificationEmail.jsx');
        let adminHtml = await compileEmail(adminTemplatePath, { order: mappedOrder });
        
        // Vercel Serverless Fallback
        if (!adminHtml) {
          const bodyHtml = `
            <h3>New Order Placed!</h3>
            <p><strong>Order ID:</strong> ${escapeHtml(mappedOrder._id)}</p>
            <p><strong>Customer:</strong> ${escapeHtml(mappedOrder.customerName)} (${escapeHtml(mappedOrder.customerEmail || '')})</p>
            <p><strong>Total:</strong> ${formattedOrderTotal}</p>
            <a href="${mappedOrder.orderAdminLink}">View Order in Admin Panel</a>
          `;
          adminHtml = buildEmailTemplate({ title: 'New Order Received', body: bodyHtml, preheader: 'A new order has been placed on AbuadSupply.' });
        }

        // Fixed: Use allItems.length instead of savedOrder.items.length
        await sendEmail({
          to: process.env.ADMIN_EMAIL,
          subject: `New Order Placed (${formattedOrderTotal}) — ${allItems.length} item(s)`,
          html: adminHtml,
        });
        console.log('[sendOrderConfirmationEmails] Admin email sent successfully!');
      } catch (err) {
        console.error('[sendOrderConfirmationEmails] Admin email REJECTED:', err);
      }
    }

    // --- Buyer confirmation email ---
    if (buyerEmail) {
      console.log('[sendOrderConfirmationEmails] Compiling and sending Buyer email...');
      try {
        const buyerTemplatePath = path.resolve(__dirname, '../emails/templates/OrderConfirmationEmail.jsx');
        let buyerHtml = await compileEmail(buyerTemplatePath, { order: mappedOrder });

        // Vercel Serverless Fallback
        if (!buyerHtml) {
          const bodyHtml = `
            <h3>Thank you for your order, ${escapeHtml(mappedOrder.customerName)}!</h3>
            <p>Your order <strong>#${escapeHtml(mappedOrder.orderNumber || mappedOrder._id.substring(0, 8))}</strong> has been confirmed.</p>
            <p><strong>Total:</strong> ${formattedOrderTotal}</p>
            <p>We'll notify you once it ships.</p>
            <a href="${baseUrl}/user/orders/${mappedOrder._id}">Track Your Order</a>
          `;
          buyerHtml = buildEmailTemplate({ title: 'Order Confirmed', body: bodyHtml, preheader: `Your order #${escapeHtml(mappedOrder.orderNumber || mappedOrder._id.substring(0, 8))} is confirmed.` });
        }

        await sendEmail({
          to: buyerEmail,
          subject: `Order Confirmed — Thank you, ${buyerName}! ✅`,
          html: buyerHtml,
        });
        console.log('[sendOrderConfirmationEmails] Buyer email sent successfully!');
      } catch (err) {
        console.error('[sendOrderConfirmationEmails] Buyer email REJECTED:', err);
      }
    }

    // --- Vendor notification emails (one per subOrder) ---
    if (savedOrder.subOrders && savedOrder.subOrders.length > 0) {
      const Vendor = require('../models/vendorModel');
      const adminFrontendUrlForVendor = process.env.ADMIN_FRONTEND_URL || 'https://admin.abuadsupply.com';

      for (const sub of savedOrder.subOrders) {
        try {
          const vendor = await Vendor.findById(sub.vendorId).select('name email').lean();
          if (!vendor || !vendor.email) {
            console.warn(`[sendOrderConfirmationEmails] Vendor ${sub.vendorId} not found or has no email — skipping.`);
            continue;
          }

          const vendorOrderLink = `${adminFrontendUrlForVendor}/orders/${savedOrder._id}`;

          // Build an image-rich product row for each item in this vendor's subOrder
          const subItemsHtml = (sub.items || []).map(i => {
            let imageUrl = i.image;
            if (imageUrl && !imageUrl.startsWith('http')) {
              const base = process.env.FRONTEND_URL || 'https://www.abuadsupply.com';
              imageUrl = `${base}${imageUrl.startsWith('/') ? '' : '/'}${imageUrl}`;
            }
            const imgTag = imageUrl
              ? `<img src="${imageUrl}" alt="${i.name}" width="56" height="56" style="width:56px;height:56px;object-fit:cover;border-radius:8px;display:block;" />`
              : `<div style="width:56px;height:56px;border-radius:8px;background:#f1f5f9;display:flex;align-items:center;justify-content:center;"><span style="font-size:10px;color:#94a3b8;">No img</span></div>`;

            return `
              <tr>
                <td style="padding:10px 0;border-bottom:1px solid #f1f5f9;vertical-align:top;width:68px;">${imgTag}</td>
                <td style="padding:10px 10px;border-bottom:1px solid #f1f5f9;vertical-align:top;">
                  <p style="margin:0 0 4px;font-size:14px;font-weight:600;color:#334155;">${escapeHtml(i.name)}</p>
                  <p style="margin:0;font-size:12px;color:#94a3b8;">Qty: ${i.quantity}</p>
                </td>
                <td style="padding:10px 0;border-bottom:1px solid #f1f5f9;vertical-align:top;text-align:right;white-space:nowrap;">
                  <p style="margin:0;font-size:14px;font-weight:600;color:#334155;">${formatNairaFromKobo(i.price || 0)}</p>
                </td>
              </tr>`;
          }).join('');

          const vendorBodyHtml = `
            <p style="margin:0 0 16px;color:#334155;font-size:16px;">Hi <strong>${escapeHtml(vendor.name)}</strong>,</p>
            <p style="margin:0 0 20px;color:#64748b;font-size:14px;line-height:1.6;">
              You have a new order from <strong>${escapeHtml(buyerName)}</strong> on AbuadSupply. Please prepare the item(s) below for dispatch/pickup fulfillment.
            </p>

            <div style="background:#f8fafc;border:1px solid #f1f5f9;border-radius:12px;padding:20px;margin-bottom:24px;">
              <p style="margin:0 0 4px;font-size:11px;font-weight:700;text-transform:uppercase;color:#94a3b8;letter-spacing:0.5px;">Order Reference</p>
              <p style="margin:0 0 16px;font-size:14px;font-weight:600;color:#334155;">#${escapeHtml(savedOrder.orderNumber || savedOrder._id.toString().substring(0, 12))}</p>

              <p style="margin:0 0 4px;font-size:11px;font-weight:700;text-transform:uppercase;color:#94a3b8;letter-spacing:0.5px;">Customer</p>
              <p style="margin:0 0 16px;font-size:14px;color:#334155;">${escapeHtml(buyerName)}</p>

              <p style="margin:0 0 8px;font-size:11px;font-weight:700;text-transform:uppercase;color:#94a3b8;letter-spacing:0.5px;">Your Items</p>
              <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
                ${subItemsHtml}
              </table>

              <table width="100%" cellpadding="0" cellspacing="0" style="margin-top:16px;">
                <tr>
                  <td style="font-size:13px;font-weight:700;text-transform:uppercase;color:#94a3b8;">Your Subtotal</td>
                  <td style="text-align:right;font-size:18px;font-weight:700;color:#00B074;">${formatNairaFromKobo(sub.subtotal || 0)}</td>
                </tr>
              </table>
            </div>

            <div style="text-align:center;">
              <a href="${vendorOrderLink}" style="display:inline-block;background:#00B074;color:#ffffff;font-weight:600;padding:12px 28px;border-radius:8px;text-decoration:none;font-size:14px;box-shadow:0 1px 2px rgba(0,0,0,0.05);">View Order Details →</a>
            </div>
          `;

          await sendEmail({
            to: vendor.email,
            subject: `New Order from ${buyerName} — Action Required 🛒`,
            html: buildEmailTemplate({
              title: 'New Order Received',
              body: vendorBodyHtml,
              preheader: `You have a new order from ${buyerName}. Log in to accept it.`,
            }),
          });
          console.log(`[sendOrderConfirmationEmails] Vendor email sent to ${vendor.email}`);
        } catch (err) {
          console.error(`[sendOrderConfirmationEmails] Vendor email FAILED for subOrder ${sub.vendorId}:`, err);
        }
      }
    }

    console.log('[sendOrderConfirmationEmails] Completed helper execution.');
  } catch (error) {
    console.error('[sendOrderConfirmationEmails] Fatal Error:', error);
  }
}

async function sendOrderStatusEmail(order, statusFormatted, subOrder = null, allSameStatus = true) {
  try {
    const buyer = await User.findById(order.userId || order.user).select('name email').lean();
    if (!buyer || !buyer.email) return;

    const frontendUrl = process.env.FRONTEND_URL || 'https://abuad-supply-kappa.vercel.app';
    const orderCustomerLink = `${frontendUrl}/user/orders/${order._id}`;

    // Scope check: if it's a multi-vendor order and only ONE vendor changed status,
    // we must tell the customer exactly whose items moved, not imply the whole order moved.
    const isMultiVendorScoped = subOrder && !allSameStatus;
    const vendorName = subOrder?.vendorName || 'a vendor';
    const orderNumStr = order.orderNumber || order._id.toString().substring(0, 8);

    const contextText = isMultiVendorScoped 
      ? `The status of your items from <strong style="color:#334155;">${escapeHtml(vendorName)}</strong> (Order <strong style="color:#334155;">#${escapeHtml(orderNumStr)}</strong>) has been updated.`
      : `The status of your order <strong style="color:#334155;">#${escapeHtml(orderNumStr)}</strong> has been updated.`;
    
    const preheaderText = isMultiVendorScoped
      ? `Your items from ${vendorName} are now ${statusFormatted}.`
      : `Your order #${orderNumStr} is now ${statusFormatted}.`;

    const subjectText = isMultiVendorScoped
      ? `Order Update (${vendorName}) — Status: ${statusFormatted} 📦`
      : `Order Update — Status: ${statusFormatted} 📦`;

    // Updated to light modern theme with #00B074 brand color
    const buyerOrderBodyHtml = `
      <p style="margin:0 0 16px;color:#334155;font-size:16px;">Hi <strong>${escapeHtml(buyer.name || 'Customer')}</strong>,</p>
      <p style="margin:0 0 24px;color:#64748b;font-size:14px;line-height:1.6;">${contextText}</p>
      
      <div style="background:#f8fafc;border:1px solid #f1f5f9;border-radius:12px;padding:20px;margin-bottom:28px;text-align:center;">
        <p style="margin:0 0 8px;font-weight:600;color:#64748b;font-size:13px;text-transform:uppercase;letter-spacing:0.5px;">New Status</p>
        <p style="margin:0;color:#00B074;font-size:20px;font-weight:700;">${statusFormatted}</p>
      </div>

      <p style="margin:0 0 24px;color:#64748b;font-size:14px;">You can track your order's progress by clicking the button below.</p>
      <div style="text-align:center;">
        <a href="${orderCustomerLink}" style="display:inline-block;background:#00B074;color:#ffffff;font-weight:600;padding:12px 28px;border-radius:8px;text-decoration:none;font-size:14px;margin-bottom:24px;box-shadow:0 1px 2px rgba(0,0,0,0.05);">Track My Order →</a>
      </div>
    `;

    await sendEmail({
      to: buyer.email,
      subject: subjectText,
      html: buildEmailTemplate({ 
        title: 'Order Status Updated', 
        body: buyerOrderBodyHtml, 
        preheader: preheaderText 
      }),
    });
  } catch (error) {
    console.error('[sendOrderStatusEmail] Fatal Error:', error);
  }
}

module.exports = {
  sendOrderConfirmationEmails,
  sendOrderStatusEmail
};