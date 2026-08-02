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

    const adminFrontendUrl = process.env.ADMIN_FRONTEND_URL || 'http://localhost:3001';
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
    const processedItems = allItems.map(item => {
      let imageUrl = item.image;
      if (imageUrl && !imageUrl.startsWith('http')) {
        imageUrl = `https://abuadsupply.com${imageUrl.startsWith('/') ? '' : '/'}${imageUrl}`;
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
        const adminTemplatePath = path.resolve(__dirname, '../emails/templates/AdminOrderNotificationEmail.js');
        const adminHtml = await compileEmail(adminTemplatePath, { order: mappedOrder });
        
        await sendEmail({
          to: process.env.ADMIN_EMAIL,
          subject: `New Order Placed (₦${Number(savedOrder.totalPrice).toLocaleString()}) — ${savedOrder.items.length} item(s)`,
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
        const buyerTemplatePath = path.resolve(__dirname, '../emails/templates/OrderConfirmationEmail.js');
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

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    const orderCustomerLink = `${frontendUrl}/user/orders/${order._id}`;

    // Temporarily using legacy buildEmailTemplate for status update
    // This will be migrated to React Email as well
    const buyerOrderBodyHtml = `
      <p style="margin:0 0 8px;color:#374151;font-size:16px;">Hi <strong>${buyer.name || 'Customer'}</strong>,</p>
      <p style="margin:0 0 24px;color:#6b7280;font-size:14px;">The status of your order <strong>#${order.orderNumber || order._id.toString().substring(0, 8)}</strong> has been updated.</p>
      
      <div style="background:#f9fafb;border-radius:12px;padding:16px 20px;margin-bottom:24px;text-align:center;">
        <p style="margin:0 0 8px;font-weight:700;color:#111827;font-size:16px;">New Status</p>
        <p style="margin:0;color:#10b981;font-size:18px;font-weight:700;">${statusFormatted}</p>
      </div>

      <p style="margin:0 0 24px;color:#6b7280;font-size:14px;">You can track your order's progress by clicking the button below.</p>
      <a href="${orderCustomerLink}" style="display:inline-block;background:#10b981;color:#ffffff;font-weight:600;padding:12px 24px;border-radius:8px;text-decoration:none;font-size:14px;margin-bottom:32px;">Track My Order →</a>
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
