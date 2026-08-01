/**
 * assistantController.js
 *
 * Three read-only endpoints consumed by the ABUAD Supply voice assistant.
 * Protected by requireAssistantToken (not isAdmin — no Clerk session needed).
 *
 * Aggregation logic is intentionally kept close to getAdminDashboardStats in
 * adminController.js so the numbers are consistent with the admin dashboard.
 */
const expressAsyncHandler = require("express-async-handler");
const Order = require("../models/orderModel");
const Vendor = require("../models/vendorModel");

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Build a date range { $gte } for the requested period. */
function periodToDateFilter(period) {
  const now = new Date();
  if (period === "today") {
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    return { createdAt: { $gte: start } };
  }
  if (period === "week") {
    const start = new Date(now);
    start.setDate(start.getDate() - 7);
    return { createdAt: { $gte: start } };
  }
  if (period === "month") {
    const start = new Date(now);
    start.setDate(1);
    start.setHours(0, 0, 0, 0);
    return { createdAt: { $gte: start } };
  }
  return {}; // "all" — no date filter
}

/** Base match used by the admin dashboard to exclude cancelled / failed orders. */
const VALID_ORDER_MATCH = {
  status: { $nin: ["cancelled", "failed", "payment_pending"] },
  parentStatus: { $nin: ["cancelled", "payment_failed"] },
};

// ---------------------------------------------------------------------------
// GET /api/assistant/sales-summary?period=today|week|month|all
// ---------------------------------------------------------------------------
const getSalesSummary = expressAsyncHandler(async (req, res) => {
  const period = ["today", "week", "month", "all"].includes(req.query.period)
    ? req.query.period
    : "all";

  const dateFilter = periodToDateFilter(period);

  const orders = await Order.find({
    ...VALID_ORDER_MATCH,
    ...dateFilter,
  })
    .select("totalPrice createdAt")
    .lean();

  const revenue = orders.reduce((sum, o) => sum + (o.totalPrice || 0), 0);
  const orderCount = orders.length;
  const avgOrderValue = orderCount > 0 ? revenue / orderCount : 0;

  res.json({
    period,
    revenue: Math.round(revenue * 100) / 100,
    orderCount,
    avgOrderValue: Math.round(avgOrderValue * 100) / 100,
  });
});

// ---------------------------------------------------------------------------
// GET /api/assistant/top-vendors?limit=5
// ---------------------------------------------------------------------------
const getTopVendors = expressAsyncHandler(async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit, 10) || 5, 20);

  // Mirror the exact aggregation used in getAdminDashboardStats:
  // legacy single-vendor orders (root-level vendorId, no subOrders)
  const legacyVendors = await Order.aggregate([
    {
      $match: {
        vendorId: { $exists: true, $ne: null },
        status: { $nin: ["cancelled", "failed"] },
        $or: [{ subOrders: { $exists: false } }, { subOrders: { $size: 0 } }],
      },
    },
    {
      $group: {
        _id: "$vendorId",
        totalRevenue: { $sum: "$totalPrice" },
        totalOrders: { $sum: 1 },
      },
    },
    {
      $lookup: {
        from: "vendors",
        localField: "_id",
        foreignField: "_id",
        as: "vendorInfo",
      },
    },
    { $unwind: { path: "$vendorInfo", preserveNullAndEmptyArrays: true } },
  ]);

  // multi-vendor orders via subOrders
  const subOrderVendors = await Order.aggregate([
    { $unwind: "$subOrders" },
    {
      $match: {
        "subOrders.status": { $nin: ["rejected_by_vendor", "cancelled"] },
      },
    },
    {
      $group: {
        _id: "$subOrders.vendorId",
        name: { $first: "$subOrders.vendorName" },
        totalRevenue: { $sum: "$subOrders.subtotal" },
        totalOrders: { $sum: 1 },
      },
    },
    {
      $lookup: {
        from: "vendors",
        localField: "_id",
        foreignField: "_id",
        as: "vendorInfo",
      },
    },
    { $unwind: { path: "$vendorInfo", preserveNullAndEmptyArrays: true } },
  ]);

  // Merge both result sets into a single map keyed by vendor _id
  const vendorMap = {};
  for (const v of legacyVendors) {
    if (!v._id) continue;
    const id = v._id.toString();
    vendorMap[id] = {
      id,
      name:
        v.vendorInfo?.storeName ||
        v.vendorInfo?.name ||
        "Unknown Vendor",
      revenue: v.totalRevenue || 0,
      orders: v.totalOrders || 0,
    };
  }
  for (const v of subOrderVendors) {
    if (!v._id) continue;
    const id = v._id.toString();
    const realName =
      v.vendorInfo?.storeName || v.vendorInfo?.name || v.name || "Unknown Vendor";
    if (vendorMap[id]) {
      vendorMap[id].revenue += v.totalRevenue || 0;
      vendorMap[id].orders += v.totalOrders || 0;
    } else {
      vendorMap[id] = {
        id,
        name: realName === "Vendor" ? "Unknown Vendor" : realName,
        revenue: v.totalRevenue || 0,
        orders: v.totalOrders || 0,
      };
    }
  }

  const topVendors = Object.values(vendorMap)
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, limit);

  res.json({ vendors: topVendors });
});

// ---------------------------------------------------------------------------
// GET /api/assistant/recent-orders?status=pending&limit=10
// ---------------------------------------------------------------------------
const getRecentOrders = expressAsyncHandler(async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit, 10) || 10, 50);
  const statusParam = req.query.status;

  const filter = {};
  if (statusParam) {
    filter.$or = [
      { status: statusParam },
      { parentStatus: statusParam },
    ];
  }

  const orders = await Order.find(filter)
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate("user", "name email")
    .select(
      "orderNumber status parentStatus totalPrice createdAt paymentStatus user"
    )
    .lean();

  const mapped = orders.map((o) => ({
    id: o._id,
    orderNumber: o.orderNumber || o._id.toString().slice(-6).toUpperCase(),
    status: o.status || o.parentStatus,
    totalPrice: o.totalPrice,
    paymentStatus: o.paymentStatus,
    createdAt: o.createdAt,
    customerName: o.user?.name || "Guest",
  }));

  res.json({ orders: mapped, count: mapped.length });
});

module.exports = { getSalesSummary, getTopVendors, getRecentOrders };
