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
const crypto = require("crypto");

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

function addStockFilter(query) {
  if (!query.$and) query.$and = [];
  query.$and.push({
    $or: [{ trackQuantity: false }, { stock: { $gt: 0 } }]
  });
  return query;
}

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
   * @param {string}  [options.sessionSeed="0"]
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
      flatten = false,
      campusAvailability, // "on_campus" | "off_campus" | undefined (no filter)
      // Opaque token from the frontend (e.g. Clerk userId or a localStorage UUID).
      // Combined with today's date to seed the PRNG so the feed is stable
      // within a session and across pages, but rotates daily.
      sessionSeed = '0',
    } = options;

    // ── Build the base MongoDB query ────────────────────────────────────────
    const query = addStockFilter({ isActive: true, isApproved: true });

    // Campus availability exact-match filter
    if (campusAvailability === 'on_campus' || campusAvailability === 'off_campus') {
      query.campusAvailability = campusAvailability;
    }

    // Category filter — supports ObjectId, slug, or comma-separated list
    if (category) {
      const cats = Array.isArray(category)
        ? category
        : String(category).split(",").map((s) => s.trim()).filter(Boolean);

      const isFlatten = flatten === 'true' || flatten === true;
      const resolved = await this._resolveCategoryIds(cats, isFlatten);
      if (resolved.queryConditions && resolved.queryConditions.length > 0) {
        query.$or = resolved.queryConditions;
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
      // Products with a discount — but only show sale-priced products whose
      // sale window is still active. If saleEnd is set and has passed, exclude them.
      const now = new Date();
      query.discountPercent = { $gt: 0 };
      if (!query.$and) query.$and = [];
      query.$and.push({
        $or: [
          { saleEnd: { $exists: false } }, // no sale window — evergreen discount
          { saleEnd: null },
          { saleEnd: { $gte: now } },       // sale window still open
        ]
      });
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
    
    // Fix for price filtering on Sale models which use discountPrice instead of price
    if (saleQuery.price) {
      saleQuery.discountPrice = saleQuery.price;
      delete saleQuery.price;
    }

    // Sale category filter — now uses the same ObjectId-based queryConditions
    // as the Product query (since saleModel now stores ObjectId refs).
    if (query.$or && !saleQuery.$or) {
      // The product $or came from _resolveCategoryIds: reuse it for Sales
      saleQuery.$or = query.$or;
    }
    if (saleQuery.__saleSlugs !== undefined) {
      // Legacy slug path — no longer needed now that Sale uses ObjectId refs,
      // but keep the delete so we don't corrupt the Mongoose query.
      delete saleQuery.__saleSlugs;
    }

    // Fix: the non-expired-sale check used to live only inside the
    // `section === "deals"` branch above, so it only ever reached `query`
    // (and therefore `saleQuery`) on deals requests. On the general,
    // section-less home feed — the one the fairness lottery below actually
    // shuffles — `saleQuery` had no saleEnd condition at all, so an expired
    // sale could still be pulled in and randomly surfaced. Apply the same
    // "no sale window, or window still open" check unconditionally, using a
    // fresh array so we don't mutate `query.$and` (which `saleQuery` still
    // shares a reference to via the earlier shallow spread).
    const saleNow = new Date();
    saleQuery.$and = [
      ...(Array.isArray(saleQuery.$and) ? saleQuery.$and : []),
      {
        $or: [
          { saleEnd: { $exists: false } },
          { saleEnd: null },
          { saleEnd: { $gte: saleNow } },
        ],
      },
    ];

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

    // Score every product — mirror searchProducts(): computeScore() returns
    // { tierScore, organicScore }; sum them for a numeric rankingScore.
    products = products.map((p) => {
      const plan = p.vendorId?.subscription?.plan || "free";
      const scores = this.computeScore(
        p,
        p.isOfficialProduct || p.isAdminProduct || p.vendorId?.isSystemVendor || false,
        plan
      );
      return {
        ...p,
        vendorId: p.vendorId,
        tierScore:    scores.tierScore,
        organicScore: scores.organicScore,
        rankingScore: scores.tierScore + scores.organicScore,  // Bug 1 fix: was assigning the raw object
      };
    });

    // Primary sort: tier first, then full rankingScore — identical to searchProducts()
    products.sort((a, b) => {
      if (b.tierScore !== a.tierScore) return b.tierScore - a.tierScore;
      return b.organicScore - a.organicScore;
    });

    // Optionally strip paid placements from organic listing
    if (excludeSponsored) {
      const now = new Date();
      products = products.filter(
        (p) =>
          !p.isSponsored &&
          !(p.promotedUntil && new Date(p.promotedUntil) > now)
      );
    }

    // ── Fairness / Weighted-Random Shuffle (home feed, section-less requests only) ─
    //
    // Applies when sortBy === "ranked" and no section filter is active.
    // Section feeds (deals, new, promoted, subscription) keep pure tier→organic order.
    //
    // Four design properties:
    //   1. PINNED TIER  — Official/promoted/sponsored products (tierScore > 0) are
    //                     sorted first by their deterministic tier→organic rank and
    //                     are never vendor-capped (they earned their slot by paying).
    //   2. LOTTERY      — Organic products (tierScore == 0) enter a weighted lottery
    //                     where tickets = rankingScore (captures sales, rating, reviews,
    //                     recency, wishlist — all of tier 4) plus a subscription
    //                     tier bonus (bronze → diamond) so paid organic vendors still
    //                     get a fair edge in the lottery, not just free-tier sellers.
    //                     Higher organic score means more tickets → more likely to be
    //                     picked early. Recency penalty (4 h cooldown): products shown
    //                     recently get only 10% of their tickets so they rotate out
    //                     naturally.
    //   3. VENDOR CAP   — At most 2 organic products per vendor in the lottery section.
    //                     Capped-out products are appended after the lottery in tier order.
    //   4. STABLE SEED  — Shuffle uses a seeded PRNG (day + sessionSeed param) so the
    //                     ordering is identical across all pages for the same session.
    //                     Passing page=2 gives the *next slice* of the same sequence,
    //                     not a re-shuffle. Feed rotates when the day changes.
    const pageNum  = Number(page);
    const limitNum = Number(limit);

    if (!section && sortBy === "ranked") {
      const nowMs = Date.now();
      const RECENCY_COOLDOWN_MS = 4 * 60 * 60 * 1000; // 4 hours
      const MAX_PER_VENDOR = 2;
      // Subscription tier bonus (small multiplier on top of organic rankingScore).
      // Fix: previously only defined gold/silver/bronze, so platinum and diamond
      // vendors — both valid subscriptionPlan values elsewhere in this file —
      // silently fell through to the "|| 1" default and got zero lottery edge
      // for the tier they're paying for. Scale kept proportional to the
      // existing sponsorship pkgRank (bronze:1 → platinum:5) used above.
      const SUB_BONUS = { diamond: 8, platinum: 6, gold: 5, silver: 3, bronze: 2 };

      // ── 1. Separate pinned (Tiers 1 & 2) from organic lottery pool ──────
      const isPinned = (p) => {
        const now = new Date();
        return (
          p.isOfficialProduct || 
          p.isAdminProduct ||
          p.isSponsored ||
          (p.promotedUntil && new Date(p.promotedUntil) > now) ||
          (p.activeBoost?.status === 'active' && new Date(p.activeBoost.expiresAt) > now)
        );
      };

      const pinned  = products.filter(p => isPinned(p));
      const organic = products.filter(p => !isPinned(p));
      // pinned already sorted by tier→organic from the primary sort above

      // ── 2. Build seeded PRNG (mulberry32 — fast, deterministic, no deps) ───
      // Seed = today's date string + caller's sessionSeed (opaque token from
      // the frontend; defaults to '0' so server-side renders stay consistent).
      const todaySeed = new Date().toISOString().split('T')[0]; // 'YYYY-MM-DD'
      const seedStr   = todaySeed + String(sessionSeed || '0');
      const seedInt   = parseInt(
        crypto.createHash('md5').update(seedStr).digest('hex').slice(0, 8),
        16
      );
      // mulberry32: standard fast 32-bit seeded PRNG
      let   _seed = seedInt >>> 0;
      const prng  = () => {
        _seed  += 0x6D2B79F5;
        let t   = _seed;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };

      // ── 3. Assign weighted tickets to each organic product ────────────────
      const pool = organic.map((p) => {
        const plan      = p.vendorId?.subscription?.plan || 'free';
        const subBonus  = SUB_BONUS[plan] || 1;

        // Recency anti-repetition: down-weight recently featured products
        const lastFeatured   = p.lastFeaturedAt ? new Date(p.lastFeaturedAt).getTime() : 0;
        const recencyPenalty = (nowMs - lastFeatured) < RECENCY_COOLDOWN_MS ? 0.1 : 1;

        // Ticket weight: full rankingScore (tier 4 signals) × sub bonus × recency
        const tickets = Math.max(1, p.rankingScore) * subBonus * recencyPenalty;
        return { product: p, tickets };
      });

      // ── 4. Seeded weighted-random draw WITHOUT replacement, vendor-capped ─
      const selected   = [];
      const capped     = []; // overflow: vendor-capped products get appended after
      const vendorCount = {};
      const remaining  = [...pool];

      while (remaining.length > 0) {
        const total = remaining.reduce((acc, item) => acc + item.tickets, 0);
        if (total <= 0) break;

        // Seeded random pick
        let rand     = prng() * total;
        let chosenIdx = remaining.length - 1; // fallback to last if floating point drifts
        for (let i = 0; i < remaining.length; i++) {
          rand -= remaining[i].tickets;
          if (rand <= 0) { chosenIdx = i; break; }
        }

        const chosen = remaining.splice(chosenIdx, 1)[0];
        const vid    = chosen.product.vendorId?._id?.toString()
                    || chosen.product.vendorId?.toString()
                    || 'unknown';

        vendorCount[vid] = (vendorCount[vid] || 0) + 1;
        if (vendorCount[vid] <= MAX_PER_VENDOR) {
          selected.push(chosen.product);
        } else {
          capped.push(chosen.product); // re-append after lottery
        }
      }

      // ── 5. Assemble final order: pinned → lottery winners → capped overflow ─
      products = [
        ...pinned,
        ...selected,
        ...capped,  // capped are still in their primary-sort tier→organic order
      ];

      // ── 6. Fire-and-forget: stamp lastFeaturedAt on products in the
      //       first page of this session's order so 4-hour cooldown fires ────
      if (pageNum === 1) {
        const featuredIds = products.slice(0, limitNum).map(p => p._id);
        Product.updateMany(
          { _id: { $in: featuredIds } },
          { $set: { lastFeaturedAt: new Date() } }
        ).catch(() => {}); // non-fatal
      }
    }

    // Paginate in memory
    const total = products.length;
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
      flatten = false,
      minPrice,
      maxPrice,
      minRating = 0,
      brand,
    } = options;

    const query = addStockFilter({ isActive: true, isApproved: true });

    if (category) {
      const cats = Array.isArray(category)
        ? category
        : String(category).split(",").map((s) => s.trim()).filter(Boolean);

      const isFlatten = flatten === 'true' || flatten === true;
      const resolved = await this._resolveCategoryIds(cats, isFlatten);
      if (resolved.queryConditions && resolved.queryConditions.length > 0) {
        query.$or = resolved.queryConditions;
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

    // Fetch Sales (Deals) for Search
    const saleQuery = { ...query };
    delete saleQuery.isActive;
    delete saleQuery.isApproved;
    if (saleQuery.price) {
      saleQuery.discountPrice = saleQuery.price;
      delete saleQuery.price;
    }
    
    const saleNow = new Date();
    saleQuery.$and = [
      ...(Array.isArray(saleQuery.$and) ? saleQuery.$and : []),
      {
        $or: [
          { saleEnd: { $exists: false } },
          { saleEnd: null },
          { saleEnd: { $gte: saleNow } },
        ],
      },
    ];

    let saleDbQuery = Sale.find(saleQuery)
      .select("-reviews")
      .populate("vendorId", "role subscription name isSystemVendor storeType");

    if (searchQuery && searchQuery.trim()) {
      saleDbQuery = saleDbQuery.sort({ score: { $meta: "textScore" } });
    }

    let sales = await saleDbQuery.lean();
    sales = sales.map(s => ({
      ...s,
      isSale: true,
      price: s.discountPrice || s.originalPrice,
    }));

    products = [...products, ...sales];

    // Score every product
    const todaySeed = new Date().toISOString().split("T")[0];
    products = products.map((p) => {
      const plan = p.vendorId?.subscription?.plan || "free";

      const scores = this.computeScore(
          p,
          p.isOfficialProduct || p.isAdminProduct || p.vendorId?.isSystemVendor || false,
          plan
      );
      
      const seededHash = parseInt(crypto.createHash('md5').update(todaySeed + p._id.toString()).digest('hex').slice(0, 8), 16);
      
      return {
        ...p,
        vendorId: p.vendorId,
        tierScore: scores.tierScore,
        organicScore: scores.organicScore,
        rankingScore: scores.tierScore + scores.organicScore,
        _seededHash: seededHash,
      };
    });

    // Sort descending by rank score (Tier -> Hash -> Organic)
    products.sort((a, b) => {
      if (b.tierScore !== a.tierScore) {
        return b.tierScore - a.tierScore;
      }
      if (a._seededHash !== b._seededHash) {
        return b._seededHash - a._seededHash;
      }
      return b.organicScore - a.organicScore;
    });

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
    const saleSlugs = query.__saleSlugs;
    if (query.__saleSlugs) delete query.__saleSlugs;

    // 1. Fetch Products
    let products = await Product.find(query)
      .select("-reviews")
      .populate("vendorId", "role subscription name")
      .lean();

    // 2. Fetch Sales (Deals)
    const saleQuery = { ...query };
    if (saleSlugs) saleQuery.__saleSlugs = saleSlugs;
    delete saleQuery.isActive;
    delete saleQuery.isApproved;
    if (saleQuery.discountPercent) delete saleQuery.discountPercent;
    
    if (saleQuery.price) {
      saleQuery.discountPrice = saleQuery.price;
      delete saleQuery.price;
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

    const saleNow = new Date();
    saleQuery.$and = [
      ...(Array.isArray(saleQuery.$and) ? saleQuery.$and : []),
      {
        $or: [
          { saleEnd: { $exists: false } },
          { saleEnd: null },
          { saleEnd: { $gte: saleNow } },
        ],
      },
    ];

    let sales = await Sale.find(saleQuery)
      .select("-reviews")
      .populate("vendorId", "role subscription name")
      .lean();

    sales = sales.map(s => ({
      ...s,
      isSale: true,
      price: s.discountPrice || s.originalPrice,
    }));

    // 3. Merge
    let merged = [...products, ...sales];

    // 4. Sort in memory
    merged.sort((a, b) => {
      switch (sortBy) {
        case 'price_asc':
          return (a.price || 0) - (b.price || 0);
        case 'price_desc':
          return (b.price || 0) - (a.price || 0);
        case 'rating':
          if ((b.rating || 0) !== (a.rating || 0)) return (b.rating || 0) - (a.rating || 0);
          return (b.numReviews || 0) - (a.numReviews || 0);
        case 'best_selling':
          return (b.totalSales || 0) - (a.totalSales || 0);
        case 'newest':
        default:
          return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
      }
    });

    // 5. Paginate
    const total = merged.length;
    const skip = (page - 1) * limit;
    const paginated = merged.slice(skip, skip + limit);

    return {
      products: paginated,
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
  async _resolveCategoryIds(cats, flatten = false) {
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

    const fetchNodes = async (regexes, exactIds) => {
      const q = {};
      if (regexes) q.$or = [{ slug: { $in: regexes } }, { name: { $in: regexes } }];
      if (exactIds) q._id = { $in: exactIds };
      if (!regexes && !exactIds) return { m: [], s: [], ss: [] };

      const [m, s, ss] = await Promise.all([
         MainCategory.find(q).select('_id slug name').lean(),
         SubCategory.find(q).select('_id slug name mainCategory').lean(),
         SubSubCategory.find(q).select('_id slug name subCategory').populate('subCategory', 'mainCategory').lean()
      ]);
      return { m, s, ss };
    };

    let mFound = [], sFound = [], ssFound = [];

    if (slugsToLookup.length > 0) {
      const regexes = slugsToLookup.map(slug => new RegExp(`^${escapeRegex(slug)}$`, 'i'));
      const res = await fetchNodes(regexes, null);
      mFound.push(...res.m);
      sFound.push(...res.s);
      ssFound.push(...res.ss);
    }
    
    if (idsToLookup.length > 0) {
      const res = await fetchNodes(null, idsToLookup);
      mFound.push(...res.m);
      sFound.push(...res.s);
      ssFound.push(...res.ss);
    }

    const nodeMap = new Map();
    mFound.forEach(doc => nodeMap.set(doc._id.toString(), { ...doc, level: 'mainCategory' }));
    sFound.forEach(doc => nodeMap.set(doc._id.toString(), { ...doc, level: 'subCategory' }));
    ssFound.forEach(doc => nodeMap.set(doc._id.toString(), { ...doc, level: 'subSubCategory' }));
    
    const allFoundNodes = Array.from(nodeMap.values());
    const uniqueIds = [];
    
    allFoundNodes.forEach(doc => {
      uniqueIds.push(doc._id);
      if (doc.slug) slugs.push(doc.slug.toLowerCase());
    });

    const defaultQueryConditions = [
        { mainCategory: { $in: uniqueIds } },
        { subCategory: { $in: uniqueIds } },
        { subSubCategory: { $in: uniqueIds } }
    ];

    if (flatten || allFoundNodes.length === 0) {
        return { ids: uniqueIds, slugs: [...new Set(slugs)], queryConditions: defaultQueryConditions };
    }

    // --- Connected Components Logic ---
    const inputNodes = allFoundNodes.map(doc => {
        const ancestors = [doc._id.toString()];
        if (doc.level === 'subCategory' && doc.mainCategory) {
            ancestors.push(doc.mainCategory.toString());
        }
        if (doc.level === 'subSubCategory' && doc.subCategory) {
            ancestors.push(doc.subCategory._id.toString());
            if (doc.subCategory.mainCategory) {
                ancestors.push(doc.subCategory.mainCategory.toString());
            }
        }
        return { id: doc._id.toString(), level: doc.level, ancestors };
    });

    function shareAncestry(nodeA, nodeB) {
        return nodeA.ancestors.includes(nodeB.id) || nodeB.ancestors.includes(nodeA.id);
    }

    const components = [];
    for (const node of inputNodes) {
        components.push([node]);
    }

    let changed = true;
    while(changed) {
        changed = false;
        for (let i = 0; i < components.length; i++) {
            for (let j = i + 1; j < components.length; j++) {
                const connected = components[i].some(ni => components[j].some(nj => shareAncestry(ni, nj)));
                if (connected) {
                    components[i] = components[i].concat(components[j]);
                    components.splice(j, 1);
                    changed = true;
                    break;
                }
            }
            if(changed) break;
        }
    }

    const finalQueryConditions = [];
    for (const comp of components) {
        const deepestInComp = comp.filter(node => {
            return !comp.some(otherNode => 
                otherNode.id !== node.id && otherNode.ancestors.includes(node.id)
            );
        });
        
        const levelGroups = { mainCategory: [], subCategory: [], subSubCategory: [] };
        deepestInComp.forEach(n => {
            levelGroups[n.level].push(new mongoose.Types.ObjectId(n.id));
        });
        
        if (levelGroups.mainCategory.length) finalQueryConditions.push({ mainCategory: { $in: levelGroups.mainCategory } });
        if (levelGroups.subCategory.length) finalQueryConditions.push({ subCategory: { $in: levelGroups.subCategory } });
        if (levelGroups.subSubCategory.length) finalQueryConditions.push({ subSubCategory: { $in: levelGroups.subSubCategory } });
    }

    return { 
        ids: uniqueIds, 
        slugs: [...new Set(slugs)], 
        queryConditions: finalQueryConditions 
    };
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

    return {
      tierScore: score,
      organicScore: Math.round(organicScore)
    };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Convenience helpers (unchanged from original, kept for other routes)
  // ─────────────────────────────────────────────────────────────────────────

  async getBestSellers(limit = 20, options = {}) {
    const query = addStockFilter({ isActive: true, isApproved: true, totalSales: { $gt: 0 } });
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
    const query = addStockFilter({
      isActive: true,
      isApproved: true,
      createdAt: { $gte: thirtyDaysAgo },
      $or: [
        { viewCount: { $gt: 100 } },
        { wishlistCount: { $gt: 10 } },
        { totalSales: { $gt: 5 } },
      ],
    });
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
    const query = addStockFilter({
      isActive: true,
      isApproved: true,
      rating: { $gte: 4 },
      numReviews: { $gte: 5 },
    });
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
    const query = addStockFilter({
      isActive: true,
      isApproved: true,
      createdAt: { $gte: thirtyDaysAgo },
    });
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

    const products = await Product.find(addStockFilter({
      isActive: true,
      isApproved: true,
      mainCategory: { $in: [...interestCategories] },
    }))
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

    const products = await Product.find(addStockFilter({
      _id: { $in: sorted },
      isActive: true,
    }))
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

    const similar = await Product.find(addStockFilter({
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
    }))
      .select("-reviews")
      .sort({ rating: -1, totalSales: -1 })
      .limit(limit)
      .lean();

    return similar;
  }
}

module.exports = new RankingEngine();