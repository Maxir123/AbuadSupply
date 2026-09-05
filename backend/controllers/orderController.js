const expressAsyncHandler = require("express-async-handler");
const Order = require("../models/orderModel");
const Product = require("../models/productModel");
const Review = require("../models/reviewModel");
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

// 뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽ Status transition whitelist 뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽
// Vendors can only move orders forward along this chain.
// No jumping to "refunded" or "cancelled" directly.
const ALLOWED_TRANSITIONS = {
  pending:    ["processing", "cancelled"],
  processing: ["shipped"],
  shipped:    ["delivered"],
  delivered:  [], // only the refund flow can touch a delivered order
};


// 뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽ createOrder 뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽
const createOrder = expressAsyncHandler(async (req, res) => {
  // FIX 1: Derive user from session 뿯½뿯₽” never trust req.body.user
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

    // FIX 3: Fetch real prices from the database 뿯½뿯₽” never trust client-sent prices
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
      if (item.variantSku) {
        const variant = product.variants?.find((v) => v.sku === item.variantSku);
        if (!variant) {
           return res.status(400).json({ message: `Variant not found: ${item.variantSku}` });
        }
        if (variant.quantity < item.quantity) {
           return res.status(400).json({ message: `Insufficient stock for "${product.name}" variant. Available: ${variant.quantity}, requested: ${item.quantity}.` });
        }
      } else {
        if (product.stock < item.quantity) {
          return res.status(400).json({
            message: `Insufficient stock for "${product.name}". Available: ${product.stock}, requested: ${item.quantity}.`,
          });
        }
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

    // Fetch real vendor names up-front so they're stored on each subOrder
    const vendorIds = [...vendorOrdersMap.keys()];
    const Vendor = require('../models/vendorModel');
    const vendorDocs = await Vendor.find({ _id: { $in: vendorIds } }).select('_id name businessName').lean();
    const vendorNameMap = new Map();
    for (const v of vendorDocs) {
      vendorNameMap.set(v._id.toString(), v.businessName || v.name || 'Unknown Vendor');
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
        vendorName: vendorNameMap.get(vendorId.toString()) || 'Unknown Vendor',
        items: vendorItems.map((item) => ({
          productId: item.productId,
          name:      item.name,
          quantity:  item.quantity,
          price:     item.price,
          total:     item.price * item.quantity,
          image:     item.image,
          sku:       item.sku || undefined,
          variantSku: item.variantSku || undefined,
          size:      item.size || undefined,
          color:     item.color || undefined,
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
        variantSku: item.variantSku || undefined,
        size:      item.size || undefined,
        color:     item.color || undefined,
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

    // ── COD: Credit vendor wallets immediately (escrow/pending) ──────────
    // For Paystack orders this is handled in the charge.success webhook instead.
    if (isCOD) {
      const { processOrderPaymentCommission } = require('../services/commissionService');
      processOrderPaymentCommission(savedOrder).catch(err =>
        console.error('[createOrder] Commission processing error (non-fatal):', err.message)
      );
    }

    // ── Emails: admin notification + buyer confirmation (fire-and-forget) ──
    // For COD orders, send confirmation immediately.
    // For Paystack orders, this is deferred to the payment verification webhook
    // so we don't send emails for abandoned checkouts.
    if (isCOD) {
      const { sendOrderConfirmationEmails } = require('../utils/orderEmailHelper');
      sendOrderConfirmationEmails(savedOrder._id).catch(err =>
        console.error('[createOrder] Email notification error (non-fatal):', err.message)
      );
    }

    // Decrement stock for all items
    for (const item of items) {
      let updatedProduct = null;
      if (item.variantSku) {
        updatedProduct = await Product.findOneAndUpdate(
          { _id: item.productId, "variants.sku": item.variantSku, "variants.quantity": { $gte: item.quantity } },
          {
            $inc: {
              "variants.$[v].quantity": -item.quantity,
              totalSales: item.quantity,
              totalRevenue: item.price * item.quantity,
            }
          },
          { arrayFilters: [{ "v.sku": item.variantSku }], new: true }
        );

        if (!updatedProduct) {
          updatedProduct = await Sale.findOneAndUpdate(
            { _id: item.productId, "variants.sku": item.variantSku, "variants.quantity": { $gte: item.quantity } },
            { $inc: { "variants.$[v].quantity": -item.quantity } },
            { arrayFilters: [{ "v.sku": item.variantSku }], new: true }
          );
        }
      } else {
        updatedProduct = await Product.findByIdAndUpdate(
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
          message: `뿯½Ÿ“뿯½ You received a new sub-order with ${vendorItems.length} item(s)!`,
        });
      }

      await Notification.create({
        type:    "new_order",
        message: `뿯½Ÿ“뿯½ New parent order placed with ${items.length} item(s) across ${subOrders.length} vendor(s)!`,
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


// 뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽ getVendorOrders 뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽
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


// 뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽ getSingleOrder (admin only) 뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽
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


// 뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽ getMyOrderById 뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽
// No changes needed 뿯½뿯₽” already correctly scoped to req.user._id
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


const updateOrderStatus = expressAsyncHandler(async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status }  = req.body;

    const vendorId = req.vendor._id.toString();

    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ message: "Order not found" });

    // Locate the vendor's specific suborder
    const subOrder = order.subOrders?.find(sub => sub.vendorId.toString() === vendorId);
    if (!subOrder) {
      // Fallback for legacy single-vendor orders
      if (order.vendorId?.toString() === vendorId) {
        order.status = status;
        await order.save();
        return res.status(200).json({ message: "Legacy order status updated", order });
      }
      return res.status(403).json({ message: "Unauthorised: this is not your order." });
    }

    const previousStatus = subOrder.status;
    subOrder.status = status;

    subOrder.statusHistory.push({
      status: subOrder.status,
      changedBy: req.vendor._id,
      changedByModel: 'Vendor',
      timestamp: new Date(),
      note: `Vendor updated suborder status to ${status}`
    });

    if (status === 'cancelled' && order.paymentStatus === 'paid') {
      order.awaitingManualRefund = true;
    }

    // ── DELIVERY: Release funds from escrow → availableBalance ──────────
    // pendingBalance was set at payment time. Reducing it causes the
    // Wallet pre-save hook to auto-increase availableBalance.
    if (status === 'delivered' && previousStatus !== 'delivered') {
      const Wallet = require('../models/walletModel');
      let wallet = await Wallet.findOne({ vendor: vendorId });
      if (!wallet) wallet = await Wallet.create({ vendor: vendorId });

      const earned = subOrder.vendorEarnedAmount || 0;
      const commission = subOrder.commissionAmount || 0;

      // Release from escrow: decrease pendingBalance so availableBalance rises
      wallet.pendingBalance    = Math.max(0, wallet.pendingBalance - earned);
      wallet.lastTransactionAt = new Date();
      await wallet.save();

      const WalletTransaction = require("../models/walletTransactionModel");
      await WalletTransaction.create({
        walletId:    wallet._id,
        type:        "escrow_release",
        amount:      earned,
        fee:         commission,
        netAmount:   earned,
        referenceId: order._id.toString(),
        description: `Escrow released — sub-order delivered (Order #${order.orderNumber || order._id})`,
        status:      "cleared",
        balanceAfter: wallet.availableBalance,
      });
    }

    // ── CANCELLATION: Revert escrow entry so totals stay accurate ────────
    if ((status === 'cancelled' || status === 'rejected_by_vendor') && previousStatus !== 'delivered') {
      const Wallet = require('../models/walletModel');
      const wallet = await Wallet.findOne({ vendor: vendorId });
      if (wallet) {
        const earned     = subOrder.vendorEarnedAmount || 0;
        const commission = subOrder.commissionAmount   || 0;

        wallet.pendingBalance          = Math.max(0, wallet.pendingBalance - earned);
        wallet.totalRevenue            = Math.max(0, wallet.totalRevenue   - earned);
        wallet.totalCommissionDeducted = Math.max(0, wallet.totalCommissionDeducted - commission);
        wallet.lastTransactionAt       = new Date();
        await wallet.save();

        const WalletTransaction = require("../models/walletTransactionModel");
        await WalletTransaction.create({
          walletId:    wallet._id,
          type:        "refund_clawback",
          amount:      -earned,
          fee:         0,
          netAmount:   -earned,
          referenceId: order._id.toString(),
          description: `Escrow reversed — sub-order cancelled (Order #${order.orderNumber || order._id})`,
          status:      "completed",
          balanceAfter: wallet.availableBalance,
        });
      }
    }

    // Check if ALL suborders are delivered, to update the parent order status
    const allDelivered = order.subOrders.every(sub => sub.status === 'delivered');
    if (allDelivered && order.parentStatus !== 'completed') {
      order.parentStatus = 'completed';
      order.escrow = { isEnabled: true, status: "held", releasedToVendor: false };
      order.deliveredAt = new Date();
    }

    await order.save();

    const statusFormatted = status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

    // ── Notify buyer of status change (fire-and-forget) ──────────────────────
    // Send for all meaningful forward-progress states so the customer always
    // gets an email when their order moves (accepted → out_for_delivery → delivered).
    // Skip pure cancellation/refund states — those have dedicated comms elsewhere.
    const EMAIL_NOTIFY_STATUSES = [
      'accepted', 'processing', 'out_for_delivery', 'delivered', 'completed'
    ];
    if (EMAIL_NOTIFY_STATUSES.includes(status)) {
      const { sendOrderStatusEmail } = require('../utils/orderEmailHelper');
      
      // Determine if every vendor in the parent order is now at this exact status.
      // If yes, we can send a general "Your order is now X" email.
      // If no, we must scope the email to "Your items from Vendor X are now Y".
      const allSameStatus = order.subOrders && order.subOrders.length > 0 
        ? order.subOrders.every(sub => sub.status === status) 
        : true;

      sendOrderStatusEmail(order, statusFormatted, subOrder, allSameStatus).catch(err =>
        console.error('[updateOrderStatus] Status email error (non-fatal):', err.message)
      );
    }

    res.status(200).json({ message: `Order status updated to "${statusFormatted}"`, order });
  } catch (error) {
    console.error("Error updating order status:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});


// 뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽ deleteOrder 뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽
const deleteOrder = expressAsyncHandler(async (req, res) => {
  try {
    const { orderId } = req.params;

    // FIX 9: Derive vendorId from session 뿯½뿯₽” never trust req.body.vendorId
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


// 뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽ getUserOrders 뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽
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
              ).select("images");

              const reviewExists = await Review.exists({
                product: item.productId,
                user: targetUserId,
              });
              
              hasReviewed = !!reviewExists;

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





// 뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽ getSubOrdersForVendor 뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽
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


// 뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽ cancelPendingOrder 뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽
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

    await order.deleteOne();
    res.json({ message: "Order completely deleted." });
  } catch (error) {
    res.status(500).json({ message: "Server error." });
  }
});

// ─── getReviewStatus ────────────────────────────────────────────────────────
const getReviewStatus = expressAsyncHandler(async (req, res) => {
  try {
    const targetUserId = req.user._id;

    // Fetch all delivered orders for the user
    const orders = await Order.find({
      user: targetUserId,
      status: "delivered",
    }).sort({ deliveredAt: -1, createdAt: -1 }).lean();

    const productMap = new Map();

    // Deduplicate products across all delivered orders
    for (const order of orders) {
      const items = order.items || [];
      for (const item of items) {
        if (!item.productId) continue;
        const pId = item.productId.toString();

        if (!productMap.has(pId)) {
          productMap.set(pId, {
            productId: item.productId,
            name: item.name,
            image: item.image, // Will fallback to product primary image later if empty
            orderId: order._id,
            deliveredAt: order.deliveredAt || order.updatedAt || order.createdAt,
          });
        }
      }
    }

    const pIds = Array.from(productMap.keys());
    const existingProducts = await Product.find({ _id: { $in: pIds } }).select('_id images').lean();
    
    const validProductMap = new Map();
    existingProducts.forEach(p => validProductMap.set(p._id.toString(), p));

    const pending = [];
    const reviewed = [];

    // Check review status for each distinct VALID product
    for (const [pId, pData] of productMap.entries()) {
      if (!validProductMap.has(pId)) continue; // Skip deleted products

      const reviewExists = await Review.exists({
        product: pId,
        user: targetUserId,
      });

      // If missing image, fetch from the pre-fetched validProductMap
      if (!pData.image || pData.image === "") {
        const product = validProductMap.get(pId);
        if (product && product.images && product.images.length > 0) {
          const primaryImage = product.images.find(img => img.isPrimary)?.url;
          pData.image = primaryImage || product.images[0].url || "";
        }
      }

      if (reviewExists) {
        reviewed.push(pData);
      } else {
        pending.push(pData);
      }
    }

    res.status(200).json({
      success: true,
      pending,
      reviewed,
    });
  } catch (error) {
    console.error("Error fetching review status:", error);
    res.status(500).json({ success: false, message: "Internal server error" });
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
  getReviewStatus,
};
