/**
 * Subscription Service
 *
 * Central business logic for the tiered subscription system.
 * All tier-specific decisions (limits, features, multipliers) flow through here.
 */

const mongoose = require("mongoose");
const SubscriptionPlan = require("../models/subscriptionPlanModel");
const VendorSubscription = require("../models/vendorSubscriptionModel");
const SubscriptionPayment = require("../models/subscriptionPaymentModel");
const SubscriptionHistory = require("../models/subscriptionHistoryModel");
const badgeService = require("./badgeService");
const { sendSubscriptionPaymentEmails } = require("../utils/vendorEmailHelper");
const Product = require("../models/productModel");
const Vendor = require("../models/vendorModel");

const TIER_MULTIPLIERS = {
  free: 1.0,
  starter: 1.2,
  growth: 1.5,
  business: 2.0,
  premium: 3.0,
};

const TIER_ORDER = ["free", "starter", "growth", "business", "premium"];

class SubscriptionService {
  // ─── Plan Lookup ─────────────────────────────────────────────
  async getPlan(slug) {
    return SubscriptionPlan.findOne({ slug, isActive: true }).lean();
  }

  async getAllPlans() {
    return SubscriptionPlan.find({ isActive: true }).sort({ sortOrder: 1 }).lean();
  }

  async getPlanById(id) {
    return SubscriptionPlan.findById(id).lean();
  }

  // ─── Vendor Subscription ────────────────────────────────────
  async getVendorSubscription(vendorId) {
    return VendorSubscription.findOne({ vendor: vendorId })
      .populate("plan")
      .lean();
  }

  /**
   * Create or get the FREE subscription for a vendor (called on vendor approval)
   */
  async ensureFreeSubscription(vendorId) {
    let sub = await VendorSubscription.findOne({ vendor: vendorId });
    if (sub) return sub;

    const freePlan = await SubscriptionPlan.findOne({ slug: "free" });
    if (!freePlan) throw new Error("FREE plan not found in DB");

    sub = await VendorSubscription.create({
      vendor: vendorId,
      plan: freePlan._id,
      planSlug: "free",
      status: "active",
      startDate: new Date(),
      expiresAt: null, // free never expires
      autoRenew: false,
      productLimits: {
        maxProducts: freePlan.productLimit,
        maxSponsoredSlots: freePlan.maxSponsoredSlots,
      },
      features: {
        sponsoredEligibility: freePlan.sponsoredEligibility,
        homepageVisibility: freePlan.homepageVisibility,
        advancedAnalytics: freePlan.advancedAnalytics,
        prioritySearch: freePlan.prioritySearch,
        dedicatedSupport: freePlan.dedicatedSupport,
        earlyAccess: freePlan.earlyAccess,
        featuredSlotGuaranteed: freePlan.featuredSlotGuaranteed,
        permanentSponsored: freePlan.permanentSponsored,
      },
    });

    await this.recordHistory(vendorId, sub._id, {
      action: "created",
      toPlan: { slug: "free", name: "FREE" },
      toStatus: "active",
      changedBy: "system",
      reason: "Vendor approved — free plan assigned",
    });

    // Update vendor model
    await Vendor.findByIdAndUpdate(vendorId, {
      "subscription.status": "active",
      "subscription.plan": "free",
      "subscription.expiresAt": null,
      promoCredits: freePlan.promoCredits || 0,
    });

    return sub;
  }

  /**
   * Calculate price based on plan and billing cycle
   */
  calculatePrice(plan, billingCycle) {
    if (billingCycle === "yearly") {
      // 2 months free discount: yearlyPrice already accounts for this
      return plan.yearlyPrice;
    }
    return plan.monthlyPrice;
  }

