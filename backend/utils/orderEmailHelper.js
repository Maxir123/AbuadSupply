const User = require('../models/userModel');
const Product = require('../models/productModel');
const Order = require('../models/orderModel');
const sendEmail = require('./sendEmail');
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

    const productIds = savedOrder.items.map(item => item.productId);
    
    // Find the first product to get a category for recommendations
    let firstCategoryId = null;
    if (productIds.length > 0) {
      const firstProduct = await Product.findById(productIds[0]).select('mainCategory').lean();
      if (firstProduct) firstCategoryId = firstProduct.mainCategory;
    }

    const recommendations = await Product.find(
      firstCategoryId ? { mainCategory: firstCategoryId, _id: { $nin: productIds } } : {}
    )
      .sort({ totalSales: -1 })
      .limit(3)
      .select('name price images')
      .lean();

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    const adminFrontendUrl = process.env.ADMIN_FRONTEND_URL || 'http://localhost:3001';
    const orderAdminLink    = `${adminFrontendUrl}/orders/${savedOrder._id}`;
    const orderCustomerLink = `${frontendUrl}/user/orders/${savedOrder._id}`;

    const itemRowsHtml = savedOrder.items.map(item => `
      <tr>
        <td style="padding:10px 0;color:#111827;font-size:14px;border-bottom:1px solid #f3f4f6;">${item.name}</td>
        <td style="padding:10px 0;color:#6b7280;font-size:14px;text-align:center;border-bottom:1px solid #f3f4f6;">${item.quantity}</td>
        <td style="padding:10px 0;color:#111827;font-size:14px;text-align:right;border-bottom:1px solid #f3f4f6;">₦${Number(item.price).toLocaleString()}</td>
      </tr>`).join('');

    const recoRowsHtml = recommendations.length > 0
      ? recommendations.map(p => {
          const img = p.images?.find(i => i.isPrimary)?.url || p.images?.[0]?.url || '';
          return `<td style="padding:0 8px;text-align:center;vertical-align:top;width:${Math.floor(100/recommendations.length)}%;">
            ${img ? `<img src="${img}" alt="${p.name}" width="80" height="80" style="border-radius:8px;object-fit:cover;display:block;margin:0 auto 8px;" />` : ''}
            <p style="margin:0 0 4px;font-size:13px;font-weight:600;color:#111827;">${p.name}</p>
            <p style="margin:0 0 8px;font-size:13px;color:#10b981;">₦${Number(p.price).toLocaleString()}</p>
            <a href="${frontendUrl}/product/${p._id}" style="font-size:12px;color:#10b981;text-decoration:none;font-weight:600;">View →</a>
          </td>`;
        }).join('')
      : '';

    const subOrdersCount = savedOrder.subOrders ? savedOrder.subOrders.length : 1;

    // --- Admin email ---
    const adminOrderBodyHtml = `
      <p style="margin:0 0 16px;color:#374151;">A new order has been placed on the platform.</p>
      <table style="width:100%;border-collapse:collapse;margin-bottom:20px;">
        <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;width:140px;">Order ID</td><td style="padding:8px 0;color:#111827;font-family:monospace;font-size:13px;">${savedOrder._id}</td></tr>
        <tr style="background:#f9fafb;"><td style="padding:8px 6px;color:#6b7280;font-size:14px;">Buyer</td><td style="padding:8px 6px;color:#111827;">${buyerName} (${buyerEmail || '—'})</td></tr>
        <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Items</td><td style="padding:8px 0;color:#111827;">${savedOrder.items.length} item(s) across ${subOrdersCount} vendor(s)</td></tr>
        <tr style="background:#f9fafb;"><td style="padding:8px 6px;color:#6b7280;font-size:14px;">Subtotal</td><td style="padding:8px 6px;color:#111827;">₦${Number(savedOrder.subtotal).toLocaleString()}</td></tr>
        <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Shipping</td><td style="padding:8px 0;color:#111827;">₦${Number(savedOrder.shippingCost || 0).toLocaleString()}</td></tr>
        <tr style="background:#f9fafb;"><td style="padding:8px 6px;color:#6b7280;font-size:14px;font-weight:700;">Total</td><td style="padding:8px 6px;color:#10b981;font-size:16px;font-weight:700;">₦${Number(savedOrder.totalPrice).toLocaleString()}</td></tr>
        <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Payment</td><td style="padding:8px 0;color:#111827;">${savedOrder.isPaid ? '✅ Paid' : '⏳ Awaiting payment'}</td></tr>
      </table>
      <a href="${orderAdminLink}" style="display:inline-block;background:#10b981;color:#ffffff;font-weight:600;padding:12px 24px;border-radius:8px;text-decoration:none;font-size:14px;">View Order in Admin →</a>
    `;
    
    console.log('[sendOrderConfirmationEmails] Admin email env var:', process.env.ADMIN_EMAIL);
    if (process.env.ADMIN_EMAIL) {
      console.log('[sendOrderConfirmationEmails] Triggering sendEmail for admin...');
      await sendEmail({
        to: process.env.ADMIN_EMAIL,
        subject: `New Order Placed (₦${Number(savedOrder.totalPrice).toLocaleString()}) — ${savedOrder.items.length} item(s)`,
        html: buildEmailTemplate({ title: 'New Order Received', body: adminOrderBodyHtml, preheader: `${buyerName} just placed an order for ₦${Number(savedOrder.totalPrice).toLocaleString()}.` }),
      }).then(res => console.log('[sendOrderConfirmationEmails] Admin email sent successfully!'))
        .catch(err => console.error('[sendOrderConfirmationEmails] Admin email REJECTED:', err));
    }

    // --- Buyer confirmation email ---
    if (buyerEmail) {
      console.log('[sendOrderConfirmationEmails] Triggering sendEmail for buyer...');
      const buyerOrderBodyHtml = `
        <p style="margin:0 0 8px;color:#374151;font-size:16px;">Hi <strong>${buyerName}</strong>, your order has been received! 🎉</p>
        <p style="margin:0 0 24px;color:#6b7280;font-size:14px;">Thank you for shopping with AbuadSupply. We’ll get it to your room as soon as possible!</p>

        <div style="background:#f9fafb;border-radius:12px;padding:16px 20px;margin-bottom:24px;">
          <p style="margin:0 0 12px;font-weight:700;color:#111827;">Order Summary</p>
          <p style="margin:0 0 12px;color:#6b7280;font-size:13px;">Order ID: <span style="font-family:monospace;color:#111827;">${savedOrder._id}</span></p>
          <table style="width:100%;border-collapse:collapse;">
            <thead>
              <tr>
                <th style="padding:8px 0;text-align:left;font-size:13px;color:#6b7280;font-weight:600;border-bottom:2px solid #e5e7eb;">Item</th>
                <th style="padding:8px 0;text-align:center;font-size:13px;color:#6b7280;font-weight:600;border-bottom:2px solid #e5e7eb;">Qty</th>
                <th style="padding:8px 0;text-align:right;font-size:13px;color:#6b7280;font-weight:600;border-bottom:2px solid #e5e7eb;">Price</th>
              </tr>
            </thead>
            <tbody>${itemRowsHtml}</tbody>
            <tfoot>
              <tr><td colspan="2" style="padding:10px 0;font-size:13px;color:#6b7280;">Shipping</td><td style="padding:10px 0;font-size:13px;color:#111827;text-align:right;">₦${Number(savedOrder.shippingCost||0).toLocaleString()}</td></tr>
              <tr><td colspan="2" style="padding:10px 0;font-size:15px;font-weight:700;color:#111827;">Total</td><td style="padding:10px 0;font-size:15px;font-weight:700;color:#10b981;text-align:right;">₦${Number(savedOrder.totalPrice).toLocaleString()}</td></tr>
            </tfoot>
          </table>
        </div>

        <a href="${orderCustomerLink}" style="display:inline-block;background:#10b981;color:#ffffff;font-weight:600;padding:12px 24px;border-radius:8px;text-decoration:none;font-size:14px;margin-bottom:32px;">Track My Order →</a>

        ${recoRowsHtml ? `
        <div style="border-top:1px solid #e5e7eb;padding-top:24px;margin-top:8px;">
          <p style="margin:0 0 16px;font-size:14px;color:#6b7280;">You might also like</p>
          <table style="width:100%;border-collapse:collapse;"><tr>${recoRowsHtml}</tr></table>
        </div>` : ''}
      `;
      await sendEmail({
        to: buyerEmail,
        subject: `Order Confirmed — Thank you, ${buyerName}! ✅`,
        html: buildEmailTemplate({ title: 'Order Confirmed!', body: buyerOrderBodyHtml, preheader: `Your order has been placed. We’ll deliver it to your room.` }),
      }).then(res => console.log('[sendOrderConfirmationEmails] Buyer email sent successfully!'))
        .catch(err => console.error('[sendOrderConfirmationEmails] Buyer email REJECTED:', err));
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
