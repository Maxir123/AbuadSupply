const path = require('path');
const User = require('../models/userModel');
const Order = require('../models/orderModel');
const sendEmail = require('./sendEmail');
const { compileEmail } = require('./renderEmail');
const { buildEmailTemplate } = require('./emailTemplate');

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
      customerName: buyerName,
      customerEmail: buyerEmail,
      items: processedItems,
      shippingAddress: savedOrder.shippingAddress || {},
      summary: {
        subtotal: savedOrder.subtotal || 0,
        deliveryFee: savedOrder.shippingCost || 0,
        discount: savedOrder.discountAmount || (savedOrder.couponDiscount || 0),
        total: savedOrder.totalPrice || 0,
        paymentMethod: savedOrder.paymentInfo?.method || 'cod',
        estimatedDate: savedOrder.estimatedDeliveryAt || savedOrder.estimatedDelivery || null
      },
      subOrdersCount: savedOrder.subOrders ? savedOrder.subOrders.length : 1,
      orderAdminLink,
      isPaid: savedOrder.isPaid
    };

    // --- Admin email ---
    if (process.env.ADMIN_EMAIL) {
      console.log('[sendOrderConfirmationEmails] Compiling and sending Admin email...');
      try {
        const adminTemplatePath = path.resolve(__dirname, '../emails/templates/AdminOrderNotificationEmail.jsx');
        const adminHtml = await compileEmail(adminTemplatePath, { order: mappedOrder });
        
        // Fixed: Use allItems.length instead of savedOrder.items.length
        await sendEmail({
          to: process.env.ADMIN_EMAIL,
          subject: `New Order Placed (₦${Number(savedOrder.totalPrice).toLocaleString()}) — ${allItems.length} item(s)`,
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
        const buyerHtml = await compileEmail(buyerTemplatePath, { order: mappedOrder });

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
    console.log('[sendOrderConfirmationEmails] Completed helper execution.');
  } catch (error) {
    console.error('[sendOrderConfirmationEmails] Fatal Error:', error);
  }
}

async function sendOrderStatusEmail(order, statusFormatted) {
  try {
    const buyer = await User.findById(order.userId || order.user).select('name email').lean();
    if (!buyer || !buyer.email) return;

    const frontendUrl = process.env.FRONTEND_URL || 'https://abuad-supply-kappa.vercel.app';
    const orderCustomerLink = `${frontendUrl}/user/orders/${order._id}`;

    // Updated to light modern theme with #00B074 brand color
    const buyerOrderBodyHtml = `
      <p style="margin:0 0 16px;color:#334155;font-size:16px;">Hi <strong>${buyer.name || 'Customer'}</strong>,</p>
      <p style="margin:0 0 24px;color:#64748b;font-size:14px;line-height:1.6;">The status of your order <strong style="color:#334155;">#${order.orderNumber || order._id.toString().substring(0, 8)}</strong> has been updated.</p>
      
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
      subject: `Order Update — Status: ${statusFormatted} 📦`,
      html: buildEmailTemplate({ 
        title: 'Order Status Updated', 
        body: buyerOrderBodyHtml, 
        preheader: `Your order #${order.orderNumber || order._id.toString().substring(0, 8)} is now ${statusFormatted}.` 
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