const expressAsyncHandler = require("express-async-handler");
const Order = require("../models/orderModel");
const Product = require("../models/productModel");
const Review = require("../models/reviewModel");
const Sale = require("../models/saleModel");
const CouponCode = require("../models/couponCodeModel");
const Wallet = require("../models/walletModel");
const SiteSetting = require("../models/siteSettingModel");
const Notification = require("../models/notificationModel");
const VendorNotification = require("../models/vendorNotificationModel");
const badgeService = require("../services/badgeService");
const { createUserNotification } = require("./userNotificationController");
const { addToCustomerWallet, deductFromWalletInternal } = require("./customerWalletController");
const { assertIntegerKobo, calcPercentKobo, formatNairaFromKobo } = require("../core/money");
const { logAuditSafe } = require("../core/audit");
const User = require("../models/userModel");
const VendorSubscription = require("../models/vendorSubscriptionModel");
const SubscriptionPlan = require("../models/subscriptionPlanModel");

// Sub-order state transition whitelist — blocks jumping directly from
// awaiting acceptance to delivered, and locks terminal states.
const ALLOWED_SUBORDER_TRANSITIONS = {
  pending:            ["pending_acceptance", "accepted", "processing", "out_for_delivery", "shipped", "cancelled", "rejected_by_vendor"],
  pending_acceptance: ["accepted", "processing", "cancelled", "rejected_by_vendor"],
  accepted:           ["processing", "out_for_delivery", "shipped", "cancelled"],
  processing:         ["out_for_delivery", "shipped", "delivered", "cancelled"],
  out_for_delivery:   ["delivered", "cancelled"],
  shipped:            ["delivered", "cancelled"],
  delivered:          [],
  completed:          [],
  cancelled:          [],
  rejected_by_vendor: [],
};

function isAllowedSubOrderTransition(fromStatus, toStatus) {
  const fromKey = String(fromStatus || "pending_acceptance").toLowerCase();
  const toKey = String(toStatus || "").toLowerCase();
  const allowed = ALLOWED_SUBORDER_TRANSITIONS[fromKey];
  if (!Array.isArray(allowed)) return false;
  return allowed.includes(toKey);
}


