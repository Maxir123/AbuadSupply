/**
 * Badge Management Service (Phase 2)
 *
 * The single authority for computing, assigning, and removing dynamic product
 * badges. All badge logic lives here — no other service or controller should
 * independently mutate the badges[] array.
 *
 * Known badge keys (also documented in productModel.js):
 *   'official'      — product belongs to an official university store
 *   'featured'      — manually featured by admin
 *   'sponsored'     — product has an active sponsorship package
 *   'trending'      — high view velocity in the last 7 days
 *   'best_seller'   — top-10 by totalSales in its category
 *   'premium_vendor'— vendor is on a business/premium subscription
 *   'flash_sale'    — active sale with saleStart <= now <= saleEnd
 *   'verified'      — vendor/product passed AIVerificationService
 *   'new'           — created within the last 14 days
 *   'limited'       — stock <= LOW_STOCK_THRESHOLD
 *   'hot'           — high wishlist + view count
 *   'top_rated'     — rating >= 4.5 with >= MIN_REVIEWS reviews
 *
 * Usage:
 *   const badgeService = require('./badgeService');
 *
 *   // Compute badges for a single product and save:
 *   await badgeService.refreshProductBadges(productDoc);
 *
 *   // Bulk refresh all products (run nightly via cron):
 *   await badgeService.refreshAllBadges();
 */

const Product = require("../models/productModel");

// ─── Thresholds ────────────────────────────────────────────────────────────────
const LOW_STOCK_THRESHOLD = 5;
const TRENDING_VIEW_MULTIPLIER = 1.5; // 50% more views than avg in 7 days
const BEST_SELLER_TOP_N = 10;
const TOP_RATED_MIN_RATING = 4.5;
const TOP_RATED_MIN_REVIEWS = 10;
const HOT_MIN_WISHLIST = 50;
const HOT_MIN_VIEWS = 500;
const NEW_PRODUCT_DAYS = 14;

// ─── Premium subscription tiers eligible for premium_vendor badge ────────────
const PREMIUM_PLANS = new Set(["business", "premium"]);

/**
 * Compute the full set of badges a product should have right now.
 * This is a pure function — it does NOT save the product.
 *
 * @param {object} product    — A mongoose product document or lean object
 * @param {object} [vendor]   — The vendor document (optional, for subscription check)
 * @param {number} [avgViews] — Average daily views across the catalogue
 * @returns {string[]}        — Array of badge strings
 */
function computeBadges(product, vendor = null, avgViews = 0) {
  const badges = new Set();
  const now = new Date();

  // 1. Official — set at creation time, never auto-removed
  if (product.isOfficialProduct) badges.add("official");

  // 2. Featured — manually set by admin
  if (product.isFeatured) badges.add("featured");

  // 3. Sponsored — active sponsorship package
  if (product.isSponsored && product.sponsorshipPackage && product.sponsorshipPackage !== "none") {
    if (!product.sponsorshipExpiresAt || new Date(product.sponsorshipExpiresAt) > now) {
      badges.add("sponsored");
    }
  }

  // 4. Flash Sale — active sale window
  if (product.isOnSale) {
    const saleActive =
      (!product.saleStart || new Date(product.saleStart) <= now) &&
      (!product.saleEnd   || new Date(product.saleEnd)   >= now);
    if (saleActive) badges.add("flash_sale");
  }

  // 5. New — created within NEW_PRODUCT_DAYS
  if (product.createdAt) {
    const daysOld = (now - new Date(product.createdAt)) / (1000 * 60 * 60 * 24);
    if (daysOld <= NEW_PRODUCT_DAYS) badges.add("new");
  }

  // 6. Limited stock
  if ((product.stock ?? Infinity) <= LOW_STOCK_THRESHOLD && product.stock > 0) {
    badges.add("limited");
  }

  // 7. Top rated
  if (
    (product.rating  ?? 0) >= TOP_RATED_MIN_RATING &&
    (product.numReviews ?? 0) >= TOP_RATED_MIN_REVIEWS
  ) {
    badges.add("top_rated");
  }

  // 8. Hot — high wishlist + views
  if (
    (product.wishlistCount ?? 0) >= HOT_MIN_WISHLIST &&
    (product.viewCount      ?? 0) >= HOT_MIN_VIEWS
  ) {
    badges.add("hot");
  }

  // 9. Trending — view velocity above average
  if (avgViews > 0 && (product.viewCount ?? 0) >= avgViews * TRENDING_VIEW_MULTIPLIER) {
    badges.add("trending");
  }

  // 10. Premium vendor
  if (vendor && PREMIUM_PLANS.has(vendor.subscriptionPlan)) {
    badges.add("premium_vendor");
  }

  // 11. Verified vendor
  if (vendor && vendor.isVerified) {
    badges.add("verified");
  }

  // Always preserve any manually-added badges that aren't auto-computed
  // (e.g., 'best_seller' from ranking)
  const MANUAL_BADGES = new Set(["best_seller"]);
  for (const b of (product.badges || [])) {
    if (MANUAL_BADGES.has(b)) badges.add(b);
  }

  return Array.from(badges);
}

