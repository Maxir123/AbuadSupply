# 🎓 Campus Marketplace — Master Build Specification

> **How to use this document:** Paste this entire file into Antigravity (or any AI coding agent) as the first message/project brief. It locks the tech stack, states non-negotiable rules, and gives a strict phase-by-phase build order. The agent should read the whole thing before writing any code, then execute Section 26 **one phase at a time**, stopping for your confirmation after each phase.

## 📋 Table of Contents
1. Tech Stack (Locked)
2. Assumptions & Defaults
3. Global Build Rules (Non-Negotiable)
4. Product Vision
5. User Roles & Permissions
6. Authentication & Vendor Verification
7. Product Catalog & Taxonomy
8. SKU & Variant System
9. Inventory Management
10. Ranking & Search Algorithm
11. Enterprise Enhancements
12. Cart & Checkout
13. Order & Delivery System
14. Review System
15. Payments System
16. Vendor Wallet System
17. Trust & Safety
18. Super Admin Analytics
19. Database Schema Overview
20. Security Requirements
21. Notifications
22. Advanced / Growth Features
23. Performance & Scalability
24. Suggested Project Structure
25. Environment Variables
26. Development Phases (Strict Order)
27. Output Format Expectations

---

## 1. Tech Stack (Locked)

| Layer | Technology | Notes |
|---|---|---|
| Framework | **Next.js 14+** (App Router) | Full-stack — UI + API in one app |
| Language | **TypeScript** | Every file: models, routes, services, components |
| Database | **MongoDB** + Mongoose ODM | MongoDB Atlas recommended for hosting |
| Media Storage | **Cloudinary** | Product images + vendor ID uploads (private delivery) |
| Auth | **JWT** (access + refresh) | httpOnly cookies, role embedded in payload, verified server-side |
| Payments | **Paystack** | Vendor registration fee, order payments, webhook-verified |
| Cache | **Redis** (Upstash recommended) | Ranking cache, rate limiting, checkout stock holds |
| Styling | **Tailwind CSS** | |
| Validation | **Zod** | One schema per API route/input |
| Hosting | Vercel + MongoDB Atlas + Upstash | Suggested, not mandatory |

---

## 2. Assumptions & Defaults

A few decisions were locked in where the original brief didn't specify a technology, so the agent has zero ambiguity. Change any of these before sending this to Antigravity if you'd rather go another way:

- **TypeScript over JavaScript** — safer for an AI agent to generate and maintain at this scope.
- **Next.js App Router**, not Pages Router.
- **Custom JWT auth**, not NextAuth/Auth.js — matches the original security section's explicit JWT requirement. Swap to Auth.js later if you want social login.
- **Redis added** — implied by "low-stock alerts," "rate limiting," and "caching" already in the brief, but never named as a technology.
- **Order status flow redesigned** (Section 13) — the original brief explicitly flagged this as needing a rework for multi-vendor orders.
- **Currency stored as integer kobo**, not floats, to avoid rounding errors in wallet math.

---

## 3. Global Build Rules (Non-Negotiable)

These apply to every phase, every file, every feature below.

1. **Stick to the stack.** Next.js + TypeScript + MongoDB/Mongoose + Cloudinary + Paystack + Redis + Tailwind. Don't introduce another framework, database, or storage provider without asking first.
2. **Phased delivery, no skipping.** Build in the exact order in Section 26. After each phase: stop, summarize what was built, list any assumptions made, and wait for explicit confirmation before starting the next phase.
3. **No silent scope creep.** Don't add features that aren't in this document. If something feels missing, ask — don't invent it. **Buyer↔vendor chat is explicitly excluded — do not build it.**
4. **Buy/sell asymmetry is enforced server-side, everywhere.** Anyone can register and buy with zero verification. Nobody can list a product until their vendor application is `approved`. Every product-creation and product-edit endpoint must check `vendor.verificationStatus === 'approved'` server-side — never trust a client-side role claim.
5. **Vendor approval is always a human decision.** Any automated check (e.g., the AI pass on student ID uploads) may only produce a soft signal to help admins triage faster. It must never auto-approve or auto-reject an application.
6. **Money is integer minor units (kobo).** Never floats. Every wallet credit/debit needs a reason, a reference (order/withdrawal id), and a timestamp — the ledger is append-only and auditable.
7. **Payment status is never client-settable.** Paystack webhooks must be signature-verified before any order/payment status changes. No API route may accept a `paymentStatus` value directly from a client payload.
8. **Inventory changes are atomic.** Stock reservation/decrement must use conditional MongoDB updates (`findOneAndUpdate` with a quantity check) to prevent overselling under concurrent checkouts. Reserved stock auto-releases if payment isn't completed within a short hold window.
9. **Sensitive data is locked down.** Student ID images and matric numbers: Cloudinary authenticated/private delivery, short-lived signed URLs, access restricted to `admin_worker`/`super_admin`, and every view of an ID image is logged (who, when).
10. **Every input is validated server-side** with Zod, even if it's already validated client-side.
11. **Every collection gets purposeful indexes.** Whatever fields are used to filter, sort, or search must be indexed — call the indexes out explicitly when writing each schema.
12. **Business logic lives in `/lib/services`, not in route handlers.** Route handlers parse/validate the request, call a service function, and format the response. This keeps the ranking engine, wallet math, and inventory logic independently testable.
13. **Data privacy flag:** this platform stores real student identity documents and matric numbers. Apply data-minimization and a retention/deletion policy (e.g., auto-delete ID images for rejected applications after a set window), and check this against Nigeria's NDPA/NDPR obligations before launch. This is a flag to verify with someone qualified, not legal sign-off.

