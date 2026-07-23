const expressAsyncHandler = require("express-async-handler");
const Order = require("../models/orderModel");
const Product = require("../models/productModel");
const Sale = require("../models/saleModel");
const { Wallet } = require("../models/walletModel");
const Notification = require("../models/notificationModel");
const VendorNotification = require("../models/vendorNotificationModel");
const badgeService = require("../services/badgeService");
const { createUserNotification } = require("./userNotificationController");
const { earnPoints } = require("./loyaltyController");
const sendEmail = require("../utils/sendEmail");
const { buildEmailTemplate } = require("../utils/emailTemplate");
const User = require("../models/userModel");
const VendorSubscription = require("../models/vendorSubscriptionModel");
const SubscriptionPlan = require("../models/subscriptionPlanModel");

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
    const sales = await Sale.find({ _id: { $in: productIds } });
    
    const productMap = new Map();
    products.forEach((p) => productMap.set(p._id.toString(), p));
    sales.forEach((p) => productMap.set(p._id.toString(), p));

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
      item.price = product.price || product.discountPrice;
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

    const isCOD = (paymentMethod || paymentInfo?.method || '').toLowerCase() === 'cash on delivery' || (paymentMethod || paymentInfo?.method || '').toLowerCase() === 'cod';
    const mainOrderStatus = isCOD ? 'pending' : 'payment_pending';
    const subOrderStatus = isCOD ? 'pending_acceptance' : 'payment_pending';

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
        status: subOrderStatus,
        statusHistory: [{ status: subOrderStatus, timestamp: new Date(), note: 'Order created' }],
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
      taxAmount: 200,
      totalPrice: grandTotalPrice + (shippingCost || 0) + 200,
      status: mainOrderStatus,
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
    if (isCOD) {
      const { sendOrderConfirmationEmails } = require('../utils/orderEmailHelper');
      sendOrderConfirmationEmails(savedOrder._id).catch(err => console.error('[createOrder] Email notification error (non-fatal):', err.message));
    }

    // Decrement stock for all items
    for (const item of items) {
      let updatedProduct = await Product.findByIdAndUpdate(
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

      if (!updatedProduct) {
        updatedProduct = await Sale.findByIdAndUpdate(
          item.productId,
          { $inc: { stock: -item.quantity } },
          { new: true }
        );
      }

      // Phase 4.2 - Automatic Badge Trigger
      if (updatedProduct && updatedProduct.totalSales !== undefined) {
        await badgeService.refreshProductBadges(updatedProduct);
      }
    }

    // Send notifications to all vendors
    if (isCOD) {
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
    }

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

    const parentOrders = await Order.find({ 'subOrders.vendorId': vendorId, status: { $ne: 'payment_pending' } }).sort({ createdAt: -1 }).lean();
    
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
    
    // Propagate root status update to all suborders to ensure sync
    if (order.subOrders && order.subOrders.length > 0) {
      order.subOrders.forEach(sub => {
        sub.status = status;
        sub.statusHistory.push({
          status: sub.status,
          changedBy: vendorId,
          changedByModel: 'Vendor',
          timestamp: new Date(),
          note: `Vendor updated parent order status to ${status}`
        });
      });
    }
    
    if (status === 'cancelled' && order.paymentStatus === 'paid') {
      order.awaitingManualRefund = true;
    }
    
    await order.save();

    // Escrow trigger on delivery
    if (status === "delivered" && previousStatus !== "delivered") {
      order.escrow = { isEnabled: true, status: "held", releasedToVendor: false };
      order.deliveredAt = new Date();
      await order.save();

      // Award loyalty points to buyer (1 point per 100 Naira spent)
      const pointsEarned = Math.floor(order.totalPrice / 100);
      if (pointsEarned > 0) {
        await earnPoints(
          order.user,
          pointsEarned,
          `Reward for completed order #${order.orderNumber || order._id}`,
          order._id,
          'order_reward'
        );
      }
      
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

    // Send notification to the user
    await createUserNotification(
      order.userId,
      "order_update",
      `Your order #${order.orderNumber || order._id.toString().substring(0, 8)} status is now: ${statusFormatted}`,
      order._id,
      "order"
    );

    // --- NEW: Send Status Update Email ---
    const { sendOrderStatusEmail } = require('../utils/orderEmailHelper');
    sendOrderStatusEmail(order, statusFormatted).catch(err => console.error('[updateVendorOrderStatus] Email error:', err.message));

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





// ─── getSubOrdersForVendor ────────────────────────────────────────────────────
const getSubOrdersForVendor = expressAsyncHandler(async (req, res) => {
  const vendorId = req.vendor._id;
  const { status, page = 1, limit = 20 } = req.query;
  const skip = (Number(page) - 1) * Number(limit);

  const filter = { 'subOrders.vendorId': vendorId, status: { $ne: 'payment_pending' } };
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


// ─── cancelPendingOrder ───────────────────────────────────────────────────────
const cancelPendingOrder = expressAsyncHandler(async (req, res) => {
  try {
    const { orderId } = req.params;
    const userId = req.user._id.toString();

    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ message: "Order not found." });

    if (order.user.toString() !== userId) {
      return res.status(403).json({ message: "Unauthorised: this is not your order." });
    }

    if (order.status !== 'pending' && order.status !== 'payment_pending' && order.parentStatus !== 'awaiting_payment') {
      return res.status(400).json({ message: "Order cannot be cancelled at this stage." });
    }

    // Restore stock
    const Product = require("../models/productModel");
    const Sale = require("../models/saleModel");
    for (const item of order.items) {
      let updatedProduct = await Product.findByIdAndUpdate(
        item.productId,
        {
          $inc: {
            stock:        item.quantity,
            totalSales:   -item.quantity,
            totalRevenue: -(item.price * item.quantity),
          },
        },
        { new: true }
      );

      if (!updatedProduct) {
        updatedProduct = await Sale.findByIdAndUpdate(
          item.productId,
          { $inc: { stock: item.quantity } },
          { new: true }
        );
      }
    }

    order.status = 'cancelled';
    order.parentStatus = 'cancelled';
    if (order.subOrders && order.subOrders.length > 0) {
      order.subOrders.forEach(sub => {
        sub.status = 'cancelled';
        sub.statusHistory.push({
          status: 'cancelled',
          changedBy: userId,
          changedByModel: 'User',
          timestamp: new Date(),
          note: 'Customer cancelled the order before payment.'
        });
      });
    }

    order.statusHistory = order.statusHistory || [];
    order.statusHistory.push({
      status: 'cancelled',
      timestamp: new Date(),
      note: 'Customer cancelled the order before payment.'
    });

    await order.save();
    res.json({ message: "Order cancelled successfully." });
  } catch (error) {
    res.status(500).json({ message: "Server error." });
  }
});

module.exports = {
  cancelPendingOrder,
  createOrder,
  getVendorOrders,
  getSingleOrder,
  getMyOrderById,
  updateOrderStatus,
  getSubOrdersForVendor,
  deleteOrder,
  getUserOrders,
};
