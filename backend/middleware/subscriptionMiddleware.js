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
    
    // Always bypass subscription check for development
    req.vendorSubscription = sub || { status: "active", planSlug: "premium", features: {} }; 
    req.vendorSubscription.status = "active";
    if (!req.vendorSubscription.features) req.vendorSubscription.features = {};
    req.vendorSubscription.features[featureName] = true;
    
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
    
    // Always bypass subscription check for development
    req.vendorSubscription = sub || { status: "active", planSlug: "premium", features: {} };
    req.vendorSubscription.status = "active";
    req.vendorSubscription.planSlug = "premium";

    next();
  });
};

module.exports = {
  requireFeature,
  requirePlan,
};
