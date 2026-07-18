const mongoose = require("mongoose");
const expressAsyncHandler = require("express-async-handler");
const Order = require("../models/orderModel");
const Product = require("../models/productModel");
const VendorNotification = require("../models/vendorNotificationModel");

// ========== EXISTING ANALYTICS (kept for compatibility) ==========
const getVendorDashboardAnalytics = expressAsyncHandler(async (req, res) => {
  const vendorId = req.vendor._id;

  const orders = await Order.find({
    $or: [{ vendorId }, { "subOrders.vendorId": vendorId }]
  }).lean();

  const totalOrders = orders.length;
  
  let totalRevenue = 0;
  const productSales = {};

  orders.forEach(order => {
    let isValid = !["cancelled", "refunded", "failed"].includes(order.status) && 
                  !["cancelled", "refunded", "payment_failed"].includes(order.parentStatus);
    let relevantItems = order.items || [];
    
    if (order.subOrders && order.subOrders.length > 0) {
      const subOrder = order.subOrders.find(sub => sub.vendorId && sub.vendorId.toString() === vendorId.toString());
      if (subOrder) {
        isValid = !["rejected_by_vendor", "cancelled", "refunded"].includes(subOrder.status);
        relevantItems = subOrder.items || [];
      }
    }

    if (isValid) {
      relevantItems.forEach(item => {
        const itemTotal = (item.price || 0) * (item.quantity || 1);
        totalRevenue += itemTotal;
        
        if (item.productId) {
          const pId = item.productId.toString();
          if (!productSales[pId]) {
            productSales[pId] = { productName: item.name || "Unknown Product", quantity: 0, revenue: 0 };
          }
          productSales[pId].quantity += item.quantity || 1;
          productSales[pId].revenue += itemTotal;
        }
      });
    }
  });

  const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;
  const totalProducts = await Product.countDocuments({ vendorId });

  const topProducts = Object.values(productSales)
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);

  res.json({
    success: true,
    data: {
      totalRevenue,
      totalOrders,
      totalProducts,
      avgOrderValue,
      topProducts
    }
  });
});

// ========== NEW ADVANCED ANALYTICS (for dashboard) ==========
const getVendorSalesAnalytics = expressAsyncHandler(async (req, res) => {
  const vendorId = req.vendor._id;
  let { period = "day", startDate, endDate } = req.query;

  // Default to last 30 days if no dates
  if (!startDate || !endDate) {
    const end = new Date();
    const start = new Date();
    start.setDate(start.getDate() - 30);
    startDate = start.toISOString();
    endDate = end.toISOString();
  }

  const start = new Date(startDate);
  const end = new Date(endDate);
  end.setHours(23, 59, 59, 999);

  // 1. Review stats
  const reviewAgg = await Product.aggregate([
    { $match: { vendorId: new mongoose.Types.ObjectId(vendorId) } },
    { $unwind: { path: "$reviews", preserveNullAndEmptyArrays: false } },
    { $group: { _id: null, totalReviews: { $sum: 1 }, avgRating: { $avg: "$reviews.rating" } } }
  ]);
  const reviewStats = reviewAgg[0] || { totalReviews: 0, avgRating: 0 };

  // 2. Sales summary & trends
  const vendorObjectId = new mongoose.Types.ObjectId(vendorId);
  const matchStage = {
    createdAt: { $gte: start, $lte: end },
    $or: [
      { vendorId: vendorObjectId },
      { "subOrders.vendorId": vendorObjectId }
    ]
  };

  const orders = await Order.find(matchStage).lean();

  let totalRevenue = 0;
  let totalOrders = 0;
  let totalQuantity = 0;
  const trendsMap = {}; 

  orders.forEach(order => {
    let isValid = false;
    let rev = 0;
    let items = [];

    // Check if subOrder applies
    if (order.subOrders && order.subOrders.length > 0) {
      const sub = order.subOrders.find(s => s.vendorId && s.vendorId.toString() === vendorId.toString());
      if (sub && !["rejected_by_vendor", "cancelled", "refunded"].includes(sub.status)) {
        isValid = true;
        rev = sub.subtotal || 0;
        items = sub.items || [];
      }
    } else if (order.vendorId && order.vendorId.toString() === vendorId.toString()) {
      // Legacy
      if (!["cancelled", "refunded", "failed"].includes(order.status) && 
          !["cancelled", "refunded", "payment_failed"].includes(order.parentStatus)) {
        isValid = true;
        rev = order.totalPrice || 0;
        items = order.items || [];
      }
    }

    if (isValid) {
      totalOrders++;
      totalRevenue += rev;
      const qty = items.reduce((sum, item) => sum + (item.quantity || 1), 0);
      totalQuantity += qty;

      // Trends date formatting
      let dateKey;
      const d = new Date(order.createdAt);
      if (period === "week") {
        // Get start of the week (Sunday)
        const day = d.getDay();
        const diff = d.getDate() - day;
        const weekStart = new Date(d.setDate(diff));
        dateKey = weekStart.toISOString().split("T")[0];
      } else if (period === "month") {
        dateKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      } else if (period === "year") {
        dateKey = d.getFullYear().toString();
      } else {
        // Default "day"
        dateKey = d.toISOString().split("T")[0];
      }

      if (!trendsMap[dateKey]) {
        trendsMap[dateKey] = { date: dateKey, revenue: 0, orders: 0, quantity: 0 };
      }
      trendsMap[dateKey].revenue += rev;
      trendsMap[dateKey].orders += 1;
      trendsMap[dateKey].quantity += qty;
    }
  });

  const trendsAgg = Object.values(trendsMap).sort((a, b) => a.date.localeCompare(b.date));
  const summary = { totalRevenue, totalOrders, totalQuantity };
  const averageOrderValue = summary.totalOrders ? summary.totalRevenue / summary.totalOrders : 0;

  // 3. Notifications
  const unreadCount = await VendorNotification.countDocuments({ vendor: vendorId, isRead: false });
  const recentNotifications = await VendorNotification.find({ vendor: vendorId })
    .sort({ createdAt: -1 })
    .limit(5)
    .lean();

  res.json({
    success: true,
    reviewStats,
    salesSummary: {
      totalOrders: summary.totalOrders,
      totalRevenue: summary.totalRevenue,
      totalQuantitySold: summary.totalQuantity,
      averageOrderValue
    },
    trends: trendsAgg.map(t => ({
      date: t.date,
      revenue: t.revenue,
      orders: t.orders,
      quantity: t.quantity
    })),
    notifications: {
      unreadCount,
      recent: recentNotifications
    }
  });
});

module.exports = { getVendorDashboardAnalytics, getVendorSalesAnalytics };