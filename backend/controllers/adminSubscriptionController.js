const expressAsyncHandler = require("express-async-handler");
const mongoose = require("mongoose");
const SubscriptionPlan = require("../models/subscriptionPlanModel");
const VendorSubscription = require("../models/vendorSubscriptionModel");
const SubscriptionPayment = require("../models/subscriptionPaymentModel");
const SubscriptionHistory = require("../models/subscriptionHistoryModel");
const Vendor = require("../models/vendorModel");
const subscriptionService = require("../services/subscriptionService");

// ─── CRUD Subscription Plans ─────────────────────────────────
const getAllPlans = expressAsyncHandler(async (req, res) => {
  const plans = await SubscriptionPlan.find().sort({ sortOrder: 1 });
  res.status(200).json({ success: true, plans });
});

const createPlan = expressAsyncHandler(async (req, res) => {
  const plan = await SubscriptionPlan.create(req.body);
  res.status(201).json({ success: true, plan });
});

const updatePlan = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;
  const plan = await SubscriptionPlan.findByIdAndUpdate(id, req.body, { new: true, runValidators: true });
  if (!plan) return res.status(404).json({ error: "Plan not found" });
  res.status(200).json({ success: true, plan });
});

const deletePlan = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;
  const plan = await SubscriptionPlan.findByIdAndDelete(id);
  if (!plan) return res.status(404).json({ error: "Plan not found" });
  // Downgrade all vendors on this plan to FREE
  const freePlan = await SubscriptionPlan.findOne({ slug: "free" });
  if (freePlan) {
    const affected = await VendorSubscription.updateMany(
      { plan: id },
      { plan: freePlan._id, planSlug: "free" }
    );
    console.log(`Downgraded ${affected.modifiedCount} vendors to FREE after plan deletion`);
  }
  res.status(200).json({ success: true, message: "Plan deleted" });
});

// ─── Vendor Subscription Management ─────────────────────────
const getAllVendorSubscriptions = expressAsyncHandler(async (req, res) => {
  const { status, planSlug, page = 1, limit = 50 } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (planSlug) filter.planSlug = planSlug;

  const skip = (page - 1) * limit;
  const [subscriptions, total] = await Promise.all([
    VendorSubscription.find(filter)
      .populate("vendor", "name email phoneNumber avatar status")
      .populate("plan", "name monthlyPrice rankingMultiplier")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit))
      .lean(),
    VendorSubscription.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    subscriptions,
    pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / limit) },
  });
});

const getVendorSubscriptionById = expressAsyncHandler(async (req, res) => {
  const sub = await VendorSubscription.findById(req.params.id)
    .populate("vendor", "name email phoneNumber avatar status")
    .populate("plan", "name monthlyPrice yearlyPrice rankingMultiplier");
  if (!sub) return res.status(404).json({ error: "Subscription not found" });
  res.status(200).json({ success: true, subscription: sub });
});

const adminUpdateVendorSubscription = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;
  const { planSlug, status, billingCycle, autoRenew } = req.body;

  const sub = await VendorSubscription.findById(id);
  if (!sub) return res.status(404).json({ error: "Subscription not found" });

  if (planSlug && planSlug !== sub.planSlug) {
    const plan = await SubscriptionPlan.findOne({ slug: planSlug });
    if (!plan) return res.status(400).json({ error: "Invalid plan" });
    sub.plan = plan._id;
    sub.planSlug = plan.slug;
    sub.productLimits = {
      maxProducts: plan.productLimit,
      maxSponsoredSlots: plan.maxSponsoredSlots,
    };
    sub.features = {
      sponsoredEligibility: plan.sponsoredEligibility,
      homepageVisibility: plan.homepageVisibility,
      advancedAnalytics: plan.advancedAnalytics,
      prioritySearch: plan.prioritySearch,
      dedicatedSupport: plan.dedicatedSupport,
      earlyAccess: plan.earlyAccess,
      featuredSlotGuaranteed: plan.featuredSlotGuaranteed,
      permanentSponsored: plan.permanentSponsored,
    };
    await subscriptionService.recordHistory(sub.vendor, sub._id, {
      action: "plan_updated_by_admin",
      fromPlan: { slug: sub.planSlug, name: sub.planSlug.toUpperCase() },
      toPlan: { slug: plan.slug, name: plan.name },
      fromStatus: sub.status,
      toStatus: status || sub.status,
      changedBy: "admin",
      adminId: req.admin._id,
    });
    // Update vendor model
    await Vendor.findByIdAndUpdate(sub.vendor, { "subscription.plan": plan.slug });
  }

  if (status) sub.status = status;
  if (billingCycle) sub.billingCycle = billingCycle;
  if (autoRenew !== undefined) sub.autoRenew = autoRenew;

  await sub.save();
  res.status(200).json({ success: true, subscription: sub });
});

const forceDowngrade = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;
  const sub = await VendorSubscription.findById(id);
  if (!sub) return res.status(404).json({ error: "Subscription not found" });
  await subscriptionService.handleExpiry(sub);
  res.status(200).json({ success: true, message: `Vendor ${sub.vendor} downgraded to FREE` });
});

