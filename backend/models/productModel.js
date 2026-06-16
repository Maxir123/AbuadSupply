const mongoose = require("mongoose");
const slugify = require("slugify");

const reviewSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  name: { type: String },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, default: "" },
  title: { type: String },
  images: [{ url: String }],
  videos: [{ url: String }],
  isVerifiedPurchase: { type: Boolean, default: false },
  isFeatured: { type: Boolean, default: false },
  helpfulCount: { type: Number, default: 0 },
  helpfulUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  status: { type: String, enum: ["pending", "approved", "rejected", "flagged"], default: "pending" },
  moderationNote: String,
  createdAt: { type: Date, default: Date.now },
});

const productSchema = new mongoose.Schema(
  {
    // Core
    name: { type: String, required: true, index: true },
    slug: { type: String, unique: true },
    description: { type: String, required: true },
    shortDescription: { type: String },
    tags: [{ type: String, index: true }],
    
    // Product Type (supports all 11 types)
    productType: {
      type: String,
      enum: [
        "physical", "digital", "service", "subscription", "rental",
        "ticket", "affiliate", "auction", "crowdfunding", "bundle", "gift_card",
      ],
      default: "physical",
      required: true,
    },

    // Identifiers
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

    // Vendor
    vendorId: { type: mongoose.Schema.Types.ObjectId, ref: "Vendor", required: true, index: true },
    vendor: {
      name: String,
      avatar: { url: String, public_id: String },
      phoneNumber: String,
      email: String,
    },

    // Categorization
    mainCategory: { type: mongoose.Schema.Types.ObjectId, ref: "MainCategory", index: true },
    subCategory: { type: mongoose.Schema.Types.ObjectId, ref: "SubCategory", index: true },
    subSubCategory: { type: mongoose.Schema.Types.ObjectId, ref: "SubSubCategory", index: true },
    collections: [{ type: mongoose.Schema.Types.ObjectId, ref: "Collection" }],

    // Pricing
    price: { type: Number, required: true, index: true },
    compareAtPrice: { type: Number },
    costPrice: { type: Number },
    discountPercent: { type: Number, default: 0 },
    taxRate: { type: Number, default: 0 },
    taxClass: { type: String },

    // Inventory (simple mode - for complex use Variant + Inventory models)
    stock: { type: Number, default: 0 },
    trackQuantity: { type: Boolean, default: true },
    allowBackorder: { type: Boolean, default: false },
    lowStockThreshold: { type: Number, default: 10 },
    soldIndividually: { type: Boolean, default: false },

    // Media
    images: [{
      url: { type: String, required: true },
      alt: String,
      isPrimary: { type: Boolean, default: false },
      variantId: { type: mongoose.Schema.Types.ObjectId },
    }],
    videos: [{ url: String, type: { type: String, enum: ["youtube", "vimeo", "uploaded"] } }],
    thumbnail: { type: String },

    // SEO
    metaTitle: { type: String },
    metaDescription: { type: String },
    metaKeywords: [{ type: String }],

    // Digital Product Fields
    digitalFile: {
      url: String,
      publicId: String,
      fileSize: Number,
      mimeType: String,
      downloadLimit: { type: Number, default: 0 },
      downloadExpiry: { type: Number, default: 0 }, // days
      licenseKeyType: { type: String, enum: ["none", "single", "multi", "auto_generated"], default: "none" },
      licenseKeys: [{ key: String, isUsed: { type: Boolean, default: false }, usedBy: String }],
      watermarkEnabled: { type: Boolean, default: false },
      drmEnabled: { type: Boolean, default: false },
    },

    // Service Fields
    serviceDuration: { type: Number }, // minutes
    serviceLocation: { type: String, enum: ["vendor_location", "customer_location", "online"] },
    serviceAddress: { type: String },
    onlineMeetingUrl: { type: String },

    // Subscription Fields
    subscriptionInterval: { type: String, enum: ["day", "week", "month", "year"] },
    subscriptionIntervalCount: { type: Number, default: 1 },
    trialPeriodDays: { type: Number, default: 0 },
    billingCycles: { type: Number, default: 0 }, // 0 = unlimited
    subscriptionFeatures: [{ type: String }],

    // Rental Fields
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

    // Ticket Fields
    ticketType: { type: String, enum: ["regular", "vip", "early_bird", "group"] },
    eventDate: Date,
    eventEndDate: Date,
    venue: { name: String, address: String, city: String, country: String },
    maxTicketsPerOrder: { type: Number, default: 10 },
    availableTickets: { type: Number },

    // Affiliate Fields
    affiliateCommission: { type: Number },
    affiliateCommissionType: { type: String, enum: ["percentage", "fixed"], default: "percentage" },
    affiliateCookieDays: { type: Number, default: 30 },

    // Auction Fields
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

    // Crowdfunding Fields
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

    // Bundle Fields
    bundleItems: [{
      product: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
      quantity: { type: Number, default: 1 },
      discountPercent: { type: Number, default: 0 },
    }],
    bundlePrice: { type: Number },
    bundleSavings: { type: Number },

    // Gift Card Fields
    giftCard: {
      denomination: [Number],
      minAmount: Number,
      maxAmount: Number,
      allowCustomAmount: { type: Boolean, default: false },
      expiryDays: { type: Number, default: 365 },
      template: String,
    },

    // Attributes
    attributes: { type: Map, of: mongoose.Schema.Types.Mixed },
    specifications: [{
      name: String,
      value: String,
      group: String,
    }],

    // Variants support
    hasVariants: { type: Boolean, default: false },
    variantCount: { type: Number, default: 0 },
    variantAttributes: [{
      name: { type: String },
      values: [{ type: String }],
    }],

    // Sales & Marketing
    isFeatured: { type: Boolean, default: false, index: true },
    isSponsored: { type: Boolean, default: false },
    sponsorshipPackage: { type: String, enum: ["bronze", "silver", "gold", "platinum", "none"], default: "none" },
    sponsorshipExpiresAt: Date,
    badge: { type: String, enum: ["", "best_seller", "trending", "top_rated", "hot", "new_arrival", "limited"] },
    saleStart: Date,
    saleEnd: Date,
    isOnSale: { type: Boolean, default: false },

    // Reviews
    reviews: [reviewSchema],
    numReviews: { type: Number, default: 0 },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    ratingDistribution: {
      1: { type: Number, default: 0 },
      2: { type: Number, default: 0 },
      3: { type: Number, default: 0 },
      4: { type: Number, default: 0 },
      5: { type: Number, default: 0 },
    },

    // Statistics (for ranking)
    totalSales: { type: Number, default: 0 },
    totalRevenue: { type: Number, default: 0 },
    viewCount: { type: Number, default: 0 },
    wishlistCount: { type: Number, default: 0 },
    conversionRate: { type: Number, default: 0 },
    clickCount: { type: Number, default: 0 },
    engagementScore: { type: Number, default: 0 },
    searchScore: { type: Number, default: 0 },

    // Settings
    isActive: { type: Boolean, default: true, index: true },
    isApproved: { type: Boolean, default: false },
    isVirtual: { type: Boolean, default: false },
    requiresShipping: { type: Boolean, default: true },
    seoScore: { type: Number, default: 0 },

    // Shipping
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

    // Cross-sell / Up-sell
    crossSellProducts: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }],
    upSellProducts: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }],
    relatedProducts: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }],
    frequentlyBoughtTogether: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }],
  },
  { timestamps: true }
);

