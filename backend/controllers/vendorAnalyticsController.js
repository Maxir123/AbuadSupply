const mongoose = require("mongoose");
const expressAsyncHandler = require("express-async-handler");
const Order = require("../models/orderModel");
const Product = require("../models/productModel");
const VendorNotification = require("../models/vendorNotificationModel");

// ========== EXPANDED ANALYTICS (Dashboard Redesign) ==========
const getVendorDashboardAnalytics = expressAsyncHandler(async (req, res) => {
  const vendorId = req.vendor._id;
  const { timeRange = 'all' } = req.query; // 'today', 'week', 'month', 'all'

  // 1. Calculate Date Ranges
  const now = new Date();
  let currentStart = new Date(0);
  let previousStart = new Date(0);
  let previousEnd = new Date(0);
  let formatPeriod = 'day';

  if (timeRange === 'today') {
    currentStart = new Date(now);
    currentStart.setHours(0, 0, 0, 0);
    previousStart = new Date(currentStart);
    previousStart.setDate(previousStart.getDate() - 1);
    previousEnd = new Date(currentStart);
    previousEnd.setMilliseconds(-1);
    formatPeriod = 'hour';
  } else if (timeRange === 'week') {
    currentStart = new Date(now);
    currentStart.setDate(currentStart.getDate() - 7);
    previousStart = new Date(currentStart);
    previousStart.setDate(previousStart.getDate() - 7);
    previousEnd = new Date(currentStart);
    previousEnd.setMilliseconds(-1);
  } else if (timeRange === 'month') {
    currentStart = new Date(now);
    currentStart.setDate(currentStart.getDate() - 30);
    previousStart = new Date(currentStart);
    previousStart.setDate(previousStart.getDate() - 30);
    previousEnd = new Date(currentStart);
    previousEnd.setMilliseconds(-1);
  }

  // 2. Fetch all relevant orders for this vendor
  const allOrders = await Order.find({
    $or: [{ vendorId }, { "subOrders.vendorId": vendorId }],
    status: { $ne: 'payment_pending' }
  }).populate('user', 'name').lean();

  // Helper to parse order validity & totals
  const processOrder = (order) => {
    let isValid = false;
    let rev = 0;
    let items = [];
    if (order.subOrders && order.subOrders.length > 0) {
      const sub = order.subOrders.find(s => s.vendorId && s.vendorId.toString() === vendorId.toString());
      if (sub && !["rejected_by_vendor", "cancelled", "payment_pending", "refunded", "returned"].includes(sub.status)) {
        isValid = true;
        rev = sub.subtotal || 0;
        items = sub.items || [];
      }
    } else if (order.vendorId && order.vendorId.toString() === vendorId.toString()) {
      if (!["cancelled", "failed", "payment_pending", "refunded", "returned"].includes(order.status) && 
          !["cancelled", "payment_failed"].includes(order.parentStatus)) {
        isValid = true;
        rev = order.totalPrice || 0;
        items = order.items || [];
      }
    }
    // calculate rev from items if 0
    if (isValid && rev === 0 && items.length > 0) {
       rev = items.reduce((sum, item) => sum + ((item.price || 0) * (item.quantity || 1)), 0);
    }
    return { isValid, rev, items, date: new Date(order.createdAt) };
  };

  // 3. Process metrics for Current vs Previous periods
  let currentRevenue = 0, currentOrders = 0, currentProductsSold = 0;
  let previousRevenue = 0, previousOrders = 0, previousProductsSold = 0;
  const productSales = {};
  const categorySales = {};
  const trendsMap = {};
  const customers = new Set();
  const returningCustomers = new Set();
  const customerOrderCounts = {};

  allOrders.forEach(order => {
    const { isValid, rev, items, date } = processOrder(order);
    
    // Always track customers regardless of timeRange for insights, but let's stick to current period for insights
    if (isValid && order.user) {
      const uId = order.user._id?.toString() || order.user.toString();
      customerOrderCounts[uId] = (customerOrderCounts[uId] || 0) + 1;
    }

    if (timeRange === 'all' || date >= currentStart) {
      if (isValid) {
        currentOrders++;
        currentRevenue += rev;
        
        if (order.user) {
           const uId = order.user._id?.toString() || order.user.toString();
           customers.add(uId);
        }

        items.forEach(item => {
          const qty = item.quantity || 1;
          currentProductsSold += qty;
          const itemTotal = (item.price || 0) * qty;
          if (item.productId) {
            const pId = item.productId.toString();
            if (!productSales[pId]) productSales[pId] = { productName: item.name || "Unknown Product", quantity: 0, revenue: 0 };
            productSales[pId].quantity += qty;
            productSales[pId].revenue += itemTotal;
          }
          // Note: we don't have deeply populated categories here, so we will use product name as a proxy or skip true category breakdown for now, let's just do Top Products instead of deep categories if it's too complex.
        });

        // Chart Data formatting
        let dateKey;
        if (formatPeriod === 'hour') {
          dateKey = `${date.getHours()}:00`;
        } else {
          dateKey = date.toISOString().split("T")[0];
        }
        if (!trendsMap[dateKey]) trendsMap[dateKey] = { date: dateKey, revenue: 0, orders: 0 };
        trendsMap[dateKey].revenue += rev;
        trendsMap[dateKey].orders += 1;
      }
    } else if (date >= previousStart && date <= previousEnd) {
      if (isValid) {
        previousOrders++;
        previousRevenue += rev;
        items.forEach(item => {
          previousProductsSold += item.quantity || 1;
        });
      }
    }
  });

  // 4. Calculate Customer Insights
  let returningCount = 0;
  customers.forEach(uId => {
    if (customerOrderCounts[uId] > 1) returningCount++;
  });
  const returningRatio = customers.size > 0 ? (returningCount / customers.size) * 100 : 0;

  // 5. Products & Low Stock
  const totalProducts = await Product.countDocuments({ vendorId });
  // We can't easily get 'previousProducts' without historical snapshots, so we'll omit product % change or set it to 0.
  
  const rawLowStock = await Product.find({ 
    vendorId, 
    $or: [
      { stock: { $lt: 5, $gte: 0 } },
      { 'variants.quantity': { $lt: 5, $gte: 0 } }
    ]
  }).select('name stock variants').lean();

  let formattedAlerts = [];
  for (const product of rawLowStock) {
    if (product.variants && product.variants.length > 0) {
      for (const variant of product.variants) {
        if (variant.quantity < 5) {
          const sizeText = variant.size ? `Size: ${variant.size}` : '';
          const colorText = variant.color ? `Color: ${variant.color}` : '';
          const sep = sizeText && colorText ? ' · ' : '';
          const variantDesc = sizeText || colorText ? ` (${sizeText}${sep}${colorText})` : '';
          
          formattedAlerts.push({
            _id: product._id.toString() + '-' + variant.sku,
            name: `${product.name}${variantDesc}`,
            stock: variant.quantity,
          });
        }
      }
    } else if (product.stock < 5) {
      formattedAlerts.push({
        _id: product._id.toString(),
        name: product.name,
        stock: product.stock,
      });
    }
  }

  const lowStockAlerts = formattedAlerts.sort((a, b) => a.stock - b.stock).slice(0, 5);

  // 6. Recent Orders
  // Get latest 5 valid orders for the feed
  const recentOrders = allOrders
    .filter(o => processOrder(o).isValid)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 5)
    .map(o => {
      const p = processOrder(o);
      // Determine the specific status to show
      let status = o.status;
      if (o.subOrders && o.subOrders.length > 0) {
         const sub = o.subOrders.find(s => s.vendorId && s.vendorId.toString() === vendorId.toString());
         if (sub) status = sub.status;
      }
      return {
        _id: o._id,
        orderNumber: o.orderNumber,
        buyerName: o.user?.name || 'Guest',
        amount: p.rev,
        status: status,
        createdAt: o.createdAt
      };
    });

  // 7. Averages & Percentages
  const currentAvg = currentOrders > 0 ? currentRevenue / currentOrders : 0;
  const previousAvg = previousOrders > 0 ? previousRevenue / previousOrders : 0;

  const calcChange = (curr, prev) => {
    if (prev === 0 && curr > 0) return 100;
    if (prev === 0 && curr === 0) return 0;
    return ((curr - prev) / prev) * 100;
  };

  const topProducts = Object.values(productSales)
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);

  const chartData = Object.values(trendsMap).sort((a, b) => {
    if (formatPeriod === 'hour') return parseInt(a.date) - parseInt(b.date);
    return a.date.localeCompare(b.date);
  });

  res.json({
    success: true,
    data: {
      totalRevenue: currentRevenue,
      totalOrders: currentOrders,
      totalProducts: currentProductsSold,
      totalListedProducts: totalProducts,
      avgOrderValue: currentAvg,
      revenueChange: calcChange(currentRevenue, previousRevenue),
      ordersChange: calcChange(currentOrders, previousOrders),
      avgOrderChange: calcChange(currentAvg, previousAvg),
      productsChange: calcChange(currentProductsSold, previousProductsSold),
      chartData,
      topProducts,
      recentOrders,
      lowStockAlerts,
      customerInsights: {
        totalCustomers: customers.size,
        returningRatio
      }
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
    { $lookup: { from: 'reviews', localField: '_id', foreignField: 'product', as: 'reviews' } },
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
    ],
    status: { $ne: 'payment_pending' }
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
      if (sub && !["rejected_by_vendor", "cancelled", "payment_pending", "refunded", "returned"].includes(sub.status)) {
        isValid = true;
        rev = sub.subtotal || 0;
        items = sub.items || [];
      }
    } else if (order.vendorId && order.vendorId.toString() === vendorId.toString()) {
      // Legacy
      if (!["cancelled", "failed", "payment_pending", "refunded", "returned"].includes(order.status) && 
          !["cancelled", "payment_failed"].includes(order.parentStatus)) {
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