---

## 4. Product Vision

Build a multi-vendor campus marketplace where:
- **Anyone** can register and buy — zero verification required.
- **Only verified vendors** can sell — gated behind an ID + payment verification flow.
- The marketplace is fast, secure, and built to scale past a single campus.
- Trust is enforced structurally: verified-purchase-only reviews, human-reviewed vendor onboarding, and an auditable payments/wallet ledger.

---

## 5. User Roles & Permissions

| Role | Buy | Sell | Verification Needed | Moderation | Full Control |
|---|---|---|---|---|---|
| Customer | ✅ | ❌ | None | ❌ | ❌ |
| Vendor | ✅ | ✅ (post-approval) | ID + matric number + registration fee | ❌ | ❌ |
| Admin Worker | ✅ | ❌ | — | ✅ | ❌ |
| Super Admin | ✅ | ❌ | — | ✅ | ✅ |

Enforce every one of these as server-side middleware on the relevant API routes — never in the UI alone.

---

## 6. Authentication & Vendor Verification

### 6.1 Customer Flow
Standard registration: name, email, phone, password (hashed with bcrypt/argon2). Email or phone OTP verification is optional but recommended. No documents required — a customer can browse and buy immediately after registering.

### 6.2 Vendor Application Flow
1. A logged-in customer applies to become a vendor.
2. Submits: full name, matric number, department, phone number.
3. Uploads their ABUAD student ID image → stored via **Cloudinary private/authenticated delivery**, never a public URL.
4. **Automated pre-check (assistive only):** run an image-classification pass (a vision-capable model call, or an image-moderation add-on if your storage provider offers one) that flags whether the upload plausibly looks like an ID/document versus an unrelated image. Attach this as `flagged: boolean` + `flagReason` on the application for the admin queue — **it does not approve or reject anything by itself.**
5. Vendor pays the registration fee via Paystack.
6. Application status = `pending`.
7. Admin (worker or super admin) reviews the ID image and application details in a moderation queue, with flagged/suspicious ones surfaced first.
8. Admin sets status to `approved` or `rejected` (with a reason, sent back to the applicant via notification).
9. On `approved`, the user's account gains vendor privileges and a `Vendor` + `Wallet` document is created.

---

## 7. Product Catalog & Taxonomy

- **Multi-level categories**: tree structure (`Electronics > Computers > Laptops > Gaming Laptops`). A product has one `mainCategory` and can belong to multiple `secondaryCategories`.
- **Global attributes**: searchable specs shared across categories (Brand, Material, Warranty, etc.) — stored as a flexible `attributes` map on the product.
- **Dynamic tax & shipping profiles**: computed from `productType` + vendor location. Keep this as a configurable `ShippingProfile` / `TaxProfile` reference rather than hardcoded logic, so rates can change without a redeploy.

| | Physical Products | Digital Products |
|---|---|---|
| Fulfillment | Shipping profile, dimensional weight, tracking | Secure, time-limited or IP-restricted download links |
| Inventory | Strict numeric tracking, warehouse location | Unlimited by default, or artificially capped for "limited editions" |
| Returns | RMA process | Auto-revoke license key / access on refund |

---

## 8. SKU & Variant System

- **Parent product**: title, description, base SEO metadata, aggregated reviews.
- **Child variants**: specific permutations (size, color, material), each with its own SKU, price override, stock, and images.
- **Smart SKU format**: `{vendorPrefix}-{categoryCode}-{productCode}-{variant1}-{variant2}` (e.g. `VEND1-APP-TSH-RED-LRG`). Generate deterministically, then check-and-retry on collision.
- **Variant-specific media**: selecting "Blue" swaps the gallery to that variant's Cloudinary images.
- **Dynamic pricing per variant**: a variant can override the parent's base price (e.g., XL costs more).
- **Barcode/UPC fields**: `gtin`, `upc`, `isbn` — optional, for future Google Shopping / warehouse-scanner integration.

---

## 9. Inventory Management

Ledger-based, not a single decrementing counter:

| State | Definition |
|---|---|
| On Hand | Total physical units in the warehouse/vendor stock |
| Reserved | Units currently in active carts or pending payment |
| Available | On Hand − Reserved (what customers see) |
| Backordered | Purchasable now, ships on restock |

- **Low-stock alerts**: automated email to the vendor when a SKU's `available` drops below a vendor-set threshold.
- **Multi-warehouse routing**: track the same SKU across a vendor's multiple fulfillment locations if they have more than one.
- **Reservation expiry**: a cron/queue job releases `reserved` stock back to `available` if payment doesn't complete within the checkout hold window (e.g., 15 minutes).

---

## 10. Ranking & Search Algorithm

Composite score, computed per product per query:

```
RankScore = (V·ω1) + (C·ω2) + (R·ω3) + S_tier
```
- **V** — Sales velocity (units sold in the last 72h, weighted higher than all-time sales)
- **C** — Conversion rate (purchases ÷ clicks)
- **R** — Review score (rating × volume, weighted)
- **S_tier** — Sponsorship multiplier (paid placement tier)
- **ω** — Tunable weights, exposed via the super-admin dashboard

### 10.1 Filters & Discovery Surfaces
- Filters: price range, category, minimum rating, brand (partial match)
- Full-text search: MongoDB text index across name, description, tags, brand, sku
- Discovery surfaces (already implemented as methods in the reference code below — reuse them): Best Sellers, Trending, Top Rated, New Arrivals, Personalized Recommendations, Frequently Bought Together, Similar Products

