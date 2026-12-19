const expressAsyncHandler = require("express-async-handler");
const Vendor = require("../models/vendorModel");
const Product = require("../models/productModel");
const SubscriptionPlan = require("../models/subscriptionPlanModel");
const VendorSubscription = require("../models/vendorSubscriptionModel");
const SubscriptionPayment = require("../models/subscriptionPaymentModel");
const SubscriptionHistory = require("../models/subscriptionHistoryModel");
const subscriptionService = require("../services/subscriptionService");
const VendorNotification = require("../models/vendorNotificationModel");

// ─── Initialize Subscription System (seed plans) ────────────
const initPlans = expressAsyncHandler(async (req, res) => {
  const existing = await SubscriptionPlan.countDocuments();
  if (existing > 0) {
    return res.status(400).json({ message: "Plans already exist. Use admin API to modify." });
  }
  const plans = SubscriptionPlan.getDefaultPlans();
  await SubscriptionPlan.insertMany(plans);
  res.status(201).json({ success: true, message: "Subscription plans seeded", count: plans.length });
});

// ─── Get All Plans ───────────────────────────────────────────
const getPlans = expressAsyncHandler(async (req, res) => {
  const plans = await subscriptionService.getAllPlans();
  res.status(200).json({ success: true, plans });
});

// ─── Get Single Plan ─────────────────────────────────────────
const getPlan = expressAsyncHandler(async (req, res) => {
  const plan = await subscriptionService.getPlan(req.params.slug);
  if (!plan) return res.status(404).json({ error: "Plan not found" });
  res.status(200).json({ success: true, plan });
});

// ─── Get Vendor's Current Subscription ───────────────────────
const getMySubscription = expressAsyncHandler(async (req, res) => {
  const vendorId = req.vendor._id;
  const sub = await subscriptionService.getVendorSubscription(vendorId);
  if (!sub) {
    return res.json({ success: true, subscription: null, plan: null });
  }
  const plan = await subscriptionService.getPlan(sub.planSlug);
  res.json({ success: true, subscription: sub, plan });
});

// ─── Initiate Subscription Payment (new / upgrade / renewal) ─
const initiatePayment = expressAsyncHandler(async (req, res) => {
  const vendor = req.vendor;
  const { planSlug, billingCycle } = req.body;

  if (!planSlug || !billingCycle) {
    return res.status(400).json({ error: "planSlug and billingCycle are required" });
  }
  if (!["monthly", "yearly"].includes(billingCycle)) {
    return res.status(400).json({ error: "billingCycle must be 'monthly' or 'yearly'" });
  }

  const plan = await subscriptionService.getPlan(planSlug);
  if (!plan || !plan.isActive) {
    return res.status(400).json({ error: "Invalid or inactive plan" });
  }
  if (plan.slug === "free" || Number(plan.monthlyPrice) <= 0) {
    return res.status(400).json({ error: "Cannot initiate Paystack checkout for a free plan" });
  }

  // Determine cycle type
  const existingSub = await VendorSubscription.findOne({ vendor: vendor._id });
  let cycleType = "new";
  if (existingSub) {
    if (existingSub.status === "active" || existingSub.status === "grace_period") {
      const currentIdx = ["free", "starter", "growth", "business", "premium"].indexOf(existingSub.planSlug);
      const targetIdx = ["free", "starter", "growth", "business", "premium"].indexOf(planSlug);
      cycleType = targetIdx > currentIdx ? "upgrade" : "downgrade";
    } else {
      cycleType = "renewal";
    }
  }

  const result = await subscriptionService.initiatePayment(vendor, plan, billingCycle, cycleType);
  res.status(200).json({
    success: true,
    paymentUrl: result.paymentUrl,
    reference: result.reference,
    amount: result.amount,
    plan: plan.slug,
    billingCycle,
  });
});

