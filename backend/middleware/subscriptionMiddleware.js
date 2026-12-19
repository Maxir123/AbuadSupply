const expressAsyncHandler = require('express-async-handler');
const subscriptionService = require('../services/subscriptionService');

const PLAN_HIERARCHY = {
  free: 0,
  starter: 1,
  growth: 2,
  business: 3,
  premium: 4,
};

/**
 * Enforce subscription feature gate.
 * Spec §15: Zero dev bypasses — feature checks run consistently in all environments.
 */
const requireFeature = (featureName, options = {}) => {
  return expressAsyncHandler(async (req, res, next) => {
    if (options.ifBodyField) {
      const val = req.body[options.ifBodyField];
      if (val !== true && val !== 'true') {
        return next();
      }
    }

    if (!req.vendor) {
      return res.status(401).json({
        success: false,
        error: 'Not authorized as a vendor',
        code: 'AUTH_REQUIRED',
      });
    }

    const sub = await subscriptionService.getVendorSubscription(req.vendor._id);
    if (!sub || !['active', 'grace_period'].includes(sub.status)) {
      return res.status(403).json({
        success: false,
        error: `Active subscription required to use feature: ${featureName}`,
        code: 'SUBSCRIPTION_REQUIRED',
      });
    }

    const featureEnabled = Boolean(sub.features?.[featureName] || sub.plan?.[featureName]);
    if (!featureEnabled) {
      return res.status(403).json({
        success: false,
        error: `Your current plan (${sub.planSlug}) does not include "${featureName}". Please upgrade.`,
        code: 'FEATURE_UPGRADE_REQUIRED',
      });
    }

    req.vendorSubscription = sub;
    return next();
  });
};

/**
 * Enforce minimum subscription plan tier.
 */
const requirePlan = (minPlanSlug) => {
  return expressAsyncHandler(async (req, res, next) => {
    if (!req.vendor) {
      return res.status(401).json({
        success: false,
        error: 'Not authorized as a vendor',
        code: 'AUTH_REQUIRED',
      });
    }

    const sub = await subscriptionService.getVendorSubscription(req.vendor._id);
    if (!sub || !['active', 'grace_period'].includes(sub.status)) {
      return res.status(403).json({
        success: false,
        error: `An active ${minPlanSlug} plan or higher is required.`,
        code: 'SUBSCRIPTION_REQUIRED',
      });
    }

    const currentRank = PLAN_HIERARCHY[String(sub.planSlug || 'free').toLowerCase()] ?? 0;
    const requiredRank = PLAN_HIERARCHY[String(minPlanSlug || 'free').toLowerCase()] ?? 0;

    if (currentRank < requiredRank) {
      return res.status(403).json({
        success: false,
        error: `Plan "${minPlanSlug}" or higher required (current: "${sub.planSlug}").`,
        code: 'PLAN_UPGRADE_REQUIRED',
      });
    }

    req.vendorSubscription = sub;
    return next();
  });
};

module.exports = {
  requireFeature,
  requirePlan,
  PLAN_HIERARCHY,
};