### 10.2 Rendering Pipeline
1. **Filter & fetch** (DB level) — match category/search, exclude inactive/out-of-stock unless backorder is enabled.
2. **Calculate organic score** — sales velocity, conversion, reviews, freshness.
3. **Inject sponsored slots** — premium-plan or paid-placement products get their tier multiplier applied on top.
4. **Format output** — UI renders "Sponsored" labels on the top paid slots, a "Best Seller" badge on the top organic scorer, then the rest of the ranked catalog.

### 10.3 Reference Implementation
The formula, tier ordering, and weight values below are already validated — **port this into `lib/services/rankingEngine.ts`** as typed, framework-agnostic functions. Drop the Express-style `require`/`module.exports`, convert to `import`/`export`, add proper TypeScript interfaces for the inputs, and call it from a Next.js Route Handler (e.g. `app/api/products/ranked/route.ts`). Keep the weight table, tier ordering (official > paid promotion > sponsorship package > badges > organic), and scoring math intact.

```javascript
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
const Vendor = require("../models/vendorModel");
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
    } = options;

    // ── Build the base MongoDB query ────────────────────────────────────────
    const query = { isActive: true, isApproved: true };

    // Category filter — supports ObjectId, slug, or comma-separated list
    if (category) {
      const cats = Array.isArray(category)
        ? category
        : String(category).split(",").map((s) => s.trim()).filter(Boolean);

      if (cats.length === 1) {
        query.mainCategory = this._buildCategoryMatch(cats[0]);
      } else if (cats.length > 1) {
        query.$or = [
          { mainCategory: { $in: cats.filter((c) => mongoose.Types.ObjectId.isValid(c)).map((c) => new mongoose.Types.ObjectId(c)) } },
          { mainCategory: { $in: cats.filter((c) => !mongoose.Types.ObjectId.isValid(c)) } },
        ];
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

    // ── Non-ranking sorts: handle at DB level for efficiency ────────────────
    if (sortBy !== "ranked") {
      return this._dbLevelSort(query, sortBy, Number(page), Number(limit));
    }

    // ── Ranking sort: fetch all matching docs, score in memory, paginate ───
    let products = await Product.find(query)
      .select("-reviews") // skip large reviews array
      .populate("vendorId", "role subscriptionPlan name isSystemVendor storeType")
      .lean();

    // Score every product
    products = products.map((p) => ({
      ...p,
      rankingScore: this.computeScore(
        p,
        // isOfficialProduct is the single source of truth.
        // Backwards-compat: also check legacy isAdminProduct for documents
        // created before Phase 2 migration.
        p.isOfficialProduct || p.isAdminProduct || p.vendorId?.isSystemVendor || false,
        p.vendorId?.subscriptionPlan || "free"
      ),
    }));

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

      if (cats.length === 1) {
        query.mainCategory = this._buildCategoryMatch(cats[0]);
      } else if (cats.length > 1) {
        query.$or = [
          { mainCategory: { $in: cats.filter((c) => mongoose.Types.ObjectId.isValid(c)).map((c) => new mongoose.Types.ObjectId(c)) } },
          { mainCategory: { $in: cats.filter((c) => !mongoose.Types.ObjectId.isValid(c)) } },
        ];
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
      .populate("vendorId", "role subscriptionPlan name isSystemVendor storeType");

    if (searchQuery && searchQuery.trim()) {
      dbQuery = dbQuery.sort({ score: { $meta: "textScore" } });
    }

    let products = await dbQuery.lean();

    // Score every product
    products = products.map((p) => ({
      ...p,
      rankingScore: this.computeScore(
        p,
        p.isOfficialProduct || p.isAdminProduct || p.vendorId?.isSystemVendor || false,
        p.vendorId?.subscriptionPlan || "free"
      ),
    }));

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
        .populate("vendorId", "role subscriptionPlan name")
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
  // PRIVATE: Build a Mongo match value for a single category token
  //          Handles both ObjectId strings and slug strings gracefully
  // ─────────────────────────────────────────────────────────────────────────
  _buildCategoryMatch(cat) {
    if (mongoose.Types.ObjectId.isValid(cat)) {
      return new mongoose.Types.ObjectId(cat);
    }
    // Fall back to case-insensitive slug match (covers legacy string storage)
    return new RegExp(`^${escapeRegex(cat)}$`, "i");
  }

  // ─────────────────────────────────────────────────────────────────────────
  // PUBLIC: Compute the ranking score for a single product document
  // ─────────────────────────────────────────────────────────────────────────
  computeScore(product, isOfficial = false, vendorPlan = "free") {
    let score = 0;
    let organicScore = 0;
    const now = new Date();

    // ── Tier 1: Official university store override ─────────────────────────
    if (isOfficial || product.isOfficialProduct || product.isAdminProduct) {
      score += WEIGHTS.OFFICIAL_PRODUCT + (product.officialPriority || 0) * OFFICIAL_PRIORITY_SCALE;
    }

    // ── Tier 2: Paid per-product promotion ────────────────────────────────
    if (product.promotedUntil && new Date(product.promotedUntil) > now) {
      score += WEIGHTS.PRODUCT_PROMOTION * (product.promotionTier || 1);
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
  // Convenience helpers
  // ─────────────────────────────────────────────────────────────────────────

  async getBestSellers(limit = 20, options = {}) {
    const query = { isActive: true, isApproved: true, totalSales: { $gt: 0 } };
    if (options.category) query.mainCategory = this._buildCategoryMatch(options.category);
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
    if (options.category) query.mainCategory = this._buildCategoryMatch(options.category);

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
    if (options.category) query.mainCategory = this._buildCategoryMatch(options.category);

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
    if (options.category) query.mainCategory = this._buildCategoryMatch(options.category);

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
```

