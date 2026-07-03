const expressAsyncHandler = require("express-async-handler");
const VendorSubscription = require("../models/vendorSubscriptionModel");
const subscriptionService = require("../services/subscriptionService");

/**
 * Middleware factory to require a specific feature flag
 * Example: router.get('/analytics', isVendor, requireFeature('advancedAnalytics'), controller)
 */
const requireFeature = (featureName, options = {}) => {
  return expressAsyncHandler(async (req, res, next) => {
    // If the check is conditional based on the request body (e.g. creating a featured product)
    if (options.ifBodyField) {
      const val = req.body[options.ifBodyField];
      if (val !== true && val !== "true") {
        return next(); // The feature is not being requested, let them pass
      }
    }

    // req.vendor should already be populated by isVendor auth middleware
    if (!req.vendor) {
      return res.status(401).json({ error: "Not authorized as a vendor" });
    }

    const sub = await subscriptionService.getVendorSubscription(req.vendor._id);
    if (!sub || sub.status !== "active" && sub.status !== "grace_period") {
      return res.status(403).json({ error: "Active subscription required for this feature" });
    }

    // Check if the feature flag is true
    if (!sub.features || sub.features[featureName] !== true) {
      return res.status(403).json({ 
        error: "Subscription upgrade required",
        message: `Your current plan (${sub.planSlug.toUpperCase()}) does not include: ${featureName}`,
        requiredFeature: featureName
      });
    }

    // Feature check passed
    req.vendorSubscription = sub; // Attach to req for downstream controllers
    next();
  });
};

/**
 * Middleware factory to require a minimum plan tier
 * Example: router.post('/premium', isVendor, requirePlan('business'), controller)
 */
const requirePlan = (minPlanSlug) => {
  return expressAsyncHandler(async (req, res, next) => {
    if (!req.vendor) {
      return res.status(401).json({ error: "Not authorized as a vendor" });
    }

    const sub = await subscriptionService.getVendorSubscription(req.vendor._id);
    if (!sub || sub.status !== "active" && sub.status !== "grace_period") {
      return res.status(403).json({ error: "Active subscription required" });
    }

    const TIER_ORDER = ["free", "starter", "growth", "business", "premium"];
    const vendorIdx = TIER_ORDER.indexOf(sub.planSlug);
    const minIdx = TIER_ORDER.indexOf(minPlanSlug);

    if (vendorIdx < minIdx) {
      return res.status(403).json({
        error: "Subscription upgrade required",
        message: `This action requires the ${minPlanSlug.toUpperCase()} plan or higher.`,
        currentPlan: sub.planSlug,
        requiredPlan: minPlanSlug
      });
    }

    req.vendorSubscription = sub;
    next();
  });
};

module.exports = {
  requireFeature,
  requirePlan,
};
