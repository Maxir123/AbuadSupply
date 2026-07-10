const expressAsyncHandler = require("express-async-handler");
const Order = require("../models/orderModel");
const Product = require("../models/productModel");
const { Wallet } = require("../models/walletModel");
const Notification = require("../models/notificationModel");
const VendorNotification = require("../models/vendorNotificationModel");
const badgeService = require("../services/badgeService");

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

  const { items, shippingAddress, paymentInfo, paymentMethod, isPaid, paidAt } = req.body;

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

    // Group items by vendor
    const vendorOrdersMap = new Map();
    for (const item of items) {
      const vendorId = item.vendorId;
      if (!vendorOrdersMap.has(vendorId)) vendorOrdersMap.set(vendorId, []);
      vendorOrdersMap.get(vendorId).push(item);
    }

    const orders = [];

    for (const [vendorId, vendorItems] of vendorOrdersMap) {
      const vendorTotalPrice = vendorItems.reduce(
        (acc, item) => acc + item.price * item.quantity,
        0
      );

      const newOrder = new Order({
        items: vendorItems.map((item) => ({
          productId: item.productId,
          name:      item.name,
          quantity:  item.quantity,
          price:     item.price,
          vendorId:  item.vendorId,
          image:     item.image,
        })),
        user: userId, // FIX 1: always from session
        vendorId,
        shippingAddress,
        subtotal: vendorTotalPrice,
        totalPrice: vendorTotalPrice,
        status: "pending",
        paymentInfo,
        isPaid:  isPaid  || false,
        paidAt:  paidAt  || null,
      });

      const savedOrder = await newOrder.save();
      orders.push(savedOrder);

      // Decrement stock (safe — we already validated availability above)
      for (const item of vendorItems) {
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

      await VendorNotification.create({
        vendor:  vendorId,
        type:    "new_order",
        message: `📦 You received a new order with ${vendorItems.length} item(s)!`,
      });
    }

    await Notification.create({
      type:    "new_order",
      message: `📦 New order placed with ${items.length} item(s)!`,
    });

    res.status(201).json({ success: true, orders, message: "Orders created successfully" });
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
    if (vendorId !== req.user._id.toString()) {
      return res.status(403).json({ message: "Unauthorised: you can only view your own orders." });
    }

    const orders = await Order.find({ vendorId }).sort({ createdAt: -1 });
    res.status(200).json({ success: true, orders });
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
    const vendorId = req.user._id.toString();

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
    const vendorId = req.user._id.toString();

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
    const userId      = req.user._id;

    const order = await Order.findById(orderId).populate("user", "_id email");
    if (!order) return res.status(404).json({ message: "Order not found" });

    // Ownership check
    if (order.user._id.toString() !== userId.toString()) {
      return res.status(403).json({ message: "Unauthorised: this is not your order." });
    }

    // Terminal-status guard
    const NON_REFUNDABLE_STATUSES = ["refunded", "refund_pending", "cancelled"];
    if (NON_REFUNDABLE_STATUSES.includes(order.status)) {
      return res.status(400).json({
        message: `Order cannot be refunded — current status: "${order.status}"`,
      });
    }

    // Must be delivered
    if (order.status !== "delivered") {
      return res.status(400).json({
        message:
          "Refunds can only be requested after the order has been delivered. " +
          "If you have not received your order, please contact support.",
      });
    }

    // 7-day refund window
        const REFUND_WINDOW_DAYS  = 7;
        if (!order.deliveredAt) {
      return res.status(400).json({
        message: "Delivery date missing. Cannot process refund.",
      });
    }

    const deliveredAt = new Date(order.deliveredAt);
    const now                 = new Date();
    const daysSinceDelivery   = Math.floor((now - deliveredAt) / (1000 * 60 * 60 * 24));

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
    const REFUND_ABUSE_LIMIT = 3;
    const sevenDaysAgo       = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const recentRefundCount  = await Order.countDocuments({
      user:      userId,
      status:    { $in: ["refunded", "refund_pending"] },
      updatedAt: { $gte: sevenDaysAgo },
    });

    if (recentRefundCount >= REFUND_ABUSE_LIMIT) {
      return res.status(429).json({
        message: "Your account has reached the maximum refund requests allowed in a 7-day period. Please contact support.",
      });
    }

    // Auto-approve low-value or clear-cut reasons; queue everything else
    const AUTO_APPROVE_THRESHOLD = 50;
    const isAutoApprove =
    order.totalPrice <= AUTO_APPROVE_THRESHOLD &&
    reason !== "changed_mind";

    const newStatus = isAutoApprove ? "refunded" : "refund_pending";

    order.status             = newStatus;
    order.refundReason       = reason;
    order.refundRequestedAt  = now;
    if (isAutoApprove) order.refundApprovedAt = now;
    await order.save();

    // FIX 12: Claw back the vendor wallet credit when a refund is approved
    if (isAutoApprove && order.commission?.vendorPayout) {
      const wallet = await Wallet.findOne({ vendor: order.vendorId });
      if (wallet) {
        const deduction = order.commission.vendorPayout;
        wallet.balance  = Math.max(0, wallet.balance - deduction); // never go below 0
        wallet.transactions.push({
          type:        "refund_deduction",
          amount:      -deduction,
          fee:         0,
          netAmount:   -deduction,
          reference:   order.orderNumber || order._id.toString(),
          description: `Refund clawback for Order #${order.orderNumber || order._id} — reason: ${reason}`,
          status:      "completed",
          balance:     wallet.balance,
        });
        wallet.lastTransactionAt = new Date();
        await wallet.save();
      }
    }

    // Notify admin
    await Notification.create({
      type:    newStatus === "refunded" ? "refund_approved" : "refund_request",
      message:
        newStatus === "refunded"
          ? `✅ Refund auto-approved for Order #${order._id} ($${order.totalPrice}) — reason: ${reason}`
          : `💸 Refund review needed for Order #${order._id} ($${order.totalPrice}) — reason: ${reason}`,
      orderId: order._id,
      userId,
    });

    return res.status(200).json({
      success:      true,
      status:       newStatus,
      message:
        newStatus === "refunded"
          ? "Your refund has been approved and will be processed within 3–5 business days."
          : "Your refund request is under review. You will be notified within 1–2 business days.",
      refundReason: reason,
      requestedAt:  order.refundRequestedAt,
    });
  } catch (error) {
    console.error("Error processing refund:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
});


// ─── getVendorRefundedOrders ──────────────────────────────────────────────────
const getVendorRefundedOrders = expressAsyncHandler(async (req, res) => {
  try {
    const { vendorId } = req.params;

    // FIX 13: Vendors can only read their own refund records
    if (vendorId !== req.user._id.toString()) {
      return res.status(403).json({ message: "Unauthorised: you can only view your own refund records." });
    }

    // FIX 14: Include all four refund-related statuses so vendors see the full picture
    const refundedOrders = await Order.find({
      vendorId,
      status: { $in: ["refund_pending", "refunded", "refund_approved", "refund_rejected"] },
    }).sort({ createdAt: -1 });

    res.status(200).json({ success: true, orders: refundedOrders });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch refunded orders", error: error.message });
  }
});


module.exports = {
  createOrder,
  getVendorOrders,
  getSingleOrder,
  getMyOrderById,
  updateOrderStatus,
  deleteOrder,
  getUserOrders,
  refundOrder,
  getVendorRefundedOrders,
};