/**
 * Compute and save badges for a single product document.
 * Pass in the populated vendor if available to avoid an extra DB query.
 *
 * @param {object} productDoc     — Mongoose product document
 * @param {object} [vendorDoc]    — Optional populated vendor document
 * @param {number} [avgViews]     — Catalogue-wide average view count
 * @returns {Promise<object>}     — Updated product document
 */
async function refreshProductBadges(productDoc, vendorDoc = null, avgViews = 0) {
  const vendor = vendorDoc || productDoc.vendorId || null;
  const newBadges = computeBadges(productDoc, vendor, avgViews);

  // Only save if badges actually changed (avoids unnecessary writes)
  const currentBadges = (productDoc.badges || []).slice().sort().join(",");
  const computedBadges = newBadges.slice().sort().join(",");

  if (currentBadges !== computedBadges) {
    productDoc.badges = newBadges;
    // Also keep legacy badge field in sync (first non-official badge)
    const legacyCandidate = newBadges.find(b =>
      ["best_seller", "trending", "top_rated", "hot", "new_arrival", "limited"].includes(b)
    );
    productDoc.badge = legacyCandidate || "";
    
    // FIX: Use updateOne instead of save() to avoid validation errors on legacy 
    // products (e.g. missing campusAvailability) crashing the checkout flow.
    await Product.updateOne(
      { _id: productDoc._id },
      { $set: { badges: newBadges, badge: productDoc.badge } }
    );
  }

  return productDoc;
}

/**
 * Compute and save badges for all products belonging to a specific vendor.
 * Phase 4.2 - Used when vendor status or subscription changes.
 *
 * @param {string} vendorId - The vendor ID
 */
async function refreshVendorBadges(vendorId) {
  const products = await Product.find({ vendorId, isActive: true }).populate("vendorId", "subscriptionPlan");
  for (const product of products) {
    await refreshProductBadges(product, product.vendorId);
  }
}

/**
 * Bulk refresh badges across ALL active products.
 * Intended to run nightly via cron. Fetches avg views once, then
 * processes products in batches of 100 to avoid memory pressure.
 *
 * @returns {Promise<{updated: number, skipped: number}>}
 */
async function refreshAllBadges() {
  const stats = { updated: 0, skipped: 0 };
  const batchSize = 100;

  // Pre-compute catalogue-wide average view count
  const aggResult = await Product.aggregate([
    { $match: { isActive: true } },
    { $group: { _id: null, avgViews: { $avg: "$viewCount" } } },
  ]);
  const avgViews = aggResult[0]?.avgViews || 0;

  // Find best-sellers per category (top-N by totalSales)
  const bestSellerIds = new Set();
  const categories = await Product.distinct("mainCategory", { isActive: true });
  for (const cat of categories) {
    const topN = await Product.find({ mainCategory: cat, isActive: true })
      .sort({ totalSales: -1 })
      .limit(BEST_SELLER_TOP_N)
      .select("_id")
      .lean();
    topN.forEach(p => bestSellerIds.add(p._id.toString()));
  }

  let skip = 0;
  while (true) {
    const batch = await Product.find({ isActive: true })
      .populate("vendorId", "subscriptionPlan")
      .skip(skip)
      .limit(batchSize);

    if (!batch.length) break;

    for (const product of batch) {
      // Inject best_seller badge before compute
      const existingBadges = product.badges || [];
      if (bestSellerIds.has(product._id.toString())) {
        if (!existingBadges.includes("best_seller")) existingBadges.push("best_seller");
      } else {
        // Remove stale best_seller badge
        product.badges = existingBadges.filter(b => b !== "best_seller");
      }

      const before = (product.badges || []).slice().sort().join(",");
      const vendor = product.vendorId || null;
      product.badges = computeBadges(product, vendor, avgViews);
      const after = product.badges.slice().sort().join(",");

      if (before !== after) {
        const legacyCandidate = product.badges.find(b =>
          ["best_seller", "trending", "top_rated", "hot", "new_arrival", "limited"].includes(b)
        );
        product.badge = legacyCandidate || "";
        await product.save();
        stats.updated++;
      } else {
        stats.skipped++;
      }
    }

    skip += batchSize;
  }

  console.log(`[BadgeService] Refresh complete — updated: ${stats.updated}, skipped: ${stats.skipped}`);
  return stats;
}

/**
 * Manually add a badge to a product. Idempotent.
 * @param {string} productId
 * @param {string} badge
 * @returns {Promise<object>} — Updated product
 */
async function addBadge(productId, badge) {
  return Product.findByIdAndUpdate(
    productId,
    { $addToSet: { badges: badge } },
    { new: true }
  );
}

/**
 * Manually remove a badge from a product.
 * @param {string} productId
 * @param {string} badge
 * @returns {Promise<object>} — Updated product
 */
async function removeBadge(productId, badge) {
  return Product.findByIdAndUpdate(
    productId,
    { $pull: { badges: badge } },
    { new: true }
  );
}

module.exports = {
  computeBadges,
  refreshProductBadges,
  refreshVendorBadges,
  refreshAllBadges,
  addBadge,
  removeBadge,
  KNOWN_BADGES: [
    "official", "featured", "sponsored", "trending", "best_seller",
    "premium_vendor", "flash_sale", "verified", "new", "limited", "hot", "top_rated",
  ],
};
