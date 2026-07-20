/**
 * Advanced Marketplace Ranking Engine
 *
 * Hierarchy of Visibility:
 * 1. Admin Products        (Absolute top — overrides everything)
 * 2. Per-Product Paid Promotions  (e.g., "Boosted" with a tier multiplier)
 * 3. Account-wide Sponsorship Package  (bronze → platinum)
 * 4. Organic Performance   (Sales velocity, Conversion rate, Reviews, Freshness)
 *    × Vendor Subscription Multiplier
 */

const mongoose = require("mongoose");
const Product = require("../models/productModel");
const Sale = require("../models/saleModel");
const Vendor = require("../models/vendorModel");
const MainCategory = require("../models/mainCategory");
const Wishlist = require("../models/wishlistModel");
const Order = require("../models/orderModel");
const subscriptionService = require("./subscriptionService");

// ---------------------------------------------------------------------------
// Helper
// ---------------------------------------------------------------------------
const escapeRegex = (str = "") => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// ---------------------------------------------------------------------------
// Weight constants — super-admin can expose these via config later
// ---------------------------------------------------------------------------

// Phase 2: Official Priority Multiplier (feeds into RankingEngine — no external sorting)
// officialPriority (0-100) on the product document scales a ±100k bonus.
// This keeps RankingEngine as the ONLY ranking authority.
const OFFICIAL_PRIORITY_SCALE = 1000; // per priority point

const WEIGHTS = {
  // Tier 1 — official university store override (replaces former ADMIN_PRODUCT)
  OFFICIAL_PRODUCT: 100_000,     // base score — always surfaces first

  // Tier 2 — paid boosts
  PRODUCT_PROMOTION: 25_000,     // per-product, multiplied by promotionTier
  SPONSORSHIP_PACKAGE: 10_000,   // account-wide; multiplied by package rank

  // Tier 3 — editorial badges (now read from dynamic badges[] array)
  FEATURED: 5_000,
  BEST_SELLER: 3_000,
  TRENDING: 2_000,
  TOP_RATED: 1_500,
  NEW_ARRIVAL: 1_000,
  PREMIUM_VENDOR: 800,
  FLASH_SALE: 600,
  VERIFIED: 400,

  // Tier 4 — organic (capped to prevent runaway scores)
  SALES_PER_UNIT: 15,
  CONVERSION: 500,
  RATING: 100,
  REVIEW: 5,
  VIEWS: 0.1,
  WISHLIST: 5,
  ENGAGEMENT: 10,
  FRESHNESS: 50,
};