// ─── Paystack Callback ───────────────────────────────────────
const paymentCallback = expressAsyncHandler(async (req, res) => {
  const { reference } = req.query;
  if (!reference) {
    return res.redirect(`${process.env.FRONTEND_URL || "http://localhost:3000"}/vendor/subscription?status=failed&message=Missing+reference`);
  }

  try {
    const result = await subscriptionService.verifyAndActivate(reference);
    
    // Create notification
    await VendorNotification.create({
      vendor: result.vendorSub.vendor,
      type: "subscription_activated",
      message: `✅ Subscription activated: ${result.vendorSub.planSlug.toUpperCase()} plan. Valid until ${new Date(result.vendorSub.expiresAt).toDateString()}.`,
    });

    return res.redirect(
      `${process.env.FRONTEND_URL || "http://localhost:3000"}/vendor/subscription?status=success&plan=${result.vendorSub.planSlug}&expires=${result.vendorSub.expiresAt}`
    );
  } catch (error) {
    console.error("Subscription callback error:", error);
    return res.redirect(
      `${process.env.FRONTEND_URL || "http://localhost:3000"}/vendor/subscription?status=failed&message=${encodeURIComponent(error.message)}`
    );
  }
});

// ─── Paystack Webhook ────────────────────────────────────────
const webhook = expressAsyncHandler(async (req, res) => {
  const { verifyPaystackHmac } = require("../utils/security");
  const WebhookEvent = require("../models/webhookEventModel");

  if (!verifyPaystackHmac(req)) {
    return res.status(401).send("Invalid signature");
  }

  const event = req.body;
  const reference = event?.data?.reference;
  const eventId = `paystack:${event?.event || "unknown"}:${reference || event?.data?.id || ""}`;

  if (reference || event?.data?.id) {
    const existing = await WebhookEvent.findOneAndUpdate(
      { provider: "paystack", eventId },
      {
        $setOnInsert: {
          provider: "paystack",
          eventId,
          eventType: event?.event || "unknown",
          status: "processed",
        },
      },
      { upsert: true, new: false }
    );
    if (existing) {
      return res.status(200).json({ received: true, duplicate: true });
    }
  }

  if (event?.event === "charge.success") {
    const { status, currency } = event.data || {};
    if (currency && currency !== "NGN") {
      return res.sendStatus(200);
    }
    if (status === "success" && reference) {
      try {
        await subscriptionService.verifyAndActivate(reference);
      } catch (err) {
        console.error("Webhook subscription activation error:", err.message);
        await subscriptionService.handlePaymentFailure(reference).catch(() => {});
      }
    } else if (reference) {
      await subscriptionService.handlePaymentFailure(reference).catch(() => {});
    }
  }

  res.sendStatus(200);
});

// ─── Schedule Downgrade ──────────────────────────────────────
const scheduleDowngrade = expressAsyncHandler(async (req, res) => {
  const vendorId = req.vendor._id;
  const { targetPlanSlug } = req.body;
  if (!targetPlanSlug) return res.status(400).json({ error: "targetPlanSlug required" });

  const sub = await subscriptionService.scheduleDowngrade(vendorId, targetPlanSlug);
  res.json({ success: true, message: `Downgrade to ${targetPlanSlug} scheduled at period end`, subscription: sub });
});

// ─── Cancel Auto-Renewal ─────────────────────────────────────
const cancelSubscription = expressAsyncHandler(async (req, res) => {
  const vendorId = req.vendor._id;
  const sub = await subscriptionService.cancelSubscription(vendorId);
  res.json({ success: true, message: "Auto-renewal cancelled", subscription: sub });
});

// ─── Payment History ─────────────────────────────────────────
const getPaymentHistory = expressAsyncHandler(async (req, res) => {
  const vendorId = req.vendor._id;
  const payments = await SubscriptionPayment.find({ vendor: vendorId })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();
  res.json({ success: true, payments });
});

// ─── Subscription History ────────────────────────────────────
const getSubscriptionHistory = expressAsyncHandler(async (req, res) => {
  const vendorId = req.vendor._id;
  const history = await SubscriptionHistory.find({ vendor: vendorId })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();
  res.json({ success: true, history });
});

module.exports = {
  initPlans,
  getPlans,
  getPlan,
  getMySubscription,
  initiatePayment,
  paymentCallback,
  webhook,
  scheduleDowngrade,
  cancelSubscription,
  getPaymentHistory,
  getSubscriptionHistory,
};