const suspendSubscription = expressAsyncHandler(async ( req, res) => {
  const { id } = req.params;
  const sub = await VendorSubscription.findById(id);
  if (!sub) return res.status(404).json({ error: "Subscription not found" });
  sub.status = "suspended";
  await sub.save();
  await subscriptionService.recordHistory(sub.vendor, sub._id, {
    action: "suspended",
    fromStatus: "active",
    toStatus: "suspended",
    changedBy: "admin",
    adminId: req.admin._id,
  });
  res.status(200).json({ success: true, message: "Subscription suspended", subscription: sub });
});

// ─── Revenue Analytics ───────────────────────────────────────
const getRevenueAnalytics = expressAsyncHandler(async (req, res) => {
  const { startDate, endDate } = req.query;
  const start = startDate ? new Date(startDate) : new Date(new Date().setMonth(new Date().getMonth() - 1));
  const end = endDate ? new Date(endDate) : new Date();

  const [revenueByPlan, totalRevenueResult, planDistribution, recentPayments] = await Promise.all([
    SubscriptionPayment.aggregate([
      { $match: { paymentStatus: "completed", paidAt: { $gte: start, $lte: end } } },
      { $group: { _id: "$planSlug", total: { $sum: "$amount" }, count: { $sum: 1 } } },
      { $sort: { total: -1 } },
    ]),
    SubscriptionPayment.aggregate([
      { $match: { paymentStatus: "completed" } },
      { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } },
    ]),
    VendorSubscription.aggregate([
      { $group: { _id: "$planSlug", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    SubscriptionPayment.find({ paymentStatus: "completed" })
      .populate("vendor", "name email")
      .sort({ createdAt: -1 })
      .limit(20)
      .lean(),
  ]);

  const monthlyRevenue = await SubscriptionPayment.aggregate([
    { $match: { paymentStatus: "completed", paidAt: { $type: "date" } } },
    {
      $group: {
        _id: { year: { $year: "$paidAt" }, month: { $month: "$paidAt" } },
        total: { $sum: "$amount" },
        count: { $sum: 1 },
      },
    },
    { $sort: { "_id.year": -1, "_id.month": -1 } },
    { $limit: 12 },
  ]);

  res.status(200).json({
    success: true,
    analytics: {
      totalRevenue: totalRevenueResult[0]?.total || 0,
      totalTransactions: totalRevenueResult[0]?.count || 0,
      revenueByPlan,
      planDistribution,
      monthlyRevenue: monthlyRevenue.map((m) => ({
        month: `${m._id.year}-${String(m._id.month).padStart(2, "0")}`,
        total: m.total,
        count: m.count,
      })),
      recentPayments,
    },
  });
});

// ─── Subscription History Log ────────────────────────────────
const getSubscriptionHistory = expressAsyncHandler(async (req, res) => {
  const { vendorId, limit = 100 } = req.query;
  const filter = {};
  if (vendorId) filter.vendor = vendorId;
  const history = await SubscriptionHistory.find(filter)
    .populate("vendor", "name email")
    .sort({ createdAt: -1 })
    .limit(Number(limit))
    .lean();
  res.status(200).json({ success: true, history });
});

// ─── Dashboard Stats ─────────────────────────────────────────
const getSubscriptionDashboardStats = expressAsyncHandler(async (req, res) => {
  const totalActiveSubscriptions = await VendorSubscription.countDocuments({ status: "active" });
  const totalGracePeriod = await VendorSubscription.countDocuments({ status: "grace_period" });
  const totalExpired = await VendorSubscription.countDocuments({ status: "expired" });
  const vendorsOnPaidPlans = await VendorSubscription.countDocuments({
    planSlug: { $in: ["starter", "growth", "business", "premium"] },
    status: "active",
  });
  const vendorsOnFree = await VendorSubscription.countDocuments({ planSlug: "free", status: "active" });

  const revenueThisMonth = await SubscriptionPayment.aggregate([
    {
      $match: {
        paymentStatus: "completed",
        paidAt: {
          $gte: new Date(new Date().setDate(1)),
          $lte: new Date(),
        },
      },
    },
    { $group: { _id: null, total: { $sum: "$amount" } } },
  ]);

  res.status(200).json({
    success: true,
    stats: {
      totalActiveSubscriptions,
      totalGracePeriod,
      totalExpired,
      vendorsOnPaidPlans,
      vendorsOnFree,
      revenueThisMonth: revenueThisMonth[0]?.total || 0,
      totalPlans: await SubscriptionPlan.countDocuments(),
    },
  });
});

module.exports = {
  getAllPlans,
  createPlan,
  updatePlan,
  deletePlan,
  getAllVendorSubscriptions,
  getVendorSubscriptionById,
  adminUpdateVendorSubscription,
  forceDowngrade,
  suspendSubscription,
  getRevenueAnalytics,
  getSubscriptionHistory,
  getSubscriptionDashboardStats,
};
