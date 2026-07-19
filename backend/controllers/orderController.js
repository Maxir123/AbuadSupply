const expressAsyncHandler = require("express-async-handler");
const Order = require("../models/orderModel");
const Product = require("../models/productModel");
const { Wallet } = require("../models/walletModel");
const Notification = require("../models/notificationModel");
const VendorNotification = require("../models/vendorNotificationModel");
const badgeService = require("../services/badgeService");
const { createUserNotification } = require("./userNotificationController");
const sendEmail = require("../utils/sendEmail");
const { buildEmailTemplate } = require("../utils/emailTemplate");
const User = require("../models/userModel");

// ─── Status transition whitelist ─────────────────────────────────────────────
// Vendors can only move orders forward along this chain.
// No jumping to "refunded" or "cancelled" directly.
const ALLOWED_TRANSITIONS = {
  pending:    ["processing", "cancelled"],
  processing: ["shipped"],
  shipped:    ["delivered"],
  delivered:  [], // only the refund flow can touch a delivered order
};


// ─── createOrder ─────────────────────────────────────────────────────────────
const createOrder = expressAsyncHandler(async (req, res) => {
  // FIX 1: Derive user from session — never trust req.body.user
  const userId = req.user._id;

  const { items, shippingAddress, paymentInfo, paymentMethod, isPaid, paidAt, shippingCost } = req.body;

  try {
    // FIX 2: Validate items array before touching anything
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: "Order must contain at least one item." });
    }

    for (const item of items) {
      if (!item.productId || !item.vendorId) {
        return res.status(400).json({ message: "Each item must have a productId and vendorId." });
      }
      if (!item.quantity || item.quantity <= 0) {
        return res.status(400).json({ message: "Item quantity must be greater than zero." });
      }
    }

    // FIX 3: Fetch real prices from the database — never trust client-sent prices
    const productIds = items.map((i) => i.productId);
    const products = await Product.find({ _id: { $in: productIds } });
    const productMap = new Map(products.map((p) => [p._id.toString(), p]));

    for (const item of items) {
      const product = productMap.get(item.productId.toString());
      if (!product) {
        return res.status(404).json({ message: `Product not found: ${item.productId}` });
      }

      // FIX 4: Check stock availability before committing anything
      if (product.stock < item.quantity) {
        return res.status(400).json({
          message: `Insufficient stock for "${product.name}". Available: ${product.stock}, requested: ${item.quantity}.`,
        });
      }

      // Overwrite client price with the real server-side price
      item.price = product.price;
      item.name  = product.name;
      const primaryImage = product.images?.find(img => img.isPrimary)?.url;
      item.image = primaryImage || product.images?.[0]?.url || "";
    }

    const vendorOrdersMap = new Map();
    for (const item of items) {
      const vendorId = item.vendorId;
      if (!vendorOrdersMap.has(vendorId)) vendorOrdersMap.set(vendorId, []);
      vendorOrdersMap.get(vendorId).push(item);
    }

    const subOrders = [];
    let grandTotalPrice = 0;

    for (const [vendorId, vendorItems] of vendorOrdersMap) {
      const vendorTotalPrice = vendorItems.reduce(
        (acc, item) => acc + item.price * item.quantity,
        0
      );
      grandTotalPrice += vendorTotalPrice;

      subOrders.push({
        vendorId,
        vendorName: 'Vendor', // Will be populated when we need it
        items: vendorItems.map((item) => ({
          productId: item.productId,
          name:      item.name,
          quantity:  item.quantity,
          price:     item.price,
          total:     item.price * item.quantity,
          image:     item.image,
          sku:       item.sku || undefined,
        })),
        subtotal: vendorTotalPrice,
        status: 'pending_acceptance',
        statusHistory: [{ status: 'pending_acceptance', timestamp: new Date(), note: 'Order created' }],
      });
    }

    const newOrder = new Order({
      items: items.map((item) => ({
        productId: item.productId,
        name:      item.name,
        quantity:  item.quantity,
        price:     item.price,
        vendorId:  item.vendorId,
        image:     item.image,
      })),
      user: userId, // FIX 1: always from session
      vendorId: items[0].vendorId, // Fallback for legacy fields if any single-vendor views remain
      shippingAddress,
      shippingCost: shippingCost || 0,
      subtotal: grandTotalPrice,
      totalPrice: grandTotalPrice + (shippingCost || 0),
      status: "pending",
      parentStatus: isPaid ? "paid" : "awaiting_payment",
      paymentInfo,
      isPaid:  isPaid  || false,
      paidAt:  paidAt  || null,
      // Campus delivery fields
      deliveryType:  req.body.deliveryType  || shippingAddress?.deliveryType || 'campus',
      hostelName:    req.body.hostelName    || shippingAddress?.hostelName   || undefined,
      roomNumber:    req.body.roomNumber    || shippingAddress?.roomNumber   || undefined,
      deliveryNotes: req.body.deliveryNotes || shippingAddress?.instructions || undefined,
      // Sub-orders grouped by vendor
      subOrders: subOrders,
    });

    const savedOrder = await newOrder.save();

    // ── Emails: admin notification + buyer confirmation (fire-and-forget) ──
    // These run in the background via .then().catch() — never block the response
    (async () => {
      try {
        // --- 1. Fetch buyer email (req.user may not always carry it) ---
        const buyer = await User.findById(userId).select('name email').lean();
        const buyerEmail = buyer?.email || req.user?.email;
        const buyerName  = buyer?.name  || 'Customer';

        // --- 2. Fetch 3 best-sellers for "You might also like" (same category if possible) ---
        const firstCategoryId = productMap.values().next().value?.mainCategory;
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

        // --- 3. Build item rows for the email tables ---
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

        // --- 4. Admin email ---
        const adminOrderBodyHtml = `
          <p style="margin:0 0 16px;color:#374151;">A new order has been placed on the platform.</p>
          <table style="width:100%;border-collapse:collapse;margin-bottom:20px;">
            <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;width:140px;">Order ID</td><td style="padding:8px 0;color:#111827;font-family:monospace;font-size:13px;">${savedOrder._id}</td></tr>
            <tr style="background:#f9fafb;"><td style="padding:8px 6px;color:#6b7280;font-size:14px;">Buyer</td><td style="padding:8px 6px;color:#111827;">${buyerName} (${buyerEmail || '—'})</td></tr>
            <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Items</td><td style="padding:8px 0;color:#111827;">${savedOrder.items.length} item(s) across ${subOrders.length} vendor(s)</td></tr>
            <tr style="background:#f9fafb;"><td style="padding:8px 6px;color:#6b7280;font-size:14px;">Subtotal</td><td style="padding:8px 6px;color:#111827;">₦${Number(savedOrder.subtotal).toLocaleString()}</td></tr>
            <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Shipping</td><td style="padding:8px 0;color:#111827;">₦${Number(savedOrder.shippingCost || 0).toLocaleString()}</td></tr>
            <tr style="background:#f9fafb;"><td style="padding:8px 6px;color:#6b7280;font-size:14px;font-weight:700;">Total</td><td style="padding:8px 6px;color:#10b981;font-size:16px;font-weight:700;">₦${Number(savedOrder.totalPrice).toLocaleString()}</td></tr>
            <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Payment</td><td style="padding:8px 0;color:#111827;">${savedOrder.isPaid ? '✅ Paid' : '⏳ Awaiting payment'}</td></tr>
          </table>
          <a href="${orderAdminLink}" style="display:inline-block;background:#10b981;color:#ffffff;font-weight:600;padding:12px 24px;border-radius:8px;text-decoration:none;font-size:14px;">View Order in Admin →</a>
        `;
        sendEmail({
          to: process.env.ADMIN_EMAIL,
          subject: `New Order Placed (₦${Number(savedOrder.totalPrice).toLocaleString()}) — ${savedOrder.items.length} item(s)`,
          html: buildEmailTemplate({ title: 'New Order Received', body: adminOrderBodyHtml, preheader: `${buyerName} just placed an order for ₦${Number(savedOrder.totalPrice).toLocaleString()}.` }),
        });

        // --- 5. Buyer confirmation email ---
        if (buyerEmail) {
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
          sendEmail({
            to: buyerEmail,
            subject: `Order Confirmed — Thank you, ${buyerName}! ✅`,
            html: buildEmailTemplate({ title: 'Order Confirmed!', body: buyerOrderBodyHtml, preheader: `Your order has been placed. We’ll deliver it to your room.` }),
          });
        }
      } catch (emailErr) {
        // Email errors MUST NOT propagate — order is already saved and response sent
        console.error('[createOrder] Email notification error (non-fatal):', emailErr.message);
      }
    })();
    // ────────────────────────────────────────────────────────────────────────────

    // Decrement stock for all items
    for (const item of items) {
      const updatedProduct = await Product.findByIdAndUpdate(
        item.productId,
        {
          $inc: {
            stock:        -item.quantity,
            totalSales:    item.quantity,
            totalRevenue:  item.price * item.quantity,
          },
        },
        { new: true }
      );

      // Phase 4.2 - Automatic Badge Trigger
      if (updatedProduct) {
        await badgeService.refreshProductBadges(updatedProduct);
      }
    }

    // Send notifications to all vendors
    for (const [vendorId, vendorItems] of vendorOrdersMap) {
      await VendorNotification.create({
        vendor:  vendorId,
        type:    "new_order",
        message: `📦 You received a new sub-order with ${vendorItems.length} item(s)!`,
      });
    }

    await Notification.create({
      type:    "new_order",
      message: `📦 New parent order placed with ${items.length} item(s) across ${subOrders.length} vendor(s)!`,
      relatedEntityId: savedOrder._id,
      relatedEntityType: 'order',
    });

    res.status(201).json({ success: true, orders: [savedOrder], message: "Order created successfully" });
  } catch (error) {
    console.error("Order creation error:", error);
    res.status(500).json({ message: error.message });
  }
});