// ---------------------------------------------------------------------------
// RankingEngine class
// ---------------------------------------------------------------------------
class RankingEngine {
  // ─────────────────────────────────────────────────────────────────────────
  // PUBLIC: main entry point used by the /products/ranked route
  // ─────────────────────────────────────────────────────────────────────────
  /**
   * @param {object} options
   * @param {number}  [options.page=1]
   * @param {number}  [options.limit=20]
   * @param {string|string[]} [options.category]    – ObjectId _id OR slug (or comma-separated list)
   * @param {string}  [options.searchQuery=""]
   * @param {number}  [options.minPrice]
   * @param {number}  [options.maxPrice]
   * @param {number}  [options.minRating=0]
   * @param {string}  [options.sortBy="ranked"]     – "ranked"|"price_asc"|"price_desc"|"newest"|"rating"|"best_selling"
   * @param {boolean} [options.excludeSponsored=false]
   * @param {string}  [options.brand]               – partial brand name filter
   * @param {string}  [options.section]             – "deals"|"new"|"promoted"|"subscription"
   */
  async getHomepageProducts(options = {}) {
    const {
      page = 1,
      limit = 20,
      category,
      searchQuery = "",
      minPrice,
      maxPrice,
      minRating = 0,
      sortBy = "ranked",
      excludeSponsored = false,
      brand,
      section,
    } = options;

    // ── Build the base MongoDB query ────────────────────────────────────────
    const query = { isActive: true, isApproved: true };

    // Category filter — supports ObjectId, slug, or comma-separated list
    if (category) {
      const cats = Array.isArray(category)
        ? category
        : String(category).split(",").map((s) => s.trim()).filter(Boolean);

      const resolved = await this._resolveCategoryIds(cats);
      const resolvedCatIds = resolved.ids;
      if (resolvedCatIds.length > 0) {
        query.$or = [
          { mainCategory: { $in: resolvedCatIds } },
          { subCategory: { $in: resolvedCatIds } },
          { subSubCategory: { $in: resolvedCatIds } }
        ];
        query.__saleSlugs = resolved.slugs; // store slugs for Sale query
      } else {
        query.mainCategory = new mongoose.Types.ObjectId(); // force no match
        query.__saleSlugs = [];
      }
    }

    // Full-text search (requires text index on name, description, tags, brand, sku)
    if (searchQuery && searchQuery.trim()) {
      query.$text = { $search: searchQuery.trim() };
    }

    // Price range
    if (minPrice !== undefined || maxPrice !== undefined) {
      query.price = {};
      if (minPrice !== undefined && Number(minPrice) > 0) {
        query.price.$gte = Number(minPrice);
      }
      if (maxPrice !== undefined && Number(maxPrice) > 0) {
        query.price.$lte = Number(maxPrice);
      }
      if (!Object.keys(query.price).length) delete query.price;
    }

    // Minimum rating
    if (minRating > 0) {
      query.rating = { $gte: Number(minRating) };
    }

    // Brand partial match
    if (brand && brand.trim()) {
      query.brand = new RegExp(escapeRegex(brand.trim()), "i");
    }

    // ── Section-specific filters ────────────────────────────────────────────
    if (section === "deals") {
      query.discountPercent = { $gt: 0 };
    } else if (section === "new") {
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      query.createdAt = { $gte: thirtyDaysAgo };
    } else if (section === "promoted") {
      const now = new Date();
      query.$or = [
        { isSponsored: true },
        { promotedUntil: { $gt: now } },
        { "activeBoost.status": "active", "activeBoost.expiresAt": { $gt: now } }
      ];
    } else if (section === "subscription") {
      // Find vendors with non-free subscription tiers
      const premiumVendors = await Vendor.find({
        subscriptionPlan: { $in: ["bronze", "silver", "gold", "platinum", "diamond"] }
      }).select("_id").lean();
      query.vendorId = { $in: premiumVendors.map(v => v._id) };
    }

    // ── Non-ranking sorts: handle at DB level for efficiency ────────────────
    if (sortBy !== "ranked") {
      return this._dbLevelSort(query, sortBy, Number(page), Number(limit));
    }

    // ── Ranking sort: fetch all matching docs, score in memory, paginate ───
    const saleSlugs = query.__saleSlugs;
    if (query.__saleSlugs) delete query.__saleSlugs;
    let products = await Product.find(query)
      .select("-reviews") // skip large reviews array
      .populate("vendorId", "role subscription name isSystemVendor storeType")
      .lean();

    // Query Sales as well
    const saleQuery = { ...query };
    if (saleSlugs) saleQuery.__saleSlugs = saleSlugs;
    delete saleQuery.isActive; // Sale doesn't use these flags natively, or they are true by implication of being active sales
    delete saleQuery.isApproved;
    // Map sale discountPercent to something if needed
    if (saleQuery.discountPercent) {
      delete saleQuery.discountPercent; // Sales are natively discounted
    }
    
    if (saleQuery.__saleSlugs) {
      if (saleQuery.__saleSlugs.length > 0) {
        saleQuery.$or = [
          { mainCategory: { $in: saleQuery.__saleSlugs } },
          { subCategory: { $in: saleQuery.__saleSlugs } },
          { subSubCategory: { $in: saleQuery.__saleSlugs } }
        ];
      } else {
        saleQuery.mainCategory = "force_no_match";
      }
      delete saleQuery.__saleSlugs;
    }

    console.log("DEBUG: saleQuery is", JSON.stringify(saleQuery));
    let sales = await Sale.find(saleQuery)
      .select("-reviews")
      .populate("vendorId", "role subscription name isSystemVendor storeType")
      .lean();

    sales = sales.map(s => ({
      ...s,
      isSale: true,
      price: s.discountPrice || s.originalPrice,
    }));

    products = [...products, ...sales];

    // Score every product
    const VENDOR_BADGES = {
      business: "Verified Business",
      premium: "Elite Vendor",
    };

    products = products.map((p) => {
      const plan = p.vendorId?.subscription?.plan || "free";
      const vendorBadge = VENDOR_BADGES[plan] || "";

      return {
        ...p,
        vendorId: p.vendorId ? { ...p.vendorId, vendorBadge } : p.vendorId,
        rankingScore: this.computeScore(
          p,
          p.isOfficialProduct || p.isAdminProduct || p.vendorId?.isSystemVendor || false,
          plan
        ),
      };
    });

    // Sort descending by rank score
    products.sort((a, b) => b.rankingScore - a.rankingScore);

    // Optionally strip paid placements from organic listing
    if (excludeSponsored) {
      const now = new Date();
      products = products.filter(
        (p) =>
          !p.isSponsored &&
          !(p.promotedUntil && new Date(p.promotedUntil) > now)
      );
    }

    // Paginate in memory
    const total = products.length;
    const pageNum = Number(page);
    const limitNum = Number(limit);
    const skip = (pageNum - 1) * limitNum;
    const paginated = products.slice(skip, skip + limitNum);

    return {
      products: paginated,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
        hasNextPage: pageNum < Math.ceil(total / limitNum),
        hasPrevPage: pageNum > 1,
      },
    };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // PUBLIC: Search Products with Text Score + Ranking
  // ─────────────────────────────────────────────────────────────────────────
  async searchProducts(options = {}) {
    const {
      searchQuery = "",
      page = 1,
      limit = 20,
      category,
      minPrice,
      maxPrice,
      minRating = 0,
      brand,
    } = options;

    const query = { isActive: true, isApproved: true };

    if (category) {
      const cats = Array.isArray(category)
        ? category
        : String(category).split(",").map((s) => s.trim()).filter(Boolean);

      const resolved = await this._resolveCategoryIds(cats);
      const resolvedCatIds = resolved.ids;
      if (resolvedCatIds.length > 0) {
        query.$or = [
          { mainCategory: { $in: resolvedCatIds } },
          { subCategory: { $in: resolvedCatIds } },
          { subSubCategory: { $in: resolvedCatIds } }
        ];
      } else {
        query.mainCategory = new mongoose.Types.ObjectId();
      }
    }

    if (searchQuery && searchQuery.trim()) {
      query.$text = { $search: searchQuery.trim() };
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      query.price = {};
      if (minPrice !== undefined && Number(minPrice) > 0) {
        query.price.$gte = Number(minPrice);
      }
      if (maxPrice !== undefined && Number(maxPrice) > 0) {
        query.price.$lte = Number(maxPrice);
      }
      if (!Object.keys(query.price).length) delete query.price;
    }

    if (minRating > 0) {
      query.rating = { $gte: Number(minRating) };
    }

    if (brand && brand.trim()) {
      query.brand = new RegExp(escapeRegex(brand.trim()), "i");
    }

    let dbQuery = Product.find(query)
      .select("-reviews")
      .populate("vendorId", "role subscription name isSystemVendor storeType");

    if (searchQuery && searchQuery.trim()) {
      dbQuery = dbQuery.sort({ score: { $meta: "textScore" } });
    }

    let products = await dbQuery.lean();

    // Score every product
    const VENDOR_BADGES = {
      business: "Verified Business",
      premium: "Elite Vendor",
    };

    products = products.map((p) => {
      const plan = p.vendorId?.subscription?.plan || "free";
      const vendorBadge = VENDOR_BADGES[plan] || "";

      return {
        ...p,
        vendorId: p.vendorId ? { ...p.vendorId, vendorBadge } : p.vendorId,
        rankingScore: this.computeScore(
          p,
          p.isOfficialProduct || p.isAdminProduct || p.vendorId?.isSystemVendor || false,
          plan
        ),
      };
    });

    // Sort descending by rank score
    products.sort((a, b) => b.rankingScore - a.rankingScore);

    // Paginate in memory
    const total = products.length;
    const pageNum = Number(page);
    const limitNum = Number(limit);
    const skip = (pageNum - 1) * limitNum;
    const paginated = products.slice(skip, skip + limitNum);

    return {
      products: paginated,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
        hasNextPage: pageNum < Math.ceil(total / limitNum),
        hasPrevPage: pageNum > 1,
      },
    };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // PRIVATE: DB-level sort + pagination (price, newest, rating, best_selling)
  // ─────────────────────────────────────────────────────────────────────────
  async _dbLevelSort(query, sortBy, page, limit) {
    if (query.__saleSlugs) delete query.__saleSlugs;
    const sortMap = {
      price_asc:    { price: 1 },
      price_desc:   { price: -1 },
      newest:       { createdAt: -1 },
      rating:       { rating: -1, numReviews: -1 },
      best_selling: { totalSales: -1 },
    };
    const sortObj = sortMap[sortBy] || { createdAt: -1 };
    const skip = (page - 1) * limit;

    const [products, total] = await Promise.all([
      Product.find(query)
        .select("-reviews")
        .sort(sortObj)
        .skip(skip)
        .limit(limit)
        .populate("vendorId", "role subscription name")
        .lean(),
      Product.countDocuments(query),
    ]);

    return {
      products,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
        hasNextPage: page < Math.ceil(total / limit),
        hasPrevPage: page > 1,
      },
    };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // PRIVATE: Resolve slugs or ObjectIds to just ObjectIds to avoid Mongoose Cast errors
  // ─────────────────────────────────────────────────────────────────────────
  async _resolveCategoryIds(cats) {
    const ids = [];
    const slugs = [];
    
    const MainCategory = require("../models/mainCategory");
    const SubCategory = require("../models/subCategory");
    const SubSubCategory = require("../models/subSubCategory");

    const idsToLookup = [];
    const slugsToLookup = [];

    for (const cat of cats) {
      if (mongoose.Types.ObjectId.isValid(cat)) {
        idsToLookup.push(new mongoose.Types.ObjectId(cat));
      } else {
        slugsToLookup.push(cat);
        slugs.push(cat.toLowerCase());
      }
    }

    if (slugsToLookup.length > 0) {
      const regexes = slugsToLookup.map(slug => new RegExp(`^${escapeRegex(slug)}$`, 'i'));
      const [mFound, sFound, ssFound] = await Promise.all([
         MainCategory.find({ slug: { $in: regexes } }).select('_id slug').lean(),
         SubCategory.find({ slug: { $in: regexes } }).select('_id slug').lean(),
         SubSubCategory.find({ slug: { $in: regexes } }).select('_id slug').lean()
      ]);
      [...mFound, ...sFound, ...ssFound].forEach(doc => { ids.push(doc._id); if (doc.slug) slugs.push(doc.slug.toLowerCase()); });
    }
    
    if (idsToLookup.length > 0) {
      const [mFound, sFound, ssFound] = await Promise.all([
         MainCategory.find({ _id: { $in: idsToLookup } }).select('_id slug').lean(),
         SubCategory.find({ _id: { $in: idsToLookup } }).select('_id slug').lean(),
         SubSubCategory.find({ _id: { $in: idsToLookup } }).select('_id slug').lean()
      ]);
      [...mFound, ...sFound, ...ssFound].forEach(doc => { ids.push(doc._id); if (doc.slug) slugs.push(doc.slug.toLowerCase()); });
      
      idsToLookup.forEach(id => {
         if (!ids.find(i => i.equals(id))) ids.push(id);
      });
    }

    return { ids, slugs: [...new Set(slugs)] };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // PUBLIC: Compute the ranking score for a single product document
  // ─────────────────────────────────────────────────────────────────────────
  computeScore(product, isOfficial = false, vendorPlan = "free") {
    let score = 0;
    let organicScore = 0;
    const now = new Date();

    // ── Tier 1: Official university store override ─────────────────────────
    // isOfficialProduct is the single source of truth. officialPriority (0-100)
    // scales an additional bonus, keeping RankingEngine as sole ranking authority.
    if (isOfficial || product.isOfficialProduct || product.isAdminProduct) {
      score += WEIGHTS.OFFICIAL_PRODUCT + (product.officialPriority || 0) * OFFICIAL_PRIORITY_SCALE;
    }

    // ── Tier 2: Paid per-product promotion ────────────────────────────────
    if (product.promotedUntil && new Date(product.promotedUntil) > now) {
      score += WEIGHTS.PRODUCT_PROMOTION * (product.promotionTier || 1);
    }

    // New activeBoost feature (replaces older promotedUntil conceptually, though both can exist during transition)
    if (product.activeBoost && product.activeBoost.status === 'active') {
      const expiresAt = new Date(product.activeBoost.expiresAt);
      if (expiresAt > now) {
        score += product.activeBoost.rankingBonus || 0;
      }
    }

    // Account-wide sponsorship package
    if (product.isSponsored) {
      const pkgRank = { none: 0, bronze: 1, silver: 2, gold: 3, platinum: 5 };
      let sponsoredScore = WEIGHTS.SPONSORSHIP_PACKAGE * (pkgRank[product.sponsorshipPackage] || 1);
      
      // Add subscription-tier sponsored boost bonus
      sponsoredScore += subscriptionService.getSponsoredBoost(vendorPlan);
      score += sponsoredScore;
    }

    // ── Tier 3: Dynamic badge system ──────────────────────────────────────
    if (product.isFeatured) score += WEIGHTS.FEATURED;

    // New dynamic badges[] array — each badge adds its own weight.
    // Also reads legacy badge string for backwards compatibility.
    const allBadges = new Set([
      ...(Array.isArray(product.badges) ? product.badges : []),
      ...(product.badge ? [product.badge] : []),
    ]);

    const badgeWeights = {
      best_seller:   WEIGHTS.BEST_SELLER,
      trending:      WEIGHTS.TRENDING,
      top_rated:     WEIGHTS.TOP_RATED,
      new_arrival:   WEIGHTS.NEW_ARRIVAL,
      hot:           WEIGHTS.NEW_ARRIVAL,
      limited:       WEIGHTS.NEW_ARRIVAL,
      new:           WEIGHTS.NEW_ARRIVAL,
      premium_vendor: WEIGHTS.PREMIUM_VENDOR,
      flash_sale:    WEIGHTS.FLASH_SALE,
      verified:      WEIGHTS.VERIFIED,
      // 'official' and 'featured' and 'sponsored' are handled by their own tiers above
    };
    for (const b of allBadges) {
      score += badgeWeights[b] || 0;
    }

    // ── Tier 4: Organic score ──────────────────────────────────────────────
    organicScore += Math.min((product.totalSales || 0) * WEIGHTS.SALES_PER_UNIT, 10_000);
    organicScore += (product.conversionRate || 0) * WEIGHTS.CONVERSION;
    organicScore += (product.rating || 0) * WEIGHTS.RATING;
    organicScore += Math.min((product.numReviews || 0) * WEIGHTS.REVIEW, 3_000);
    organicScore += (product.viewCount || 0) * WEIGHTS.VIEWS;
    organicScore += (product.wishlistCount || 0) * WEIGHTS.WISHLIST;
    organicScore += (product.engagementScore || 0) * WEIGHTS.ENGAGEMENT;

    // Freshness bonus
    if (product.createdAt) {
      const daysOld =
        (now - new Date(product.createdAt)) / (1000 * 60 * 60 * 24);
      if (daysOld < 30) {
        organicScore += (30 - daysOld) * WEIGHTS.FRESHNESS;
      }
    }

    // ── Subscription tier multiplier ──────────────────────────────────────
    const tierMultiplier = subscriptionService.getRankingMultiplier(vendorPlan);
    organicScore *= tierMultiplier;

    score += organicScore;
    return Math.round(score);
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Convenience helpers (unchanged from original, kept for other routes)
  // ─────────────────────────────────────────────────────────────────────────

  async getBestSellers(limit = 20, options = {}) {
    const query = { isActive: true, isApproved: true, totalSales: { $gt: 0 } };
    if (options.category) {
      const resolvedObj = await this._resolveCategoryIds([options.category]);
      const resolved = resolvedObj.ids;
      if (resolved.length > 0) {
        query.$or = [
          { mainCategory: { $in: resolved } },
          { subCategory: { $in: resolved } },
          { subSubCategory: { $in: resolved } }
        ];
      } else {
        query.mainCategory = new mongoose.Types.ObjectId();
      }
    }
    if (options.vendorId) query.vendorId = options.vendorId;

    const products = await Product.find(query)
      .select("-reviews")
      .sort({ totalSales: -1, rating: -1 })
      .limit(limit)
      .lean();

    return products.map((p) => ({ ...p, badge: "best_seller" }));
  }

  async getTrending(limit = 20, options = {}) {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const query = {
      isActive: true,
      isApproved: true,
      createdAt: { $gte: thirtyDaysAgo },
      $or: [
        { viewCount: { $gt: 100 } },
        { wishlistCount: { $gt: 10 } },
        { totalSales: { $gt: 5 } },
      ],
    };
    if (options.category) {
      const resolvedObj = await this._resolveCategoryIds([options.category]);
      const resolved = resolvedObj.ids;
      if (resolved.length > 0) {
        query.$or = [
          { mainCategory: { $in: resolved } },
          { subCategory: { $in: resolved } },
          { subSubCategory: { $in: resolved } }
        ];
      } else {
        query.mainCategory = new mongoose.Types.ObjectId();
      }
    }

    const products = await Product.find(query)
      .select("-reviews")
      .sort({ engagementScore: -1, viewCount: -1, createdAt: -1 })
      .limit(limit)
      .lean();

    return products.map((p) => ({ ...p, badge: "trending" }));
  }

  async getTopRated(limit = 20, options = {}) {
    const query = {
      isActive: true,
      isApproved: true,
      rating: { $gte: 4 },
      numReviews: { $gte: 5 },
    };
    if (options.category) {
      const resolvedObj = await this._resolveCategoryIds([options.category]);
      const resolved = resolvedObj.ids;
      if (resolved.length > 0) {
        query.$or = [
          { mainCategory: { $in: resolved } },
          { subCategory: { $in: resolved } },
          { subSubCategory: { $in: resolved } }
        ];
      } else {
        query.mainCategory = new mongoose.Types.ObjectId();
      }
    }

    const products = await Product.find(query)
      .select("-reviews")
      .sort({ rating: -1, numReviews: -1 })
      .limit(limit)
      .lean();

    return products.map((p) => ({ ...p, badge: "top_rated" }));
  }

  async getNewArrivals(limit = 20, options = {}) {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const query = {
      isActive: true,
      isApproved: true,
      createdAt: { $gte: thirtyDaysAgo },
    };
    if (options.category) {
      const resolvedObj = await this._resolveCategoryIds([options.category]);
      const resolved = resolvedObj.ids;
      if (resolved.length > 0) {
        query.$or = [
          { mainCategory: { $in: resolved } },
          { subCategory: { $in: resolved } },
          { subSubCategory: { $in: resolved } }
        ];
      } else {
        query.mainCategory = new mongoose.Types.ObjectId();
      }
    }

    const products = await Product.find(query)
      .select("-reviews")
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    return products.map((p) => ({ ...p, badge: "new_arrival" }));
  }

  async getPersonalizedRecommendations(userId, limit = 20) {
    const [wishlist, orders] = await Promise.all([
      Wishlist.findOne({ user: userId }).populate("items.product", "mainCategory"),
      Order.find({ user: userId })
        .sort({ createdAt: -1 })
        .limit(20)
        .populate("items.productId", "mainCategory"),
    ]);

    const interestCategories = new Set();
    if (wishlist) {
      wishlist.items.forEach((item) => {
        if (item.product?.mainCategory)
          interestCategories.add(String(item.product.mainCategory));
      });
    }
    if (orders) {
      orders.forEach((order) => {
        order.items.forEach((item) => {
          if (item.productId?.mainCategory)
            interestCategories.add(String(item.productId.mainCategory));
        });
      });
    }

    if (!interestCategories.size) return this.getTrending(limit);

    const products = await Product.find({
      isActive: true,
      isApproved: true,
      mainCategory: { $in: [...interestCategories] },
    })
      .select("-reviews")
      .sort({ searchScore: -1 })
      .limit(limit)
      .lean();

    return products;
  }

  async getFrequentlyBoughtTogether(productId, limit = 6) {
    const orders = await Order.find({ "items.productId": productId }).limit(50);

    const coOccurrence = new Map();
    orders.forEach((order) => {
      order.items.forEach((item) => {
        const id = item.productId?.toString();
        if (id && id !== productId.toString()) {
          coOccurrence.set(id, (coOccurrence.get(id) || 0) + item.quantity);
        }
      });
    });

    const sorted = [...coOccurrence.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([id]) => id);

    if (!sorted.length) return [];

    const products = await Product.find({
      _id: { $in: sorted },
      isActive: true,
    })
      .select("-reviews")
      .lean();

    return sorted
      .map((id) => products.find((p) => p._id.toString() === id))
      .filter(Boolean);
  }

  async getSimilarProducts(productId, limit = 8) {
    const product = await Product.findById(productId).lean();
    if (!product) return [];

    const priceRange = product.price * 0.3;

    const similar = await Product.find({
      _id: { $ne: productId },
      isActive: true,
      isApproved: true,
      $or: [
        { mainCategory: product.mainCategory },
        { subCategory: product.subCategory },
      ],
      price: {
        $gte: product.price - priceRange,
        $lte: product.price + priceRange,
      },
    })
      .select("-reviews")
      .sort({ rating: -1, totalSales: -1 })
      .limit(limit)
      .lean();

    return similar;
  }
}

module.exports = new RankingEngine();