---

## 11. Enterprise Enhancements

Bake these in from day one rather than bolting them on later:

- **Product Bundling & Kits** — vendors group multiple SKUs into a single discounted offering (e.g., "Camera + Lens + SD Card").
- **Tiered & Bulk Pricing** — "Buy 1 for ₦X, Buy 5 for ₦Y each." Needed if you plan to support B2B/bulk buyers later.
- **SEO & OpenGraph Engine** — auto-generate meta titles, canonical URLs, and JSON-LD structured data for every product page.
- **Audit Trail** — a tamper-proof log of exactly who changed a product's price or inventory, and when (separate from the wallet ledger, but same append-only principle).

---

## 12. Cart & Checkout

- Cart can hold items from multiple vendors simultaneously.
- At checkout, the cart splits into one **sub-order per vendor** (see Section 13), all paid for in a **single centralized Paystack transaction**.
- On the successful payment webhook, create the parent Order + per-vendor sub-orders atomically (Mongo transaction/session) — don't create them optimistically before payment is confirmed.

---

## 13. Order & Delivery System

### 13.1 Delivery Types
- **Campus delivery (primary):** customer selects hostel name + room number (e.g., Hostel: "Hall 3", Room: "B12").
- **External delivery:** standard address fields, for future off-campus expansion.

### 13.2 Order Fields
Every order stores: `deliveryType` (`'campus' | 'external'`), `hostelName`, `roomNumber`, `phoneNumber`, `deliveryNotes` (free text, e.g., "call on arrival"), and an `estimatedDeliveryAt` timestamp.

### 13.3 Order Status — Redesigned for Multi-Vendor Fulfillment
The original linear flow (`pending → paid → processing → out_for_delivery → delivered → complete`) can't represent one order with three vendors shipping independently. Use a **parent order + per-vendor sub-order** model instead.

**Parent order status** (rolled up from sub-orders):

```mermaid
stateDiagram-v2
    [*] --> awaiting_payment
    awaiting_payment --> payment_failed
    awaiting_payment --> paid
    paid --> in_fulfillment
    in_fulfillment --> partially_delivered
    in_fulfillment --> completed
    partially_delivered --> completed
    paid --> cancelled
    paid --> refunded
    completed --> disputed
```

**Per-vendor sub-order status** (independent per vendor):

```mermaid
stateDiagram-v2
    [*] --> pending_acceptance
    pending_acceptance --> accepted
    pending_acceptance --> rejected_by_vendor
    accepted --> processing
    processing --> out_for_delivery
    out_for_delivery --> delivered
    delivered --> completed
    delivered --> returned
    accepted --> cancelled
    returned --> refunded
```

**Roll-up rule:** parent = `completed` only when every sub-order is `completed`; parent = `partially_delivered` when some sub-orders are delivered/completed and others aren't yet. `rejected_by_vendor` on a sub-order triggers a refund for that portion only, not the whole order.

Keep a `statusHistory: [{status, changedBy, timestamp}]` array on both levels — this doubles as your audit trail.

### 13.4 Delivery Logic & UX
- Vendors handle their own delivery initially — no logistics integration yet (flagged as a future upgrade).
- Vendor can attach delivery notes per sub-order.
- Show the customer an estimated delivery time per sub-order.
- Notify the customer on: sub-order accepted, out for delivery ("vendor is on the way" if the vendor manually triggers it), delivered.

---

## 14. Review System

### 14.1 Product Reviews
Allowed only if the user purchased the product **and** that specific vendor sub-order's status is `delivered` or `completed`.

### 14.2 Vendor Reviews
Allowed only if the user bought from that vendor **and** the relevant sub-order is `completed`.

### 14.3 Anti-Fake Review Rules
- Verify purchase via the sub-order (not just "an order exists somewhere") before allowing a review.
- Enforce **one review per order-item per user** with a unique compound index (`userId + orderId + productId`).
- Flag suspicious patterns for admin review (e.g., a cluster of 5-star reviews from accounts created the same day, or a review posted seconds after delivery).

---

## 15. Payments System

- Paystack for: vendor registration fee, product purchase, and (optionally) sponsorship packages.
- **Every** payment status change is driven by a **signature-verified webhook** — never a client callback alone. The client redirect can confirm UX, but the webhook is the source of truth.
- Store the raw Paystack webhook payload per transaction for audit/dispute purposes.
- Make webhook handling idempotent — Paystack can retry deliveries; duplicate events must not double-credit anything.

---

## 16. Vendor Wallet System

- Vendor earns `subOrderAmount − platformCommission` per delivered sub-order.
- **Recommended addition (not in the original brief, added for safety):** credit the sale to `pendingBalance` on `delivered`, and only move it to `availableBalance` after a short holding window (e.g., 3–7 days) or once the review window closes without a dispute — mirrors how most marketplaces protect against returns/chargebacks.
- Vendor can view balance and request a withdrawal.
- Super Admin approves withdrawals (Paystack transfer, or bank details on file).
- Every balance change is an append-only ledger entry: `{type: 'credit'|'debit', amount, reason, relatedOrderId?, relatedWithdrawalId?, createdAt}`.

---

## 17. Trust & Safety

- **Reporting:** customers can report a vendor or a specific product; admin gets a moderation queue.
- **Vendor reputation:** track rating average, delivery success rate, and complaint rate per vendor. A simple starting formula (tune later, same style as the ranking engine):