// ─── getVendorOrders ──────────────────────────────────────────────────────────
const getVendorOrders = expressAsyncHandler(async (req, res) => {
  try {
    const { vendorId } = req.params;

    // FIX 5: Vendors can only read their own orders
    if (vendorId !== req.vendor._id.toString()) {
      return res.status(403).json({ message: "Unauthorised: you can only view your own orders." });
    }

    const parentOrders = await Order.find({ 'subOrders.vendorId': vendorId }).sort({ createdAt: -1 }).lean();
    
    const vendorOrders = [];
    for (const order of parentOrders) {
      const mySubOrder = order.subOrders.find(sub => sub.vendorId.toString() === vendorId);
      if (mySubOrder) {
        vendorOrders.push({
          ...order,
          subtotal: mySubOrder.subtotal || 0,
          totalPrice: order.totalPrice,
          status: mySubOrder.status,
          items: mySubOrder.items,
        });
      }
    }

    res.status(200).json({ success: true, orders: vendorOrders });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


// ─── getSingleOrder (admin only) ──────────────────────────────────────────────
const getSingleOrder = expressAsyncHandler(async (req, res) => {
  try {
    // FIX 6: Only admins should be able to fetch any order by ID
    if (req.user.role !== "admin") {
      return res.status(403).json({ message: "Unauthorised: admin access required." });
    }

    const { orderId } = req.params;
    const order = await Order.findById(orderId).populate("vendorId", "name email avatar");

    if (!order) return res.status(404).json({ message: "Order not found" });

    res.status(200).json({ success: true, order });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


// ─── getMyOrderById ───────────────────────────────────────────────────────────
// No changes needed — already correctly scoped to req.user._id
const getMyOrderById = expressAsyncHandler(async (req, res) => {
  const { orderId } = req.params;

  const order = await Order.findOne({ _id: orderId, user: req.user._id })
    .populate("vendorId", "name email avatar")
    .lean();

  if (!order) return res.status(404).json({ message: "Order not found" });

  let changed = false;
  for (const item of order.items) {
    if (!item.image || item.image === '') {
      const product = await Product.findById(item.productId).select("images");
      if (product && product.images && product.images.length > 0) {
        const primaryImage = product.images.find(img => img.isPrimary)?.url;
        item.image = primaryImage || product.images[0].url || "";
        changed = true;
      }
    }
  }

  if (changed) {
    await Order.updateOne({ _id: orderId }, { items: order.items });
  }

  res.status(200).json({ success: true, order });
});


// ─── updateOrderStatus ────────────────────────────────────────────────────────
const updateOrderStatus = expressAsyncHandler(async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status }  = req.body;

    // FIX 7: Derive vendorId from session — never trust the request body
    const vendorId = req.vendor._id.toString();

    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ message: "Order not found" });

    if (order.vendorId.toString() !== vendorId) {
      return res.status(403).json({ message: "Unauthorised: this is not your order." });
    }

    // FIX 8: Enforce allowed status transitions — vendors cannot jump to "refunded" etc.
    const allowedNext = ALLOWED_TRANSITIONS[order.status];
    if (!allowedNext) {
      return res.status(400).json({ message: `No transitions allowed from status "${order.status}".` });
    }
    if (!allowedNext.includes(status)) {
      return res.status(400).json({
        message: `Cannot move order from "${order.status}" to "${status}". Allowed: [${allowedNext.join(", ")}]`,
      });
    }

    const previousStatus = order.status;
    order.status = status;
    await order.save();

    // Credit vendor wallet on delivery
    if (status === "delivered" && previousStatus !== "delivered") {
      const commissionRate   = 0.10;
      const commissionAmount = Math.round(order.totalPrice * commissionRate);
      const vendorPayout     = order.totalPrice - commissionAmount;

      order.commission = {
        marketplaceFee:   commissionAmount,
        commissionRate,
        commissionAmount,
        vendorPayout,
        payoutStatus: "pending",
      };
      order.escrow = { isEnabled: true, status: "held", releasedToVendor: false };
      await order.save();

      let wallet = await Wallet.findOne({ vendor: vendorId });
      if (!wallet) wallet = await Wallet.create({ vendor: vendorId });

      wallet.balance                 += vendorPayout;
      wallet.totalEarned             += vendorPayout;
      wallet.totalCommissionDeducted += commissionAmount;
      wallet.transactions.push({
        type:        "sale",
        amount:      vendorPayout,
        fee:         commissionAmount,
        netAmount:   vendorPayout,
        reference:   order.orderNumber || order._id.toString(),
        description: `Payout for Order #${order.orderNumber || order._id} (${commissionRate * 100}% commission deducted)`,
        status:      "completed",
        balance:     wallet.balance,
      });
      wallet.lastTransactionAt = new Date();
      await wallet.save();
      
      const badgeService = require("../services/badgeService");
      if (order.items && order.items.length > 0) {
        for (const item of order.items) {
          await badgeService.refreshProductBadges(item.productId);
        }
      }
    }

    const statusFormatted = status
      .replace(/_/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());

    res.status(200).json({ message: `Order status updated to "${statusFormatted}"`, order });
  } catch (error) {
    console.error("Error updating order status:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});


// ─── deleteOrder ──────────────────────────────────────────────────────────────
const deleteOrder = expressAsyncHandler(async (req, res) => {
  try {
    const { orderId } = req.params;

    // FIX 9: Derive vendorId from session — never trust req.body.vendorId
    const vendorId = req.vendor._id.toString();

    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ message: "Order not found." });

    if (order.vendorId.toString() !== vendorId) {
      return res.status(403).json({ message: "Unauthorised: this is not your order." });
    }

    // FIX 10: Block deletion of paid or in-progress orders to preserve the audit trail
    const DELETABLE_STATUSES = ["pending", "cancelled"];
    if (!DELETABLE_STATUSES.includes(order.status)) {
      return res.status(400).json({
        message: `Cannot delete an order with status "${order.status}". Only pending or cancelled orders can be deleted.`,
      });
    }

    await order.deleteOne();
    res.json({ message: "Order deleted successfully." });
  } catch (error) {
    res.status(500).json({ message: "Server error." });
  }
});


// ─── getUserOrders ────────────────────────────────────────────────────────────
const getUserOrders = expressAsyncHandler(async (req, res) => {
  try {
    const targetUserId =
      req.user.role === "admin" && req.query.userId
        ? req.query.userId
        : req.user._id;

    const orders = await Order.find({
      user: targetUserId,
    })
      .sort({ createdAt: -1 })
      .lean();

    if (!orders.length) {
      return res.status(200).json({
        success: true,
        orders: [],
      });
    }

    const ordersWithReviews = await Promise.all(
      orders.map(async (order) => {
        const items = order.items || [];
        let orderChanged = false;

        const updatedItems = await Promise.all(
          items.map(async (item) => {
            let itemImage = item.image;
            let hasReviewed = false;
            try {
              const product = await Product.findById(
                item.productId
              ).select("reviews images");

              hasReviewed =
                product?.reviews?.some(
                  (review) =>
                    String(review.user) === String(targetUserId)
                ) || false;

              if (!itemImage || itemImage === '') {
                if (product && product.images && product.images.length > 0) {
                  const primaryImage = product.images.find(img => img.isPrimary)?.url;
                  itemImage = primaryImage || product.images[0].url || "";
                  orderChanged = true;
                }
              }

              return {
                ...item,
                image: itemImage,
                hasReviewed,
              };
            } catch (error) {
              return {
                ...item,
                image: itemImage,
                hasReviewed: false,
              };
            }
          })
        );

        if (orderChanged) {
          await Order.updateOne({ _id: order._id }, { items: updatedItems });
        }

        return {
          ...order,
          items: updatedItems,
        };
      })
    );

    res.status(200).json({
      success: true,
      orders: ordersWithReviews,
    });
  } catch (error) {
    console.error("Error fetching user orders:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});


// ─── refundOrder ──────────────────────────────────────────────────────────────
const refundOrder = expressAsyncHandler(async (req, res) => {
  try {
    const { orderId } = req.params;
    const { reason }  = req.body;
    
    if (!req.user || !req.user._id) {
      return res.status(401).json({ message: "Unauthorised: User not authenticated." });
    }
    const userId = req.user._id;

    const order = await Order.findById(orderId).populate("user", "_id email");
    if (!order) return res.status(404).json({ message: "Order not found" });

    // Ownership check
    const orderUserId = order.user ? (order.user._id || order.user).toString() : null;
    if (orderUserId !== userId.toString()) {
      return res.status(403).json({ message: "Unauthorised: this is not your order." });
    }

    const subOrder = order.subOrders.id(subOrderId);
    if (!subOrder) return res.status(404).json({ message: "Suborder not found." });

    // Terminal-status guard
    const NON_REFUNDABLE_STATUSES = ["refunded", "refund_pending", "refund_approved", "cancelled"];
    if (NON_REFUNDABLE_STATUSES.includes(subOrder.status)) {
      return res.status(400).json({
        message: `Suborder cannot be refunded — current status: "${subOrder.status}"`,
      });
    }

    // Must be delivered
    if (subOrder.status !== "delivered" && subOrder.status !== "returned") {
      return res.status(400).json({
        message:
          "Refunds can only be requested after the item has been delivered. " +
          "If you have not received your item, please contact support.",
      });
    }

    // 7-day refund window
    const REFUND_WINDOW_DAYS = 7;
    
    // Get delivery date from status history if possible
    const deliveredHistory = subOrder.statusHistory.find(h => h.status === 'delivered');
    const deliveryDate = deliveredHistory ? new Date(deliveredHistory.timestamp) : (order.deliveredAt ? new Date(order.deliveredAt) : new Date(order.updatedAt));

    const now = new Date();
    const daysSinceDelivery = Math.floor((now - deliveryDate) / (1000 * 60 * 60 * 24));

    if (daysSinceDelivery > REFUND_WINDOW_DAYS) {
      return res.status(400).json({
        message: `Refund window has closed. Refunds must be requested within ${REFUND_WINDOW_DAYS} days of delivery (delivered ${daysSinceDelivery} days ago).`,
      });
    }

    // Valid reason required
    const VALID_REASONS = ["damaged", "not_received", "wrong_item", "changed_mind", "defective", "not_as_described"];
    if (!reason || !VALID_REASONS.includes(reason)) {
      return res.status(400).json({ message: "A valid refund reason is required.", validReasons: VALID_REASONS });
    }

    // Abuse limiter — max 3 refund requests per rolling 7-day window
    // (Checked at order level but logic still applies)
    const REFUND_ABUSE_LIMIT = 3;
    const sevenDaysAgo       = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const recentRefundCount  = await Order.countDocuments({
      user:      userId,
      'subOrders.status': { $in: ["refunded", "refund_pending", "refund_approved"] },
      updatedAt: { $gte: sevenDaysAgo },
    });

    if (recentRefundCount >= REFUND_ABUSE_LIMIT) {
      return res.status(429).json({
        message: "Your account has reached the maximum refund requests allowed in a 7-day period. Please contact support.",
      });
    }

    subOrder.status = "refund_pending";
    subOrder.refundHistory.push({
      action: "refund_requested",
      amount: subOrder.subtotal,
      actingUser: userId,
      actingUserModel: "User",
      timestamp: now,
      reason: reason,
      note: "User requested refund."
    });

    await order.save();

    // Notify admin
    await Notification.create({
      type: "refund_request",
      message: `💸 Refund review needed for Order #${order._id} Suborder (${subOrder.vendorName}) — reason: ${reason}`,
      relatedEntityId: order._id,
      relatedEntityType: 'order',
      userId,
    });

    return res.status(200).json({
      success:      true,
      status:       "refund_pending",
      message: "Your refund request is under review. You will be notified within 1–2 business days.",
      refundReason: reason,
      requestedAt:  now,
      order:        order,
    });
  } catch (error) {
    console.error("Error processing refund:", error);
    return res.status(500).json({ message: "Internal server error", error: error.message });
  }
});

// ─── getVendorRefundedOrders ──────────────────────────────────────────────────
const getVendorRefundedOrders = expressAsyncHandler(async (req, res) => {
  try {
    const { vendorId } = req.params;

    // FIX 13: Vendors can only read their own refund records
    if (vendorId !== req.vendor._id.toString()) {
      return res.status(403).json({ message: "Unauthorised: you can only view your own refund records." });
    }

    // FIX 14: Include all four refund-related statuses so vendors see the full picture
    const parentOrders = await Order.find({
      'subOrders.vendorId': vendorId,
      'subOrders.status': { $in: ["refund_pending", "refunded", "refund_approved", "refund_rejected"] },
    }).sort({ createdAt: -1 }).lean();

    const refundedOrders = [];
    for (const order of parentOrders) {
      const mySubOrder = order.subOrders.find(sub => sub.vendorId.toString() === vendorId);
      if (mySubOrder && ["refund_pending", "refunded", "refund_approved", "refund_rejected"].includes(mySubOrder.status)) {
        refundedOrders.push({
          ...order,
          subtotal: mySubOrder.subtotal || 0,
          totalPrice: order.totalPrice,
          status: mySubOrder.status,
          items: mySubOrder.items,
        });
      }
    }

    res.status(200).json({ success: true, orders: refundedOrders });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch refunded orders", error: error.message });
  }
});


// ─── getSubOrdersForVendor ────────────────────────────────────────────────────
const getSubOrdersForVendor = expressAsyncHandler(async (req, res) => {
  const vendorId = req.vendor._id;
  const { status, page = 1, limit = 20 } = req.query;
  const skip = (Number(page) - 1) * Number(limit);

  const filter = { 'subOrders.vendorId': vendorId };
  const orders = await Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)).lean();

  // Flatten to just this vendor's sub-orders
  const subOrders = [];
  for (const order of orders) {
    for (const so of order.subOrders || []) {
      if (so.vendorId.toString() === vendorId.toString()) {
        if (status && so.status !== status) continue;
        subOrders.push({
          ...so,
          orderId: order._id,
          orderNumber: order.orderNumber,
          customerId: order.user,
          createdAt: order.createdAt,
        });
      }
    }
  }

  res.status(200).json({ success: true, subOrders, total: subOrders.length });
});

module.exports = {
  createOrder,
  getVendorOrders,
  getSingleOrder,
  getMyOrderById,
  updateOrderStatus,
  getSubOrdersForVendor,
  deleteOrder,
  getUserOrders,
  refundOrder,
  getVendorRefundedOrders,
};
