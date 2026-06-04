const mongoose = require("mongoose");
const expressAsyncHandler = require("express-async-handler");
const Order = require("../models/orderModel");
const Product = require("../models/productModel");
const VendorNotification = require("../models/vendorNotificationModel");

// ========== EXISTING ANALYTICS (kept for compatibility) ==========
const getVendorDashboardAnalytics = expressAsyncHandler(async (req, res) => {
  const vendorId = req.vendor._id;

  const orders = await Order.find({ vendorId }).lean();

  const orderCounts = {
    processing: 0, shipped: 0, delivered: 0, cancelled: 0,
    refunded: 0, processingRefund: 0, refundApproved: 0, refundRejected: 0,
  };
  let totalSales = 0;

  orders.forEach(order => {
    const status = order.status;
    if (orderCounts.hasOwnProperty(status)) orderCounts[status]++;
    if (status === "delivered") totalSales += order.totalPrice;
  });

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
  sevenDaysAgo.setHours(0, 0, 0, 0);

  const deliveredLast7Days = await Order.find({
    vendorId,
    status: "delivered",
    createdAt: { $gte: sevenDaysAgo },
  }).lean();

  const salesByDate = {};
  deliveredLast7Days.forEach(order => {
    const dateStr = order.createdAt.toISOString().split("T")[0];
    salesByDate[dateStr] = (salesByDate[dateStr] || 0) + order.totalPrice;
  });

  const chartData = [];
  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split("T")[0];
    const dayName = date.toLocaleDateString("en-US", { weekday: "short" });
    chartData.push({ day: dayName, sales: salesByDate[dateStr] || 0 });
  }

  res.json({ success: true, orderCounts, totalSales, chartData });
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