```
ReputationScore = (avgRating × w1) + (deliverySuccessRate × w2) − (complaintRate × w3)
```

---

## 18. Super Admin Analytics

| Scope | Metrics |
|---|---|
| Product | Sales, revenue, ratings |
| Vendor | Revenue, orders, complaints |
| Platform | Daily revenue, active users, conversion rate |
| Intelligence | Top products, top vendors, trending categories, sales growth |

Consider a nightly aggregation job that writes daily snapshots to an `Analytics` collection rather than computing platform-wide metrics on every dashboard load.

---

## 19. Database Schema Overview

```typescript
// User — base identity for ALL accounts (customers, vendors, admins)
interface User {
  _id: ObjectId;
  fullName: string;
  email: string;              // unique, indexed
  phone: string;
  passwordHash: string;
  role: 'customer' | 'vendor' | 'admin_worker' | 'super_admin';
  isEmailVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// Vendor — extends a User via userId ref; only exists once someone applies
interface Vendor {
  _id: ObjectId;
  userId: ObjectId;            // ref User, indexed
  storeName: string;
  matricNumber: string;
  department: string;
  studentIdImageUrl: string;   // Cloudinary private/authenticated URL
  verificationStatus: 'pending' | 'approved' | 'rejected';
  verificationFlag?: { flagged: boolean; reason: string }; // from AI pre-check
  rejectionReason?: string;
  subscriptionPlan: 'free' | 'bronze' | 'silver' | 'gold' | 'platinum';
  isSystemVendor: boolean;     // true only for the official university store
  reputationScore: number;
  deliverySuccessRate: number;
  complaintRate: number;
  walletId: ObjectId;          // ref Wallet
  createdAt: Date;
  updatedAt: Date;
}

// Product — parent document; variants are children
interface Product {
  _id: ObjectId;
  vendorId: ObjectId;           // indexed
  name: string;
  slug: string;                 // unique, indexed
  description: string;
  mainCategory: ObjectId;       // indexed
  secondaryCategories: ObjectId[];
  brand?: string;
  attributes: Record<string, string>;
  productType: 'physical' | 'digital';
  basePrice: number;            // kobo
  images: string[];             // Cloudinary URLs
  tags: string[];
  badges: string[];             // 'best_seller' | 'trending' | 'top_rated' | ...
  isOfficialProduct: boolean;
  officialPriority: number;     // 0-100
  isSponsored: boolean;
  sponsorshipPackage?: 'bronze' | 'silver' | 'gold' | 'platinum';
  promotedUntil?: Date;
  promotionTier?: number;
  totalSales: number;
  conversionRate: number;
  rating: number;
  numReviews: number;
  viewCount: number;
  wishlistCount: number;
  engagementScore: number;
  isActive: boolean;
  isApproved: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// ProductVariant — child of Product
interface ProductVariant {
  _id: ObjectId;
  productId: ObjectId;          // indexed
  sku: string;                  // unique, indexed
  attributes: Record<string, string>; // { size: 'L', color: 'Red' }
  priceOverride?: number;       // kobo
  images?: string[];
  gtin?: string; upc?: string; isbn?: string;
  inventory: {
    onHand: number;
    reserved: number;
    backorderEnabled: boolean;
    lowStockThreshold: number;
  };
}

// Order — parent document
interface Order {
  _id: ObjectId;
  userId: ObjectId;             // indexed
  subOrders: SubOrder[];        // embedded, one per vendor
  status: 'awaiting_payment' | 'payment_failed' | 'paid' | 'in_fulfillment'
        | 'partially_delivered' | 'completed' | 'cancelled' | 'refunded' | 'disputed';
  deliveryType: 'campus' | 'external';
  hostelName?: string;
  roomNumber?: string;
  phoneNumber: string;
  deliveryNotes?: string;
  estimatedDeliveryAt?: Date;
  totalAmount: number;          // kobo
  paymentReference: string;     // Paystack ref, indexed
  statusHistory: { status: string; changedBy: ObjectId; timestamp: Date }[];
  createdAt: Date;
  updatedAt: Date;
}

interface SubOrder {
  vendorId: ObjectId;
  items: { productId: ObjectId; variantId?: ObjectId; sku: string; quantity: number; price: number }[];
  subtotal: number;             // kobo
  status: 'pending_acceptance' | 'accepted' | 'processing' | 'out_for_delivery'
        | 'delivered' | 'completed' | 'rejected_by_vendor' | 'cancelled' | 'returned' | 'refunded';
  statusHistory: { status: string; changedBy: ObjectId; timestamp: Date }[];
  deliveryNotes?: string;
}

// Review
interface Review {
  _id: ObjectId;
  userId: ObjectId;
  orderId: ObjectId;
  productId?: ObjectId;         // set for product reviews
  vendorId?: ObjectId;          // set for vendor reviews
  rating: number;                // 1-5
  comment: string;
  flagged: boolean;
  flagReason?: string;
  createdAt: Date;
}
// Unique compound index: { userId, orderId, productId } — one review per order-item

// Payment
interface Payment {
  _id: ObjectId;
  type: 'vendor_registration' | 'order_payment' | 'withdrawal';
  reference: string;            // Paystack ref, unique/indexed
  amount: number;                // kobo
  status: 'pending' | 'success' | 'failed';
  userId?: ObjectId;
  vendorId?: ObjectId;
  orderId?: ObjectId;
  webhookVerified: boolean;
  rawWebhookPayload?: Record<string, unknown>;
  createdAt: Date;
}

// Wallet
interface Wallet {
  _id: ObjectId;
  vendorId: ObjectId;            // indexed
  availableBalance: number;      // kobo
  pendingBalance: number;        // kobo
  totalEarned: number;
  totalWithdrawn: number;
}

// WalletLedgerEntry — separate collection once it grows large
interface WalletLedgerEntry {
  _id: ObjectId;
  walletId: ObjectId;            // indexed
  type: 'credit' | 'debit';
  amount: number;
  reason: string;
  relatedOrderId?: ObjectId;
  relatedWithdrawalId?: ObjectId;
  createdAt: Date;
}

// WithdrawalRequest
interface WithdrawalRequest {
  _id: ObjectId;
  vendorId: ObjectId;
  amount: number;
  status: 'pending' | 'approved' | 'rejected' | 'paid';
  requestedAt: Date;
  processedAt?: Date;
  processedBy?: ObjectId;
}

// Notification
interface Notification {
  _id: ObjectId;
  userId: ObjectId;               // indexed
  type: 'order_update' | 'vendor_approval' | 'vendor_rejection'
      | 'delivery_update' | 'low_stock' | 'withdrawal_update';
  message: string;
  isRead: boolean;
  relatedEntityId?: ObjectId;
  createdAt: Date;
}

// Report
interface Report {
  _id: ObjectId;
  reporterId: ObjectId;
  targetType: 'product' | 'vendor';
  targetId: ObjectId;
  reason: string;
  description?: string;
  status: 'pending' | 'reviewed' | 'actioned' | 'dismissed';
  createdAt: Date;
}
```