  /**
   * Initiate a new subscription or upgrade/renewal via Paystack
   */
  async initiatePayment(vendor, plan, billingCycle, cycleType) {
    const VendorSubscription = require("../models/vendorSubscriptionModel");
    const axios = require("axios");

    let vendorSub = await VendorSubscription.findOne({ vendor: vendor._id });

    const amountKobo = Number(this.calculatePrice(plan, billingCycle));
    if (!Number.isSafeInteger(amountKobo) || amountKobo <= 0) {
      throw new Error("Invalid payable subscription amount (kobo)");
    }

    const metadata = {
      vendorId: vendor._id.toString(),
      type: "subscription",
      planSlug: plan.slug,
      billingCycle,
      cycle: cycleType, // "new" | "renewal" | "upgrade" | "downgrade"
      subscriptionId: vendorSub?._id?.toString() || "",
    };

    const response = await axios.post(
      "https://api.paystack.co/transaction/initialize",
      {
        email: vendor.email,
        amount: amountKobo,
        metadata,
        callback_url: `${process.env.BACKEND_URL || "http://localhost:8000"}/api/subscriptions/callback`,
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
          "Content-Type": "application/json",
        },
        timeout: 15000,
      }
    );

    return {
      paymentUrl: response.data.data.authorization_url,
      reference: response.data.data.reference,
      amount: amountKobo,
    };
  }

  /**
   * Verify Paystack payment and activate/upgrade subscription
   */
  async verifyAndActivate(reference) {
    const axios = require("axios");

    const response = await axios.get(
      `https://api.paystack.co/transaction/verify/${reference}`,
      {
        headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` },
      }
    );

    const paymentData = response.data.data;
    if (paymentData.status !== "success") {
      throw new Error("Payment verification failed");
    }
    if (paymentData.currency !== "NGN") {
      throw new Error("Invalid currency");
    }

    const { vendorId, planSlug, billingCycle, cycle, subscriptionId } = paymentData.metadata || {};
    const vendor = await Vendor.findById(vendorId);
    if (!vendor) throw new Error("Vendor not found");

    const plan = await SubscriptionPlan.findOne({ slug: planSlug });
    if (!plan) throw new Error("Plan not found");

    const expectedKobo = Number(this.calculatePrice(plan, billingCycle));
    const amount = Number(paymentData.amount); // integer kobo
    if (expectedKobo > 0 && amount < expectedKobo) {
      throw new Error(`Underpayment: expected ${expectedKobo} kobo, got ${amount} kobo`);
    }

    // Check / insert SubscriptionPayment BEFORE extending expiresAt to prevent replay extension
    const existingPayment = await SubscriptionPayment.findOne({ paystackReference: reference }).lean();
    if (existingPayment) {
      const existingSub = await VendorSubscription.findById(existingPayment.subscription).lean();
      return { vendorSub: existingSub, payment: existingPayment };
    }

    // Find or create VendorSubscription
    let vendorSub = subscriptionId
      ? await VendorSubscription.findById(subscriptionId)
      : await VendorSubscription.findOne({ vendor: vendorId });

    const previousPlanSlug = vendorSub?.planSlug || "free";
    const previousPlanName = vendorSub?.plan?.name || "FREE";

    const now = new Date();
    const isYearly = billingCycle === "yearly";
    const daysToAdd = isYearly ? 365 : 30;

    let expiresAt;
    if (cycle === "new" || cycle === "upgrade") {
      expiresAt = new Date(now);
      expiresAt.setDate(expiresAt.getDate() + daysToAdd);
    } else {
      expiresAt = vendorSub?.expiresAt && vendorSub.expiresAt > now
        ? new Date(vendorSub.expiresAt)
        : new Date(now);
      expiresAt.setDate(expiresAt.getDate() + daysToAdd);
    }

    const subData = {
      vendor: vendorId,
      plan: plan._id,
      planSlug: plan.slug,
      status: "active",
      billingCycle,
      startDate: vendorSub?.startDate || now,
      expiresAt,
      autoRenew: true,
      lastPaymentReference: reference,
      lastPaymentDate: now,
      productLimits: {
        maxProducts: plan.productLimit,
        maxSponsoredSlots: plan.maxSponsoredSlots,
      },
      features: {
        sponsoredEligibility: plan.sponsoredEligibility,
        homepageVisibility: plan.homepageVisibility,
        advancedAnalytics: plan.advancedAnalytics,
        prioritySearch: plan.prioritySearch,
        dedicatedSupport: plan.dedicatedSupport,
        earlyAccess: plan.earlyAccess,
        featuredSlotGuaranteed: plan.featuredSlotGuaranteed,
        permanentSponsored: plan.permanentSponsored,
      },
      gracePeriodEndsAt: null,
      cancelledAt: null,
    };

    const tempSubId = vendorSub?._id || new mongoose.Types.ObjectId();
    // Persist payment FIRST with unique paystackReference lock
    const payment = await SubscriptionPayment.create({
      _id: new mongoose.Types.ObjectId(),
      vendor: vendorId,
      subscription: tempSubId,
      plan: plan._id,
      planSlug: plan.slug,
      billingCycle,
      amount,
      currency: paymentData.currency || "NGN",
      paystackReference: reference,
      paymentStatus: "completed",
      paystackResponse: paymentData,
      metadata: {
        vendorEmail: vendor.email,
        vendorName: vendor.name,
        paymentCycle: cycle,
        previousPlan: previousPlanSlug,
        newPlan: plan.slug,
      },
      paidAt: now,
      periodStart: now,
      periodEnd: expiresAt,
      cycle,
      paystackData: paymentData,
    });

    if (vendorSub) {
      vendorSub.previousPlan = {
        slug: previousPlanSlug,
        name: previousPlanName,
      };
      Object.assign(vendorSub, subData);
      await vendorSub.save();
    } else {
      vendorSub = await VendorSubscription.create({ _id: tempSubId, ...subData });
    }

    // Generate invoice number
    payment.invoiceNumber = `SUB-INV-${payment._id.toString().slice(-8).toUpperCase()}`;
    await payment.save();

    // Record history
    const actionMap = {
      new: "activated",
      renewal: "renewed",
      upgrade: "upgraded",
      downgrade: "downgraded",
    };

    await this.recordHistory(vendorId, vendorSub._id, {
      action: actionMap[cycle] || "activated",
      fromPlan: { slug: previousPlanSlug, name: previousPlanName },
      toPlan: { slug: plan.slug, name: plan.name },
      fromStatus: vendorSub?.status || "inactive",
      toStatus: "active",
      billingCycle,
      amount,
      paystackReference: reference,
      changedBy: "vendor",
    });

    // Update vendor model subscription field
    await Vendor.findByIdAndUpdate(vendorId, {
      "subscription.status": "active",
      "subscription.plan": plan.slug,
      "subscription.startDate": vendorSub.startDate,
      "subscription.expiresAt": expiresAt,
      promoCredits: plan.promoCredits || 0, // Reset and grant new credits for the cycle
    });

    // If upgrade, update existing sponsored products' boost
    if (cycle === "upgrade" && plan.sponsoredBoost > 0) {
      await Product.updateMany(
        { vendorId, isSponsored: true },
        { $set: { sponsorshipPackage: "silver" } }
      );
    }

    // Phase 4.2 - Automatic Badge Trigger
    await badgeService.refreshVendorBadges(vendorId);

    // --- NEW: Send Vendor Subscription Payment Emails ---
    await sendSubscriptionPaymentEmails(vendor.email, vendor.name, plan.name, amount).catch(err => console.error(err));

    return { vendorSub: vendorSub.toObject(), payment: payment.toObject() };
  }

  /**
   * Handle payment failure — vendor enters grace period
   */
  async handlePaymentFailure(paystackReference) {
    const SubscriptionPayment = require("../models/subscriptionPaymentModel");

    const payment = await SubscriptionPayment.findOne({ paystackReference });
    if (!payment) throw new Error("Payment not found");

    payment.paymentStatus = "failed";
    await payment.save();

    const vendorSub = await VendorSubscription.findById(payment.subscription);
    if (!vendorSub) throw new Error("Subscription not found");

    // 7-day grace period
    const graceEnd = new Date();
    graceEnd.setDate(graceEnd.getDate() + 7);

    vendorSub.status = "grace_period";
    vendorSub.gracePeriodEndsAt = graceEnd;
    await vendorSub.save();

    await Vendor.findByIdAndUpdate(vendorSub.vendor, {
      "subscription.status": "grace_period",
      "subscription.expiresAt": graceEnd,
    });

    await this.recordHistory(vendorSub.vendor, vendorSub._id, {
      action: "payment_failed",
      toStatus: "grace_period",
      amount: payment.amount,
      paystackReference,
      changedBy: "system",
      reason: "Payment failed — grace period until " + graceEnd.toISOString(),
    });

    return vendorSub;
  }

  /**
   * Schedule a downgrade (applied at period end)
   */
  async scheduleDowngrade(vendorId, targetPlanSlug) {
    const vendorSub = await VendorSubscription.findOne({ vendor: vendorId });
    if (!vendorSub) throw new Error("No active subscription");

    const targetPlan = await SubscriptionPlan.findOne({ slug: targetPlanSlug });
    if (!targetPlan) throw new Error("Target plan not found");

    vendorSub.downgradeScheduled = {
      toPlan: targetPlanSlug,
      atDate: vendorSub.expiresAt,
    };
    await vendorSub.save();

    await this.recordHistory(vendorId, vendorSub._id, {
      action: "downgrade_scheduled",
      fromPlan: { slug: vendorSub.planSlug, name: vendorSub.planSlug },
      toPlan: { slug: targetPlanSlug, name: targetPlan.name },
      changedBy: "vendor",
      reason: `Scheduled downgrade at period end (${vendorSub.expiresAt.toISOString()})`,
    });

    return vendorSub;
  }

  /**
   * Cancel auto-renewal
   */
  async cancelSubscription(vendorId) {
    const vendorSub = await VendorSubscription.findOne({ vendor: vendorId });
    if (!vendorSub) throw new Error("No active subscription");

    vendorSub.autoRenew = false;
    vendorSub.cancelledAt = new Date();
    await vendorSub.save();

    await this.recordHistory(vendorId, vendorSub._id, {
      action: "cancelled",
      fromPlan: { slug: vendorSub.planSlug, name: vendorSub.planSlug },
      toStatus: "cancelled",
      changedBy: "vendor",
      reason: "Vendor cancelled auto-renewal",
    });

    return vendorSub;
  }

  /**
   * Apply downgrade — used by cron or admin
   */
  async applyDowngrade(vendorSub) {
    const targetSlug = vendorSub.downgradeScheduled?.toPlan;
    if (!targetSlug) return;

    const plan = await SubscriptionPlan.findOne({ slug: targetSlug });
    if (!plan) throw new Error("Target plan not found");

    const previousSlug = vendorSub.planSlug;
    const previousName = previousSlug.toUpperCase();

    vendorSub.plan = plan._id;
    vendorSub.planSlug = plan.slug;
    vendorSub.downgradeScheduled = null;
    vendorSub.productLimits = {
      maxProducts: plan.productLimit,
      maxSponsoredSlots: plan.maxSponsoredSlots,
    };
    vendorSub.features = {
      sponsoredEligibility: plan.sponsoredEligibility,
      homepageVisibility: plan.homepageVisibility,
      advancedAnalytics: plan.advancedAnalytics,
      prioritySearch: plan.prioritySearch,
      dedicatedSupport: plan.dedicatedSupport,
      earlyAccess: plan.earlyAccess,
      featuredSlotGuaranteed: plan.featuredSlotGuaranteed,
      permanentSponsored: plan.permanentSponsored,
    };
    await vendorSub.save();

    await this.recordHistory(vendorSub.vendor, vendorSub._id, {
      action: "downgrade_applied",
      fromPlan: { slug: previousSlug, name: previousName },
      toPlan: { slug: plan.slug, name: plan.name },
      fromStatus: vendorSub.status,
      toStatus: "active",
      changedBy: "system",
      reason: "Scheduled downgrade applied",
    });

    // If vendor exceeds new product limit, deactivate excess products
    if (plan.productLimit > 0) {
      const productCount = await Product.countDocuments({ vendorId: vendorSub.vendor, isActive: true });
      if (productCount > plan.productLimit) {
        const excess = await Product.find({ vendorId: vendorSub.vendor, isActive: true })
          .sort({ totalSales: 1, createdAt: -1 }) // deactivate worst performers first
          .limit(productCount - plan.productLimit);
        const excessIds = excess.map((p) => p._id);
        await Product.updateMany(
          { _id: { $in: excessIds } },
          { isActive: false, isApproved: false }
        );
      }
    }

    // Update vendor model
    await Vendor.findByIdAndUpdate(vendorSub.vendor, {
      "subscription.plan": plan.slug,
    });

    // Phase 4.2 - Automatic Badge Trigger
    await badgeService.refreshVendorBadges(vendorSub.vendor);
  }

  /**
   * Handle subscription expiry — downgrade to FREE
   */
  async handleExpiry(vendorSub) {
    const freePlan = await SubscriptionPlan.findOne({ slug: "free" });
    if (!freePlan) throw new Error("FREE plan not found");

    const previousSlug = vendorSub.planSlug;

    vendorSub.plan = freePlan._id;
    vendorSub.planSlug = "free";
    vendorSub.status = "active"; // free is always "active"
    vendorSub.expiresAt = null;
    vendorSub.autoRenew = false;
    vendorSub.gracePeriodEndsAt = null;
    vendorSub.productLimits = {
      maxProducts: freePlan.productLimit,
      maxSponsoredSlots: 0,
    };
    vendorSub.features = {
      sponsoredEligibility: false,
      homepageVisibility: false,
      advancedAnalytics: false,
      prioritySearch: false,
      dedicatedSupport: false,
      earlyAccess: false,
      featuredSlotGuaranteed: false,
      permanentSponsored: false,
    };
    vendorSub.previousPlan = {
      slug: previousSlug,
      name: previousSlug.toUpperCase(),
    };
    await vendorSub.save();

    await this.recordHistory(vendorSub.vendor, vendorSub._id, {
      action: "auto_downgraded_free",
      fromPlan: { slug: previousSlug, name: previousSlug.toUpperCase() },
      toPlan: { slug: "free", name: "FREE" },
      fromStatus: "expired",
      toStatus: "active",
      changedBy: "system",
      reason: "Subscription expired — auto-downgraded to FREE",
    });

    // Deactivate sponsored products
    await Product.updateMany(
      { vendorId: vendorSub.vendor, isSponsored: true },
      { isSponsored: false, sponsorshipPackage: "none" }
    );

    // Enforce product limit
    if (freePlan.productLimit > 0) {
      const productCount = await Product.countDocuments({ vendorId: vendorSub.vendor, isActive: true });
      if (productCount > freePlan.productLimit) {
        const excess = await Product.find({ vendorId: vendorSub.vendor, isActive: true })
          .sort({ totalSales: 1, createdAt: -1 })
          .limit(productCount - freePlan.productLimit);
        const excessIds = excess.map((p) => p._id);
        await Product.updateMany(
          { _id: { $in: excessIds } },
          { isActive: false, isApproved: false }
        );
      }
    }

    // Update vendor model
    await Vendor.findByIdAndUpdate(vendorSub.vendor, {
      "subscription.status": "active",
      "subscription.plan": "free",
      "subscription.expiresAt": null,
    });
  }

  /**
   * Handle grace period expiry — auto-downgrade to FREE
   */
  async handleGracePeriodEnd(vendorSub) {
    vendorSub.status = "expired";
    await vendorSub.save();

    await this.recordHistory(vendorSub.vendor, vendorSub._id, {
      action: "grace_period_ended",
      fromStatus: "grace_period",
      toStatus: "expired",
      changedBy: "system",
    });

    await this.handleExpiry(vendorSub);
  }

  /**
   * Get vendor's subscription ranking multiplier
   */
  getRankingMultiplier(planSlug) {
    return TIER_MULTIPLIERS[planSlug] || 1.0;
  }

  /**
   * Get sponsored boost value for a plan
   */
  getSponsoredBoost(planSlug) {
    const boosts = {
      free: 0,
      starter: 10,
      growth: 25,
      business: 50,
      premium: 100,
    };
    return boosts[planSlug] || 0;
  }

  // ─── Dashboard Integration ──────────────────────────────────────────
  async getVendorDashboardDetails(vendorId) {
    const sub = await VendorSubscription.findOne({ vendor: vendorId }).populate('plan').lean();
    if (!sub) return null;

    // Remaining product limit
    const limit = sub.productLimits?.maxProducts;
    let remainingProductLimit = "unlimited";
    if (limit !== -1) {
      const currentProducts = await Product.countDocuments({ vendorId, isActive: true });
      remainingProductLimit = Math.max(0, limit - currentProducts);
    }

    // Remaining sponsored slots
    const sponsoredLimit = sub.productLimits?.maxSponsoredSlots || 0;
    let remainingSponsoredSlots = 0;
    if (sponsoredLimit > 0) {
      const activeSponsored = await Product.countDocuments({ 
        vendorId, 
        isSponsored: true,
        isActive: true 
      });
      remainingSponsoredSlots = Math.max(0, sponsoredLimit - activeSponsored);
    }

    return {
      status: sub.status,
      plan: sub.planSlug,
      expiry: sub.expiresAt,
      productLimit: {
        max: limit === -1 ? "unlimited" : limit,
        remaining: remainingProductLimit
      },
      sponsoredSlots: {
        max: sponsoredLimit,
        remaining: remainingSponsoredSlots
      },
      features: sub.features,
      rankingMultiplier: this.getRankingMultiplier(sub.planSlug),
      homepageVisibility: sub.features?.homepageVisibility || false,
      analyticsAvailability: sub.features?.advancedAnalytics || false
    };
  }

  /**
   * Check if vendor can create more products
   */
  async canCreateProduct(vendorId) {
    const sub = await VendorSubscription.findOne({ vendor: vendorId });
    if (!sub) return { allowed: false, reason: "No subscription found" };
    if (sub.status !== "active" && sub.status !== "grace_period")
      return { allowed: false, reason: "Subscription not active" };
    const limit = sub.productLimits?.maxProducts;
    if (limit === -1) return { allowed: true }; // unlimited
    const count = await Product.countDocuments({ vendorId, isActive: true });
    if (count >= limit)
      return { allowed: false, reason: `Product limit reached (${limit})` };
    return { allowed: true };
  }

  /**
   * Check if vendor can sponsor more products
   */
  async canSponsorProduct(vendorId) {
    const sub = await VendorSubscription.findOne({ vendor: vendorId }).populate("plan");
    if (!sub) return { allowed: false, reason: "No subscription found" };

    if (sub.status !== "active" && sub.status !== "grace_period")
      return { allowed: false, reason: "Subscription not active" };

    if (!sub.features?.sponsoredEligibility) {
      return { allowed: false, reason: "Your subscription plan does not support sponsored products." };
    }

    const limit = sub.productLimits?.maxSponsoredSlots || 0;
    if (limit === -1) return { allowed: true }; // unlimited

    const count = await Product.countDocuments({ vendorId, isSponsored: true });
    if (count >= limit)
      return { allowed: false, reason: `Sponsored product limit reached (${limit}). Upgrade your plan to sponsor more.` };

    return { allowed: true, isPermanent: sub.features?.permanentSponsored || false };
  }

  /**
   * Record history entry
   */
  async recordHistory(vendorId, subscriptionId, data) {
    try {
      await SubscriptionHistory.create({
        vendor: vendorId,
        subscription: subscriptionId,
        ...data,
      });
    } catch (err) {
      console.error("Failed to record subscription history:", err.message);
    }
  }
}

module.exports = new SubscriptionService();
