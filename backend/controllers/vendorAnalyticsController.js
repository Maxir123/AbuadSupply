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
    let isDelivered = order.status === "delivered" || order.parentStatus === "completed" || order.parentStatus === "delivered";
    let relevantItems = order.items || [];
    
    if (order.subOrders && order.subOrders.length > 0) {
      const subOrder = order.subOrders.find(sub => sub.vendorId.toString() === vendorId.toString());
      if (subOrder) {
        if (subOrder.status === "delivered" || subOrder.status === "completed") isDelivered = true;
        relevantItems = subOrder.items || [];
      }
    }

    if (isDelivered) {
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
  const matchStage = {
    vendorId: new mongoose.Types.ObjectId(vendorId),
    status: "delivered",
    createdAt: { $gte: start, $lte: end }
  };

  // Group by period
  let dateFormat;
  switch (period) {
    case "week": dateFormat = { $week: "$createdAt" }; break;
    case "month": dateFormat = { $month: "$createdAt" }; break;
    case "year": dateFormat = { $year: "$createdAt" }; break;
    default: dateFormat = { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } };
  }

  const trendsAgg = await Order.aggregate([
    { $match: matchStage },
    { $unwind: "$items" },
    { $group: {
        _id: { date: dateFormat },
        revenue: { $sum: { $multiply: ["$items.price", "$items.quantity"] } },
        orders: { $addToSet: "$_id" },
        quantity: { $sum: "$items.quantity" }
      }
    },
    { $project: {
        date: "$_id.date",
        revenue: 1,
        orders: { $size: "$orders" },
        quantity: 1,
        _id: 0
      }
    },
    { $sort: { date: 1 } }
  ]);

  // Totals
  const summaryAgg = await Order.aggregate([
    { $match: matchStage },
    { $group: {
        _id: null,
        totalRevenue: { $sum: "$totalPrice" },
        totalOrders: { $sum: 1 },
        totalQuantity: { $sum: { $sum: "$items.quantity" } }
      }
    }
  ]);
  const summary = summaryAgg[0] || { totalRevenue: 0, totalOrders: 0, totalQuantity: 0 };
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