---

## 20. Security Requirements

- JWT auth: access token (short-lived, ~15 min) + refresh token (long-lived, httpOnly cookie), rotate refresh tokens on use.
- RBAC middleware on every protected route — check role AND, for vendor-only actions, `verificationStatus === 'approved'`.
- Zod validation on every request body/query.
- Redis-backed rate limiting on auth endpoints, payment endpoints, and review submission.
- Cloudinary uploads via **signed upload requests** (never expose the API secret client-side); student ID images use authenticated/private delivery with short-lived signed URLs.
- Sanitize all user-generated content before rendering (reviews, product descriptions) to prevent stored XSS.
- CSRF protection on state-changing routes if using cookie-based auth (double-submit token or same-site cookies).
- Mongoose + Zod together are your NoSQL-injection defense — never build raw `$where` queries from user input.
- Log every access to a student ID image (who viewed it, when) for audit.

---

## 21. Notifications

- Order updates (sub-order status changes)
- Vendor approval / rejection
- Delivery updates
- Low-stock alerts (to vendor)
- Withdrawal status updates

---

## 22. Advanced / Growth Features

- Wishlist
- Coupons
- Flash sales
- Product recommendations (co-purchase / category-based — reuse `getFrequentlyBoughtTogether` and `getSimilarProducts` from Section 10.3)
- Vendor ads / sponsored listings
- **Explicitly excluded:** buyer↔vendor chat system — do not build this.

---

## 23. Performance & Scalability

- MongoDB indexes on every filter/sort/search field (noted per schema in Section 19).
- Redis caching for: ranked product lists (short TTL, invalidate on relevant writes), rate-limit counters, checkout stock holds.
- Pagination everywhere — never return an unbounded array.
- Avoid N+1 populate calls — use `.lean()` and targeted `.select()`, as in the reference ranking code.

---

## 24. Suggested Project Structure

```
app/
  (public)/            → homepage, product pages, category pages, cart, checkout
  (auth)/              → login, register, vendor application
  (customer)/account/  → orders, wishlist, reviews
  (vendor)/dashboard/  → products, orders, wallet, analytics
  (admin)/             → vendor approvals, reports, platform analytics
  api/
    auth/...
    products/...
    orders/...
    payments/webhook/route.ts
    vendors/apply/route.ts
    wallet/withdraw/route.ts
lib/
  db.ts                → Mongoose connection singleton
  services/            → rankingEngine.ts, walletService.ts, inventoryService.ts,
                          notificationService.ts, subscriptionService.ts
  validators/          → Zod schemas, one per route
  middleware/          → auth.ts, rbac.ts, rateLimit.ts
models/                → User.ts, Vendor.ts, Product.ts, ProductVariant.ts, Order.ts,
                          Review.ts, Payment.ts, Wallet.ts, Notification.ts, Report.ts
types/
components/
```

---

## 25. Environment Variables

```
MONGODB_URI=
JWT_ACCESS_SECRET=
JWT_REFRESH_SECRET=
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
PAYSTACK_SECRET_KEY=
PAYSTACK_PUBLIC_KEY=
REDIS_URL=
NEXT_PUBLIC_APP_URL=
```

---

## 26. Development Phases (Strict Order)

Do not skip ahead. Stop after each phase and wait for confirmation.

1. **Project structure** — scaffold the Next.js app, folder layout (Section 24), TS config, Tailwind, lint/format setup.
2. **Database schemas** — all Mongoose models from Section 19, with indexes.
3. **Authentication** — JWT issuing/verification, RBAC middleware, register/login routes.
4. **Vendor verification system** — application flow, Cloudinary private upload, AI pre-check (assistive only), admin approval queue.
5. **Product system** — catalog, taxonomy, SKU/variants, inventory ledger.
6. **Order & delivery system** — cart splitting, parent/sub-order model, status flow from Section 13.
7. **Payment system** — Paystack integration + verified webhooks for registration fee and order payment.
8. **Review system** — verified-purchase gating, anti-fake-review rules.
9. **Analytics system** — admin metrics, daily aggregation job.
10. **Dashboards** — vendor dashboard, admin dashboard, super admin dashboard.
11. **Advanced features** — wishlist, coupons, flash sales, recommendations, sponsored listings.
12. **Security hardening** — rate limiting, input validation audit, XSS/CSRF/injection review, access logging on ID images.
13. **Deployment** — Vercel + Atlas + Upstash config, environment variables, smoke test.