// 뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽ createOrder 뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽뿯½”뿯₽
const createOrder = expressAsyncHandler(async (req, res) => {
  // Derive user from authenticated session — never trust client user/price/isPaid/shipping
  const userId = req.user._id;
  const { items, shippingAddress, paymentInfo, paymentMethod } = req.body;

  try {
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: "Order must contain at least one item." });
    }

    for (const item of items) {
      if (!item.productId || !item.vendorId) {
        return res.status(400).json({ message: "Each item must have a productId and vendorId." });
      }
      if (!Number.isInteger(Number(item.quantity)) || Number(item.quantity) <= 0) {
        return res.status(400).json({ message: "Item quantity must be a positive integer." });
      }
      item.quantity = Number(item.quantity);
    }

    const rawMethod = String(paymentMethod || paymentInfo?.method || "paystack")
      .toLowerCase()
      .trim();
    const isCOD = rawMethod === "cash on delivery" || rawMethod === "cash-on-delivery" || rawMethod === "cod";
    const isWallet = rawMethod === "wallet";
    const isPaystack = rawMethod === "paystack";
    if (!isCOD && !isWallet && !isPaystack) {
      return res.status(400).json({ message: `Unsupported payment method: "${rawMethod}".` });
    }
    const normalizedMethod = isCOD ? "cod" : isWallet ? "wallet" : "paystack";

    const rawCouponCode = typeof req.body.couponCode === "string" ? req.body.couponCode.trim().toUpperCase() : "";

    const productIds = items.map((i) => i.productId);
    const [products, sales, settings] = await Promise.all([
      Product.find({ _id: { $in: productIds } }),
      Sale.find({ _id: { $in: productIds } }),
      SiteSetting.findOne().select("deliveryFees").lean(),
    ]);

    const productMap = new Map();
    products.forEach((p) => productMap.set(p._id.toString(), { doc: p, kind: "product" }));
    sales.forEach((s) => productMap.set(s._id.toString(), { doc: s, kind: "sale" }));

    const now = new Date();
    for (const item of items) {
      const entry = productMap.get(item.productId.toString());
      if (!entry) {
        return res.status(404).json({ message: `Product not found: ${item.productId}` });
      }
      const product = entry.doc;

      if (entry.kind === "product" && (product.isActive === false || product.isApproved === false)) {
        return res.status(400).json({ message: `"${product.name}" is currently unavailable for purchase.` });
      }
      if (entry.kind === "sale") {
        if (product.status === "paused" || product.status === "ended" || (product.saleEnd && new Date(product.saleEnd) < now)) {
          return res.status(400).json({ message: `Flash sale "${product.name}" has ended or is paused.` });
        }
      }

      let matchedVariant = null;
      if (item.variantSku) {
        matchedVariant = product.variants?.find((v) => v.sku === item.variantSku);
        if (!matchedVariant) {
          return res.status(400).json({ message: `Variant not found: ${item.variantSku}` });
        }
        if (matchedVariant.quantity < item.quantity) {
          return res.status(400).json({
            message: `Insufficient stock for "${product.name}" variant. Available: ${matchedVariant.quantity}, requested: ${item.quantity}.`,
          });
        }
      } else if (product.stock < item.quantity) {
        return res.status(400).json({
          message: `Insufficient stock for "${product.name}". Available: ${product.stock}, requested: ${item.quantity}.`,
        });
      }

      // Server-authoritative integer kobo price (variant override takes priority if positive)
      let rawPrice =
        entry.kind === "sale"
          ? product.salePrice || product.discountPrice || product.price || 0
          : product.price || product.discountPrice || 0;
      if (matchedVariant && Number(matchedVariant.amount) > 0) {
        rawPrice = matchedVariant.amount;
      }

      item.price = Math.round(Number(rawPrice));
      assertIntegerKobo(item.price, `item.price(${product.name})`);
      item.vendorId = product.vendorId ? product.vendorId.toString() : item.vendorId;
      item.name = product.name;
      item._kind = entry.kind;
      if (matchedVariant) {
        item.size = matchedVariant.size || item.size;
        item.color = matchedVariant.color || item.color;
        item.sku = matchedVariant.sku || item.sku;
      }
      const primaryImage = product.images?.find((img) => img.isPrimary)?.url;
      item.image = primaryImage || product.images?.[0]?.url || "";
    }

    // Server-side coupon verification (when couponCode supplied)
    let appliedCoupon = null;
    let totalCouponDiscount = 0;
    const vendorDiscountMap = new Map();
    if (rawCouponCode) {
      appliedCoupon = await CouponCode.findOne({
        name: rawCouponCode,
        status: "active",
        validityStart: { $lte: now },
        validityEnd: { $gte: now },
      }).lean();

      if (!appliedCoupon) {
        return res.status(400).json({ message: `Coupon code "${rawCouponCode}" is invalid or expired.` });
      }

      const couponVendorId = appliedCoupon.vendorId ? appliedCoupon.vendorId.toString() : null;
      const selectedProductSet = new Set((appliedCoupon.selectedProducts || []).map((id) => id.toString()));

      let eligibleSubtotal = 0;
      for (const item of items) {
        if (couponVendorId && item.vendorId !== couponVendorId) continue;
        if (selectedProductSet.size > 0 && !selectedProductSet.has(item.productId.toString())) continue;
        eligibleSubtotal += item.price * item.quantity;
      }

      if (eligibleSubtotal <= 0) {
        return res.status(400).json({ message: `Coupon "${rawCouponCode}" does not apply to any items in your cart.` });
      }

      if (appliedCoupon.type === "percentage") {
        totalCouponDiscount = Math.min(eligibleSubtotal, calcPercentKobo(eligibleSubtotal, appliedCoupon.value));
      } else {
        totalCouponDiscount = Math.min(eligibleSubtotal, Math.max(0, Math.round(Number(appliedCoupon.value))));
      }

      if (couponVendorId && totalCouponDiscount > 0) {
        vendorDiscountMap.set(couponVendorId, totalCouponDiscount);
      }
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

    const mainOrderStatus = isCOD || isWallet ? 'pending' : 'payment_pending';
    const subOrderStatus = isCOD || isWallet ? 'pending_acceptance' : 'payment_pending';

    const subOrders = [];
    let rawItemsSubtotal = 0;

    for (const [vendorId, vendorItems] of vendorOrdersMap) {
      const rawVendorSubtotal = vendorItems.reduce(
        (acc, item) => acc + item.price * item.quantity,
        0
      );
      const vendorDiscount = vendorDiscountMap.get(vendorId.toString()) || 0;
      const vendorTotalPrice = Math.max(0, rawVendorSubtotal - vendorDiscount);
      rawItemsSubtotal += rawVendorSubtotal;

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

    const grandTotalPrice = Math.max(0, rawItemsSubtotal - totalCouponDiscount);

    // Atomic conditional stock decrement BEFORE saving order; rollback on shortage
    const decrementedItems = [];
    const rollbackStock = async () => {
      for (const d of decrementedItems) {
        const Model = d._kind === "sale" ? Sale : Product;
        if (d.variantSku) {
          await Model.updateOne(
            { _id: d.productId, "variants.sku": d.variantSku },
            {
              $inc: {
                "variants.$.quantity": d.quantity,
                ...(d._kind === "product"
                  ? { totalSales: -d.quantity, totalRevenue: -(d.price * d.quantity) }
                  : {}),
              },
            }
          ).catch(() => {});
        } else {
          await Model.updateOne(
            { _id: d.productId },
            {
              $inc: {
                stock: d.quantity,
                ...(d._kind === "product"
                  ? { totalSales: -d.quantity, totalRevenue: -(d.price * d.quantity) }
                  : {}),
              },
            }
          ).catch(() => {});
        }
      }
    };

    for (const item of items) {
      const Model = item._kind === "sale" ? Sale : Product;
      let updatedProduct = null;
      if (item.variantSku) {
        updatedProduct = await Model.findOneAndUpdate(
          { _id: item.productId, "variants.sku": item.variantSku, "variants.quantity": { $gte: item.quantity } },
          {
            $inc: {
              "variants.$[v].quantity": -item.quantity,
              ...(item._kind === "product"
                ? { totalSales: item.quantity, totalRevenue: item.price * item.quantity }
                : {}),
            },
          },
          { arrayFilters: [{ "v.sku": item.variantSku }], new: true }
        );
      } else {
        updatedProduct = await Model.findOneAndUpdate(
          { _id: item.productId, stock: { $gte: item.quantity } },
          {
            $inc: {
              stock: -item.quantity,
              ...(item._kind === "product"
                ? { totalSales: item.quantity, totalRevenue: item.price * item.quantity }
                : {}),
            },
          },
          { new: true }
        );
      }

      if (!updatedProduct) {
        await rollbackStock();
        return res.status(409).json({
          message: `Insufficient stock for "${item.name}". Another order may have purchased the remaining units.`,
        });
      }
      decrementedItems.push(item);

      if (item._kind === "product" && updatedProduct.totalSales !== undefined) {
        await badgeService.refreshProductBadges(updatedProduct).catch(() => {});
      }
    }

    const rawDeliveryType = req.body.deliveryType || shippingAddress?.deliveryType || "delivery";
    const normalizedDeliveryType = rawDeliveryType === "pickup" ? "pickup" : "delivery";

    const freeThreshold = Number(settings?.deliveryFees?.freeShippingThreshold ?? 5000000);
    const configuredDeliveryFee = Number(
      settings?.deliveryFees?.standardDeliveryFee > 0
        ? settings.deliveryFees.standardDeliveryFee
        : (settings?.deliveryFees?.externalDeliveryFee ?? 350000)
    );
    const serverShippingCost =
      normalizedDeliveryType === "pickup"
        ? 0
        : freeThreshold > 0 && grandTotalPrice >= freeThreshold
          ? 0
          : Math.max(0, Math.round(configuredDeliveryFee));

    const serverTaxAmount = Math.max(0, Math.round(Number(settings?.deliveryFees?.platformFeeKobo ?? 20000)));
    const serverTotalPrice = grandTotalPrice + serverShippingCost + serverTaxAmount;

    let walletDebited = false;
    const walletRef = isWallet ? `WALLET_${Date.now()}_${Math.floor(Math.random() * 10000)}` : undefined;
    if (isWallet) {
      if (serverTotalPrice <= 0) {
        await rollbackStock();
        return res.status(400).json({ message: "Order payable amount must be positive for wallet checkout." });
      }
      try {
        await deductFromWalletInternal(userId, serverTotalPrice, null, `Wallet order checkout (${items.length} item(s))`);
        walletDebited = true;
      } catch (walletErr) {
        await rollbackStock();
        return res.status(400).json({ message: walletErr.message || "Insufficient wallet balance." });
      }
    }

    const sanitizePaymentInfo = isWallet
      ? {
          method: "wallet",
          status: "Completed",
          reference: walletRef,
          paidAmount: serverTotalPrice,
          paidAt: new Date(),
        }
      : {
          method: normalizedMethod,
          status: "Pending",
        };

    const newOrder = new Order({
      items: items.map((item) => ({
        productId: item.productId,
        name: item.name,
        quantity: item.quantity,
        price: item.price,
        vendorId: item.vendorId,
        image: item.image,
        variantSku: item.variantSku || undefined,
        size: item.size || undefined,
        color: item.color || undefined,
      })),
      user: userId,
      vendorId: items[0].vendorId,
      shippingAddress,
      shippingCost: serverShippingCost,
      subtotal: rawItemsSubtotal,
      discountAmount: totalCouponDiscount,
      couponCode: appliedCoupon ? appliedCoupon.name : undefined,
      couponDiscount: totalCouponDiscount,
      taxAmount: serverTaxAmount,
      totalPrice: serverTotalPrice,
      status: mainOrderStatus,
      parentStatus: isCOD || isWallet ? "in_fulfillment" : "awaiting_payment",
      paymentStatus: isWallet ? "paid" : isCOD ? "pending" : "unpaid",
      paymentReference: walletRef,
      paymentInfo: sanitizePaymentInfo,
      isPaid: isWallet,
      paidAt: isWallet ? new Date() : null,
      deliveryType: normalizedDeliveryType,
      deliveryNotes: req.body.deliveryNotes || shippingAddress?.instructions || undefined,
      subOrders,
    });

    let savedOrder;
    try {
      savedOrder = await newOrder.save();
    } catch (saveErr) {
      await rollbackStock();
      if (walletDebited) {
        await addToCustomerWallet(userId, serverTotalPrice, "refund", null, "Automatic reversal after failed order save").catch(() => {});
      }
      throw saveErr;
    }

    if (isCOD || isWallet) {
      const { processOrderPaymentCommission } = require("../services/commissionService");
      processOrderPaymentCommission(savedOrder).catch((err) =>
        console.error("[createOrder] Commission processing error (non-fatal):", err.message)
      );
      const { sendOrderConfirmationEmails } = require("../utils/orderEmailHelper");
      sendOrderConfirmationEmails(savedOrder._id).catch((err) =>
        console.error("[createOrder] Email notification error (non-fatal):", err.message)
      );

      for (const [vendorId, vendorItems] of vendorOrdersMap) {
        await VendorNotification.create({
          vendor: vendorId,
          type: "new_order",
          message: `You received a new sub-order with ${vendorItems.length} item(s)!`,
        });
      }

      await Notification.create({
        type: "new_order",
        message: `New parent order placed with ${items.length} item(s) across ${subOrders.length} vendor(s)!`,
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
    const { orderId } = req.params;
    const order = await Order.findById(orderId).populate("vendorId", "name email avatar");
    if (!order) return res.status(404).json({ message: "Order not found" });

    if (req.admin) {
      return res.status(200).json({ success: true, order });
    }
    if (req.vendor) {
      const vid = req.vendor._id.toString();
      const ownsSub = Array.isArray(order.subOrders) && order.subOrders.some((s) => s.vendorId?.toString() === vid);
      if (order.vendorId?.toString() === vid || ownsSub) {
        return res.status(200).json({ success: true, order });
      }
      return res.status(403).json({ message: "Unauthorised: this order does not belong to your store." });
    }
    if (req.user?.role === "admin" || (req.user && order.user?.toString() === req.user._id.toString())) {
      return res.status(200).json({ success: true, order });
    }
    return res.status(403).json({ message: "Unauthorised." });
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
    if (previousStatus === 'payment_pending') {
      return res.status(400).json({ message: 'Cannot progress sub-order while payment is still pending.' });
    }
    if (!status || !isAllowedSubOrderTransition(previousStatus, status)) {
      return res.status(400).json({
        message: `Invalid status transition from "${previousStatus}" to "${status}".`,
      });
    }
    subOrder.status = status;

    subOrder.statusHistory.push({
      status: subOrder.status,
      changedBy: req.vendor._id,
      changedByModel: 'Vendor',
      timestamp: new Date(),
      note: `Vendor updated suborder status to ${status}`
    });

    if (status === 'cancelled' || status === 'rejected_by_vendor') {
      if (order.paymentStatus === 'paid') {
        order.awaitingManualRefund = true;
      }
      // Restore stock for this cancelled/rejected sub-order's items
      for (const subItem of subOrder.items || []) {
        if (subItem.variantSku) {
          const resProd = await Product.updateOne(
            { _id: subItem.productId, 'variants.sku': subItem.variantSku },
            {
              $inc: {
                'variants.$.quantity': subItem.quantity,
                totalSales: -subItem.quantity,
                totalRevenue: -((subItem.price || 0) * subItem.quantity),
              },
            }
          );
          if (!resProd.matchedCount) {
            await Sale.updateOne(
              { _id: subItem.productId, 'variants.sku': subItem.variantSku },
              { $inc: { 'variants.$.quantity': subItem.quantity } }
            ).catch(() => {});
          }
        } else {
          const resProd = await Product.updateOne(
            { _id: subItem.productId },
            {
              $inc: {
                stock: subItem.quantity,
                totalSales: -subItem.quantity,
                totalRevenue: -((subItem.price || 0) * subItem.quantity),
              },
            }
          );
          if (!resProd.matchedCount) {
            await Sale.updateOne(
              { _id: subItem.productId },
              { $inc: { stock: subItem.quantity } }
            ).catch(() => {});
          }
        }
      }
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

    // Update parent order rollup accurately across all sub-orders
    const allDelivered = order.subOrders.every(sub => sub.status === 'delivered');
    const someDelivered = order.subOrders.some(sub => sub.status === 'delivered');
    const allCancelled = order.subOrders.every(sub => ['cancelled', 'rejected_by_vendor'].includes(sub.status));

    if (allDelivered && order.parentStatus !== 'completed') {
      order.parentStatus = 'completed';
      order.status = 'delivered';
      order.fulfillmentStatus = 'fulfilled';
      order.escrow = { isEnabled: true, status: "released", releasedToVendor: true, releaseDate: new Date() };
      order.deliveredAt = new Date();
    } else if (someDelivered && !allDelivered) {
      order.parentStatus = 'partially_delivered';
      order.fulfillmentStatus = 'partially_fulfilled';
    } else if (allCancelled) {
      order.parentStatus = 'cancelled';
      order.status = 'cancelled';
      order.cancelledAt = new Date();
    }

    await order.save();

    if (['delivered', 'cancelled', 'rejected_by_vendor'].includes(status)) {
      await logAuditSafe({
        action: `vendor_suborder_${status}`,
        entity: 'Order',
        entityId: order._id,
        performedBy: req.vendor,
        req,
        description: `Vendor updated suborder to ${status} on Order #${order.orderNumber || order._id}`,
      });
    }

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

    if (order.vendorId?.toString() !== vendorId) {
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
      .populate({ path: "items.productId", select: "images" })
      .sort({ createdAt: -1 })
      .lean();

    if (!orders.length) {
      return res.status(200).json({
        success: true,
        orders: [],
      });
    }

    // Fetch all reviews by this user once
    const userReviews = await Review.find({ user: targetUserId }).select("product").lean();
    const reviewedProductIds = new Set(userReviews.map(r => r.product.toString()));

    const ordersWithReviews = orders.map((order) => {
      const items = order.items || [];
      
      const updatedItems = items.map((item) => {
        let itemImage = item.image;
        const product = item.productId; // Now populated
        const productIdStr = product ? (product._id ? product._id.toString() : product.toString()) : null;
        
        const hasReviewed = productIdStr ? reviewedProductIds.has(productIdStr) : false;

        // Fallback to product image if item image is missing
        if ((!itemImage || itemImage === '') && product && product.images && product.images.length > 0) {
          const primaryImage = product.images.find(img => img.isPrimary)?.url;
          itemImage = primaryImage || product.images[0].url || "";
        }

        return {
          ...item,
          productId: productIdStr, // Ensure it stays an ID string for the frontend
          image: itemImage,
          hasReviewed,
        };
      });

      return {
        ...order,
        items: updatedItems,
      };
    });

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

    if (order.isPaid || order.paymentStatus === "paid") {
      return res.status(400).json({ message: "Paid orders cannot be deleted directly. Open a dispute or request support." });
    }

    if (order.status !== 'payment_pending' && order.parentStatus !== 'awaiting_payment') {
      return res.status(400).json({ message: "Order cannot be cancelled at this stage." });
    }

    // Restore stock (variant items adjust variant quantity only; non-variant items adjust stock)
    const Product = require("../models/productModel");
    const Sale = require("../models/saleModel");
    for (const item of order.items) {
      if (item.variantSku) {
        const resProd = await Product.updateOne(
          { _id: item.productId, 'variants.sku': item.variantSku },
          {
            $inc: {
              'variants.$.quantity': item.quantity,
              totalSales: -item.quantity,
              totalRevenue: -(item.price * item.quantity),
            },
          }
        );
        if (!resProd.matchedCount) {
          await Sale.updateOne(
            { _id: item.productId, 'variants.sku': item.variantSku },
            { $inc: { 'variants.$.quantity': item.quantity } }
          ).catch(() => {});
        }
      } else {
        const updatedProduct = await Product.findByIdAndUpdate(
          item.productId,
          {
            $inc: {
              stock: item.quantity,
              totalSales: -item.quantity,
              totalRevenue: -(item.price * item.quantity),
            },
          },
          { new: true }
        );

        if (!updatedProduct) {
          await Sale.findByIdAndUpdate(
            item.productId,
            { $inc: { stock: item.quantity } },
            { new: true }
          );
        }
      }
    }

    await order.deleteOne();
    res.json({ message: "Pending unpaid order cancelled and deleted." });
  } catch (error) {
    res.status(500).json({ message: "Server error." });
  }
});

// ─── getReviewStatus ────────────────────────────────────────────────────────
const getReviewStatus = expressAsyncHandler(async (req, res) => {
  try {
    const targetUserId = req.user._id;

    // Fetch all delivered/completed orders for the user (single-vendor or multi-vendor)
    const orders = await Order.find({
      user: targetUserId,
      $or: [
        { status: "delivered" },
        { parentStatus: "completed" },
        { "subOrders.status": { $in: ["delivered", "completed"] } },
      ],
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