// Indexes for performance
productSchema.index({ name: "text", description: "text", tags: "text", brand: "text", sku: "text" });
productSchema.index({ price: 1, rating: -1 });
productSchema.index({ isFeatured: 1, isSponsored: 1, searchScore: -1 });
productSchema.index({ productType: 1, status: 1 });
productSchema.index({ vendorId: 1, isActive: 1 });
productSchema.index({ createdAt: -1 });
productSchema.index({ totalSales: -1 });
productSchema.index({ "auction.endDate": 1, "auction.status": 1 });
productSchema.index({ "crowdfunding.status": 1, "crowdfunding.endDate": 1 });
productSchema.index({ saleStart: 1, saleEnd: 1 });

// Pre-save: auto-compute derived fields
productSchema.pre("save", function (next) {
  // Auto-slug
  if (this.isModified("name") && !this.slug) {
    this.slug = slugify(this.name, { lower: true, strict: true });
  }

  // Discount percentage
  if (this.price && this.compareAtPrice && this.compareAtPrice > this.price) {
    this.discountPercent = Math.round((1 - this.price / this.compareAtPrice) * 100);
  }

  // On sale status
  const now = new Date();
  this.isOnSale = !!(this.saleStart && this.saleEnd && this.saleStart <= now && this.saleEnd >= now);

  // Crowdfunding percentage
  if (this.crowdfunding?.goal && this.crowdfunding.goal > 0) {
    this.crowdfunding.fundedPercentage = Math.round((this.crowdfunding.currentAmount / this.crowdfunding.goal) * 100);
  }

  // Auto-generate search score (for ranking algorithm)
  this.searchScore =
    (this.isSponsored ? 10000 : 0) +
    (this.isFeatured ? 5000 : 0) +
    (this.totalSales * 10) +
    (this.rating * 100) +
    (this.engagementScore * 5) +
    (this.viewCount * 0.1) +
    (this.wishlistCount * 2) +
    (this.numReviews * 3);

  next();
});

module.exports = mongoose.model("Product", productSchema);