---

## 27. Output Format Expectations

- Clean, production-ready TypeScript.
- Clear explanations alongside code, not just code dumps.
- Scalable architecture — business logic separated from route handlers (Rule 12).
- Confirm after each phase before moving on (Rule 2).

---

### Suggested kickoff message (paste right after this document)

> Read the full spec above. Start with Phase 1 (Project Structure) only. Stop and summarize what you built, plus any assumptions, before touching Phase 2. 🧾 Vendor Subscription & Promotion Plans
1. Subscription Tiers (Account‑Wide)
Vendors can subscribe to a monthly/quarterly/annual plan that unlocks additional features and a ranking multiplier. All plans include the base selling functionality.

Plan	Monthly Fee (₦)	Ranking Multiplier	Sponsored Boost (points)	Max Products	Priority Support	Analytics	Promo Credits (free)
Free	0	1.0×	0	10	❌	Basic	0
Bronze	5,000	1.2×	+2,000	50	❌	Basic	1
Silver	10,000	1.5×	+5,000	200	❌	Advanced	3
Gold	25,000	2.0×	+12,000	Unlimited	✅ Email	Advanced	7
Platinum	50,000	3.0×	+30,000	Unlimited	✅ Priority	Full	15
Features explained:

Ranking Multiplier – multiplies the organic score of all vendor’s products (see ranking formula).

Sponsored Boost – adds extra points to the vendor’s account‑wide sponsorship score (affects every product).

Max Products – limits total active listings. Free tier at 10, Platinum unlimited.

Priority Support – faster response from admin.

Analytics – Basic = sales summary; Advanced = product performance, conversion funnels; Full = customer insights, inventory trends.

Promo Credits – free product promotions (see next section). Each credit equals one product promotion for one week (configurable).

Subscription Management
Vendors can upgrade, downgrade (at end of billing cycle), or cancel.

Payment: via Paystack (recurring subscription, or manual monthly invoice – we recommend recurring with Paystack’s subscription API).

Grace period – if payment fails, vendor has 7 days to retry; after that account reverts to Free tier.

Admin can manually override a vendor’s plan (for testing, comped accounts).

2. Product Promotions (Per‑Product Boosts)
Vendors can boost individual products to increase visibility. Promotions are temporary (e.g., 7 days, 14 days, 30 days) and can be purchased using Promo Credits (included in paid plans) or bought separately.

Promotion Tiers (for each product)
Tier	Duration	Cost (₦)	Ranking Bonus (points)	Badge
Basic	7 days	1,000	+5,000	"Boosted"
Standard	14 days	1,800	+10,000	"Popular"
Premium	30 days	3,500	+25,000	"Featured"
Multiple promotions can be stacked? No – each product can have only one active promotion at a time, but you can renew/extend.

Promotions appear in search/category results with a “Sponsored” label (UI).

Vendors can purchase promotions via Paystack (one‑time payment) or use accumulated promo credits.

Management
Vendor dashboard shows active/expired promotions.

Admin can define/promotion pricing, durations, and bonus points globally (via Super Admin panel).

3. How Plans & Promotions Affect Ranking (Recap)
The RankingEngine applies these boosts in the computation:

Account‑wide sponsorship (sponsorshipPackage and subscriptionPlan) → adds SPONSORSHIP_PACKAGE * packageRank + subscriptionService.getSponsoredBoost(vendorPlan).

Per‑product promotion → adds PRODUCT_PROMOTION * promotionTier if promotedUntil is in the future.

Subscription multiplier (subscriptionService.getRankingMultiplier(vendorPlan)) multiplies the entire organic score.

This ensures paid plans have a clear, transparent impact on product discoverability.

4. Admin Configuration
Super Admin can:

Create/edit subscription plans (name, fee, multiplier, boost, product limit, features).

Create/edit promotion tiers (duration, cost, bonus points, label).

View revenue from subscriptions and promotions.

5. Database Changes
Add/modify collections:

SubscriptionPlan – schema for plans (name, fee, multiplier, boost, maxProducts, supportLevel, analyticsLevel, promoCredits).

Vendor – add fields: subscriptionPlan: { type: String, enum: ['free','bronze','silver','gold','platinum'], default: 'free' }, subscriptionExpiry: Date, subscriptionCredits: Number (remaining promo credits from plan).

Product – add fields: promotedUntil: Date, promotionTier: Number (1,2,3 for basic/standard/premium), isSponsored: Boolean (legacy, can be derived from promotedUntil).

PromotionPurchase (optional) – track promotion orders.

6. Implementation Notes
Use Paystack’s subscription API for recurring billing. Store subscriptionCode on the Vendor document for webhook handling.

For one‑time promo purchases, use Paystack’s transaction API and verify via webhook.

Notify vendors when subscription expires or promotion is about to end (email + in‑app notification). add deliv
🚀 AbuadSupply Version 2 Expansion Prompt

The core marketplace has already been completed according to the original specification. Do NOT rewrite or break existing functionality. Extend the current codebase while preserving backwards compatibility.

Follow these rules:

