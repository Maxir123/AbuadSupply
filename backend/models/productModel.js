const mongoose = require("mongoose");
const slugify = require("slugify");
// ==========================================
// 2. REVIEW SCHEMA
// ==========================================
const reviewSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  name: { type: String },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, default: "" },
  title: { type: String },
  images: [
    {
      url: { type: String, required: true },
      public_id: { type: String }, // Added for robust asset cleanup/moderation
    },
  ],
  videos: [{ url: String }],
  isVerifiedPurchase: { type: Boolean, default: false },
  isFeatured: { type: Boolean, default: false },
  helpfulCount: { type: Number, default: 0 },
  helpfulUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  status: { type: String, enum: ["pending", "approved", "rejected", "flagged"], default: "pending" },
  moderationNote: String,
  createdAt: { type: Date, default: Date.now },
});


// ==========================================
// 3. PRODUCT SCHEMA
// ==========================================
const productSchema = new mongoose.Schema(
  {
    // Core Configuration
    name: { type: String, required: true, index: true },
    slug: { type: String, unique: true },
    description: { type: String, required: true },
    shortDescription: { type: String },
    tags: [{ type: String, index: true }],
    
    // Product Type Architecture
    productType: {
      type: String,
      enum: [
        "physical", "digital", "service", "subscription", "rental",
        "ticket", "affiliate", "auction", "crowdfunding", "bundle", "gift_card",
      ],
      default: "physical",
      required: true,
    },

    // Identifiers & Spec Records
    sku: { type: String, unique: true, sparse: true },
    barcode: { type: String },
    upc: { type: String },
    ean: { type: String },
    isbn: { type: String },
    mpn: { type: String },
    brand: { type: String, index: true },
    manufacturer: { type: String },
    warranty: { type: String },
    condition: { type: String, enum: ["new", "refurbished", "used", "open_box"], default: "new" },
    countryOfOrigin: { type: String },

    // Vendor Association
    vendorId: { type: mongoose.Schema.Types.ObjectId, ref: "Vendor", required: true, index: true },
    vendor: {
      name: String,
      avatar: { url: String, public_id: String },
      phoneNumber: String,
      email: String,
    },

    // Campus Availability
    // Derived at creation from vendor.vendorType (student/faculty → on_campus, else → off_campus).
    // Vendors can override this before submitting. No schema-level default — an absent value
    // at creation time is a bug in the controller, not a valid state.
    campusAvailability: {
      type: String,
      enum: ["on_campus", "off_campus"],
      required: true,
      index: true,
    },

    // Categorization
    mainCategory: { type: mongoose.Schema.Types.ObjectId, ref: "MainCategory", index: true },
    subCategory: { type: mongoose.Schema.Types.ObjectId, ref: "SubCategory", index: true },
    subSubCategory: { type: mongoose.Schema.Types.ObjectId, ref: "SubSubCategory", index: true },
    collections: [{ type: mongoose.Schema.Types.ObjectId, ref: "Collection" }],

    // Financial Pricing Engine
    price: { type: Number, required: true, index: true },
    compareAtPrice: { type: Number },
    costPrice: { type: Number },
    discountPercent: { type: Number, default: 0 },
    taxRate: { type: Number, default: 0 },
    taxClass: { type: String },

    // Simple Inventory Configuration
    stock: { type: Number, default: 0 },
    trackQuantity: { type: Boolean, default: true },
    allowBackorder: { type: Boolean, default: false },
    lowStockThreshold: { type: Number, default: 10 },
    soldIndividually: { type: Boolean, default: false },

    // Native Media Arrays
    images: [{
      url: { type: String, required: true },
      alt: String,
      isPrimary: { type: Boolean, default: false },
      variantId: { type: mongoose.Schema.Types.ObjectId },
    }],
    videos: [{ url: String, type: { type: String, enum: ["youtube", "vimeo", "uploaded"] } }],
    thumbnail: { type: String },

    // SEO Data
    metaTitle: { type: String },
    metaDescription: { type: String },
    metaKeywords: [{ type: String }],

    // Digital Product Attributes
    digitalFile: {
      url: String,
      publicId: String,
      fileSize: Number,
      mimeType: String,
      downloadLimit: { type: Number, default: 0 },
      downloadExpiry: { type: Number, default: 0 }, 
      licenseKeyType: { type: String, enum: ["none", "single", "multi", "auto_generated"], default: "none" },
      licenseKeys: [{ key: String, isUsed: { type: Boolean, default: false }, usedBy: String }],
      watermarkEnabled: { type: Boolean, default: false },
      drmEnabled: { type: Boolean, default: false },
    },

    // Service Properties
    serviceDuration: { type: Number }, 
    serviceLocation: { type: String, enum: ["vendor_location", "customer_location", "online"] },
    serviceAddress: { type: String },
    onlineMeetingUrl: { type: String },

    // Subscription Properties
    subscriptionInterval: { type: String, enum: ["day", "week", "month", "year"] },
    subscriptionIntervalCount: { type: Number, default: 1 },
    trialPeriodDays: { type: Number, default: 0 },
    billingCycles: { type: Number, default: 0 }, 
    subscriptionFeatures: [{ type: String }],

    // Rental Specific Properties
    rentalPeriods: [{ type: String, enum: ["hourly", "daily", "weekly", "monthly"] }],
    rentalPrices: {
      hourly: Number,
      daily: Number,
      weekly: Number,
      monthly: Number,
    },
    deposit: { type: Number },
    lateFee: { type: Number },
    rentalTerms: { type: String },

    // Event Ticket Fields
    ticketType: { type: String, enum: ["regular", "vip", "early_bird", "group"] },
    eventDate: Date,
    eventEndDate: Date,
    venue: { name: String, address: String, city: String, country: String },
    maxTicketsPerOrder: { type: Number, default: 10 },
    availableTickets: { type: Number },

    // External Affiliate Configurations
    affiliateCommission: { type: Number },
    affiliateCommissionType: { type: String, enum: ["percentage", "fixed"], default: "percentage" },
    affiliateCookieDays: { type: Number, default: 30 },

    // Live Auction Setup
    auction: {
      startDate: Date,
      endDate: Date,
      reservePrice: Number,
      bidIncrement: { type: Number, default: 1 },
      startingBid: { type: Number, default: 0 },
      currentBid: { type: Number, default: 0 },
      minBid: { type: Number, default: 0 },
      bidCount: { type: Number, default: 0 },
      highestBidder: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      autoExtend: { type: Boolean, default: true },
      autoExtendMinutes: { type: Number, default: 5 },
      winner: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      status: { type: String, enum: ["pending", "active", "extended", "ended", "sold", "unsold"], default: "pending" },
    },

    // Crowdfunding Setup
    crowdfunding: {
      goal: { type: Number },
      minimumAmount: { type: Number },
      maximumAmount: { type: Number },
      currentAmount: { type: Number, default: 0 },
      backersCount: { type: Number, default: 0 },
      startDate: Date,
      endDate: Date,
      fundedPercentage: { type: Number, default: 0 },
      status: { type: String, enum: ["pending", "active", "funded", "failed", "cancelled"], default: "pending" },
      rewards: [{
        title: String,
        description: String,
        amount: Number,
        estimatedDelivery: Date,
        items: [{ name: String, quantity: Number }],
        limit: Number,
        claimed: { type: Number, default: 0 },
      }],
    },

    // Bundles
    bundleItems: [{
      product: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
      quantity: { type: Number, default: 1 },
      discountPercent: { type: Number, default: 0 },
    }],
    bundlePrice: { type: Number },
    bundleSavings: { type: Number },

    // Gift Cards
    giftCard: {
      denomination: [Number],
      minAmount: Number,
      maxAmount: Number,
      allowCustomAmount: { type: Boolean, default: false },
      expiryDays: { type: Number, default: 365 },
      template: String,
    },

    // Flexible Dynamic Mapping Attributes
    attributes: { type: Map, of: mongoose.Schema.Types.Mixed },
    specifications: [{
      name: String,
      value: String,
      group: String,
    }],

    // Product Variant Multi-Matrix
    hasVariants: { type: Boolean, default: false },
    variantCount: { type: Number, default: 0 },
    variants: [{
      size: { type: String }, // e.g. "M", "42"
      color: { type: String }, // e.g. "Red"
      colorHex: { type: String }, // e.g. "#FF0000"
      amount: { type: Number }, // Optional override price
      quantity: { type: Number, default: 0, min: 0 },
      sku: { type: String }
    }],
    variantAttributes: [{
      name: { type: String },
      values: [{ type: String }],
    }],

    // ── Internal Visibility & Promo Tiers ───────────────────────────────────
    // isOfficialProduct is the SINGLE source of truth for official store products.
    // It replaces the former isAdminProduct field. Set automatically by adminController
    // when a System Vendor creates a product. RankingEngine reads this field.
    isOfficialProduct: { type: Boolean, default: false, index: true },

    // productSource tracks the origin of the product for analytics separation
    // (official store revenue vs vendor revenue in the dashboard).
    productSource: {
      type: String,
      enum: ['vendor', 'official_store'],
      default: 'vendor',
      index: true,
    },

    // officialStoreId links back to the specific system Vendor that owns this product,
    // enabling multi-store support (ABUAD Supply, Bookshop, ICT, etc.)
    officialStoreId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      default: null,
      index: true,
    },

    // officialPriority feeds into the RankingEngine score computation.
    // Higher values surface the product higher within official results.
    // RankingEngine remains the ONLY ranking authority.
    officialPriority: { type: Number, default: 0, min: 0, max: 100 },

    promotedUntil: { type: Date, index: true }, // Per-product paid boosts
    promotionTier: { type: Number, default: 1 }, // Multiplier for the paid boost
    isFeatured: { type: Boolean, default: false, index: true },
    isSponsored: {
      type: Boolean,
      default: false,
    },
    sponsorshipPackage: {
      type: String,
      enum: ["none", "bronze", "silver", "gold", "platinum"],
      default: "none",
    },
    sponsorshipExpiresAt: Date,

    activeBoost: {
      tier: { type: String, enum: ["basic", "standard", "premium", null], default: null },
      label: { type: String, default: null },
      rankingBonus: { type: Number, default: 0 },
      expiresAt: { type: Date, default: null },
      status: { type: String, enum: ["active", "expired", "cancelled", null], default: null }
    },

    // Dynamic Badge System (Phase 2)
    // Replaces the former single-value badge enum.
    // Multiple badges can apply simultaneously. Known values:
    // 'official' | 'featured' | 'sponsored' | 'trending' | 'best_seller' |
    // 'premium_vendor' | 'flash_sale' | 'verified' | 'new' | 'limited' | 'hot' | 'top_rated'
    badges: [{ type: String }],

    // Legacy badge field retained for backwards compatibility during transition.
    // TODO: Remove after frontend migrates to badges[]
    badge: { type: String, enum: ["", "best_seller", "trending", "top_rated", "hot", "new_arrival", "limited"] },

    saleStart: Date,
    saleEnd: Date,
    isOnSale: { type: Boolean, default: false },

    // Anti-repetition tracking: updated by the home-feed fairness engine
    // each time this product appears on page 1. Used to down-weight recently
    // featured products and give other vendors a turn.
    lastFeaturedAt: { type: Date, index: true },

    // Aggregated Review Analytics
    // reviews array removed to use Review collection virtual
    numReviews: { type: Number, default: 0 },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    ratingDistribution: {
      1: { type: Number, default: 0 },
      2: { type: Number, default: 0 },
      3: { type: Number, default: 0 },
      4: { type: Number, default: 0 },
      5: { type: Number, default: 0 },
    },

    // Marketplace Operations & Ranking Algorithm Inputs
    totalSales: { type: Number, default: 0 },
    totalRevenue: { type: Number, default: 0 },
    viewCount: { type: Number, default: 0 },
    wishlistCount: { type: Number, default: 0 },
    conversionRate: { type: Number, default: 0 },
    clickCount: { type: Number, default: 0 },
    engagementScore: { type: Number, default: 0 },
    searchScore: { type: Number, default: 0 },

    // Administrative States
    isActive: { type: Boolean, default: true, index: true },
    isApproved: { type: Boolean, default: false },
    isVirtual: { type: Boolean, default: false },
    requiresShipping: { type: Boolean, default: true },
    seoScore: { type: Number, default: 0 },

    // Logistic Dimensions
    weight: { type: Number },
    weightUnit: { type: String, enum: ["g", "kg", "lb", "oz"], default: "g" },
    dimensions: {
      length: Number,
      width: Number,
      height: Number,
      unit: { type: String, enum: ["cm", "in"], default: "cm" },
    },
    shippingClass: { type: String },
    freeShipping: { type: Boolean, default: false },
    flatShippingRate: { type: Number },

    // Relations Pipeline
    crossSellProducts: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }],
    upSellProducts: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }],
    relatedProducts: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }],
    frequentlyBoughtTogether: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }],
  },
  { 
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

productSchema.virtual('reviews', {
  ref: 'Review',
  localField: '_id',
  foreignField: 'product',
});

// High-Performance Query Optimization Indexes
productSchema.index({ name: "text", description: "text", tags: "text", brand: "text", sku: "text" });
productSchema.index({ price: 1, rating: -1 });
productSchema.index({ isFeatured: 1, isSponsored: 1, promotedUntil: 1, searchScore: -1 });
productSchema.index({ productType: 1, isActive: 1 });
productSchema.index({ vendorId: 1, isActive: 1 });
productSchema.index({ createdAt: -1 });
productSchema.index({ totalSales: -1 });
productSchema.index({ "auction.endDate": 1, "auction.status": 1 });
productSchema.index({ "crowdfunding.status": 1, "crowdfunding.endDate": 1 });
productSchema.index({ saleStart: 1, saleEnd: 1 });
// Phase 2: Official store query optimisation
productSchema.index({ isOfficialProduct: 1, isActive: 1, isApproved: 1, officialPriority: -1 });
productSchema.index({ productSource: 1, isActive: 1, createdAt: -1 });
productSchema.index({ officialStoreId: 1, isActive: 1 });

// Automated Data Computations Hook Pipeline
productSchema.pre("save", function (next) {
  // Slug Generator
  if (this.isModified("name") && !this.slug) {
    this.slug = slugify(this.name, { lower: true, strict: true });
  }

  // Live Promotion Percentage Computations
  if (this.price && this.compareAtPrice && this.compareAtPrice > this.price) {
    this.discountPercent = Math.round((1 - this.price / this.compareAtPrice) * 100);
  }

  // Variant SKU Generation
  if (this.variants && this.variants.length > 0) {
    const baseSku = this.sku || this.slug || this._id.toString();
    this.variants.forEach((v) => {
      const parts = [baseSku];
      if (v.size) parts.push(v.size.replace(/\s+/g, '-'));
      if (v.color) parts.push(v.color.replace(/\s+/g, '-'));
      v.sku = parts.join('-');
    });
  }

  // Immediate Target Sale Validations
  const now = new Date();
  this.isOnSale = !!(this.saleStart && this.saleEnd && this.saleStart <= now && this.saleEnd >= now);

  // Crowdfunding Milestones Tracking Calculations
  if (this.crowdfunding?.goal && this.crowdfunding.goal > 0) {
    this.crowdfunding.fundedPercentage = Math.round((this.crowdfunding.currentAmount / this.crowdfunding.goal) * 100);
  }

  // UPDATED (Phase 2): Marketplace Ranking Algorithm Score Automation
  // Mirrors the weights used in the RankingEngine for static DB-level sorting.
  // isOfficialProduct is the single source of truth (replaces isAdminProduct).
  const isPromoted = this.promotedUntil && this.promotedUntil > now;
  
  this.searchScore =
    (this.isOfficialProduct ? 100000 + (this.officialPriority || 0) * 1000 : 0) +
    (isPromoted ? 25000 * (this.promotionTier || 1) : 0) +
    (this.isSponsored ? 10000 : 0) +
    (this.isFeatured ? 5000 : 0) +
    (this.totalSales * 15) +
    (this.conversionRate * 500) +
    (this.rating * 100) +
    (this.engagementScore * 10) +
    (this.viewCount * 0.1) +
    (this.wishlistCount * 5) +
    (this.numReviews * 5);

  next();
});

module.exports = mongoose.model("Product", productSchema);