* Do not modify existing APIs unless required.
* Maintain the existing project architecture.
* Use the same tech stack:
    * Next.js 14+
    * TypeScript
    * MongoDB
    * Mongoose
    * Cloudinary
    * Redis
    * Paystack
    * Tailwind CSS
* Every new feature must be production-ready.
* Every database change must include migrations if necessary.
* Every new API must include Zod validation.
* Every feature must respect the RBAC system already implemented.
* Build each section one at a time and wait for confirmation before moving to the next.

⸻

Phase 1 — Advanced Delivery Management

Replace the simple vendor delivery system with a scalable logistics module.

Implement:

* Rider accounts
* Rider dashboard
* Rider assignment
* Delivery tracking
* GPS-ready architecture
* Delivery OTP verification
* Delivery proof photo
* Delivery signature
* Failed delivery workflow
* Delivery cancellation
* Delivery rescheduling
* Rider performance analytics
* Delivery history
* Estimated delivery calculations
* Delivery notifications

Future-proof the system for third-party logistics providers.

⸻

Phase 2 — Enterprise Returns & Refund Center

Create a full return management system.

Include:

* Return requests
* Return reasons
* Evidence upload
* Admin review
* Vendor review
* Return approvals
* Return rejection
* Partial refunds
* Full refunds
* Automatic wallet adjustments
* Refund history
* Return analytics

⸻

Phase 3 — Dispute Resolution System

Implement:

* Customer disputes
* Vendor responses
* Evidence uploads
* Internal dispute messaging
* Admin decision system
* Refund execution
* Appeal system
* Dispute history
* Fraud detection flags

Chat must exist ONLY inside disputes.

Do not build general buyer-vendor chat.

⸻

Phase 4 — Customer Wallet

Create a customer wallet.

Support:

* Refund storage
* Cashback
* Gift cards
* Promotional credits
* Wallet transfers from refunds
* Wallet payment during checkout
* Wallet transaction history

Maintain a complete ledger.

⸻

Phase 5 — Loyalty & Rewards

Implement:

Points system

VIP Levels

Silver

Gold

Diamond

Reward calculations

Referral bonuses

Milestone rewards

Purchase rewards

Birthday rewards

Loyalty analytics

⸻

Phase 6 — Referral System

Create a referral engine.

Support:

Referral codes

Referral tracking

Reward distribution

Fraud prevention

Referral analytics

Referral leaderboard

⸻

Phase 7 — Enterprise Coupon Engine

Expand coupons into a full promotion engine.

Support:

Vendor coupons

Platform coupons

Category coupons

Brand coupons

Minimum spend

First purchase

Free shipping

Percentage discount

Fixed discount

Buy X Get Y

Limited quantity

Scheduled campaigns

Coupon analytics

⸻

Phase 8 — AI Marketplace Assistant

Implement AI-powered tools.

For Vendors:

AI title generator

AI product description generator

SEO generator

Keyword generator

Tag generator

Automatic category suggestion

Price recommendation

Duplicate product detection

Spam detection

Image quality checker

Scam detection

For Customers:

Smart recommendations

Recently viewed

Continue shopping

Frequently bought together

Recommended for your faculty

Recommended for your department

Trending in hostel

Trending on campus

⸻

Phase 9 — Marketing Suite

Create:

Email campaigns

Push notifications

Announcement banners

Homepage sliders

Flash sale scheduler

Campaign scheduler

Marketing analytics

Customer segmentation

⸻

Phase 10 — Enterprise Search

Upgrade search with:

Autocomplete

Search suggestions

Synonyms

Typo correction

Image search architecture

Voice search architecture

Trending searches

Popular searches

Search analytics

⸻

Phase 11 — Advanced Analytics

Expand the Super Admin dashboard.

Include:

Revenue

Profit

Commission

Vendor revenue

Vendor growth

Sales growth

Sales forecasting

Inventory forecasting

Customer lifetime value

Customer retention

Repeat purchases

Daily active users

Monthly active users

Top vendors

Worst vendors

Top products

Worst products

Top categories

Hostel sales

Faculty sales

Department sales

Campus heatmaps

Revenue trends

Conversion funnels

Abandoned cart analytics

Refund analytics

Return analytics

Complaint analytics

Promotion performance

Subscription revenue

Platform KPIs

Generate charts and downloadable reports.

⸻

Phase 12 — Dynamic Platform Configuration

Everything below must be editable from the Super Admin dashboard without modifying code.

Commission percentage

Vendor registration fee

Subscription pricing

Promotion pricing

Delivery fees

Homepage banners

Homepage layout

Announcement banners

Notification templates

Email templates

Tax settings

Maintenance mode

Feature flags

Ranking algorithm weights

Recommendation weights

Review thresholds

Wallet settings

Reward settings

Coupon rules

Platform branding

⸻

Phase 13 — Multi-Campus Architecture

Refactor the platform to support multiple universities.

Create a Campus model.

Every entity should optionally belong to a campus.

Support:

Universities

Faculties

Departments

Hostels

Campus-specific vendors

Campus-specific products

Campus-specific delivery

Campus-specific analytics

The existing ABUAD data must remain functional after migration.

⸻

Phase 14 — Future Expansion

Prepare the architecture for:

Mobile App API

QR Code Payments

Barcode Scanner

Warehouse Support

Third-party Logistics

Internationalization

Multi-language support

AR product previews

Video products

360° product viewer

Public API

Developer SDK

GraphQL compatibility

Microservice-ready architecture

The implementation should remain modular and production-ready. And make it be able to create categories from the admin page with sub and so on

ignore any ai verification