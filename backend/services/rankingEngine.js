/**
 * Marketplace Ranking Engine
 * 
 * Computes product ranking scores for homepage, search, and recommendation feeds.
 * 
 * score = sponsorship_weight + sales_weight + review_weight + 
 *         conversion_weight + engagement_weight + freshness_weight
 */

const Product = require("../models/productModel");
const VendorSubscription = require("../models/vendorSubscriptionModel");

const SUBSCRIPTION_MULTIPLIERS = {
  free: 1.0,
  starter: 1.2,
  growth: 1.5,
  business: 2.0,
  premium: 3.0,
};

const SPONSORED_BOOST = {
  free: 0,
  starter: 10,
  growth: 25,
  business: 50,
  premium: 100,
};

const WEIGHTS = {
  SPONSORSHIP: 10000,
  FEATURED: 5000,
  BEST_SELLER: 3000,
  TRENDING: 2000,
  TOP_RATED: 1500,
  NEW_ARRIVAL: 1000,
  SALES_PER_UNIT: 10,
  RATING: 100,
  VIEWS: 0.1,
  WISHLIST: 2,
  REVIEW: 3,
  ENGAGEMENT: 5,
  FRESHNESS: 50, // per day since creation (decays over time)
  CONVERSION: 200,
  SUBSCRIPTION_TIER: 1000, // base weight before multiplier
  SPONSORED_BOOST: 500, // per boost point
  VENDOR_TRUST: 500,
};

class RankingEngine {
  /**
   * Get ranked products for the homepage
   */
  async getHomepageProducts(options = {}) {
    const {
      limit = 50,
      page = 1,
      category,
      excludeSponsored = false,
    } = options;

    const query = { isActive: true, isApproved: true };
    if (category) query.mainCategory = category;

    let products = await Product.find(query)
      .select("name price compareAtPrice images rating numReviews totalSales viewCount wishlistCount isSponsored isFeatured badge engagementScore conversionRate createdAt searchScore discountPercent slug")
      .lean();

    // Score and sort
    products = products
      .map((p) => ({
        ...p,
        rankingScore: this.computeScore(p),
      }))
      .sort((a, b) => b.rankingScore - a.rankingScore);

    // Remove sponsored from organic results if requested
    if (excludeSponsored) {
      products = products.filter((p) => !p.isSponsored);
    }

    const total = products.length;
    const skip = (page - 1) * limit;
    const paginated = products.slice(skip, skip + limit);

    return {
      products: paginated,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Compute the ranking score for a single product
   * Incorporates subscription tier multiplier and sponsored boost
   */
  computeScore(product, vendorSub) {
    const {
      isSponsored = false,
      sponsorshipPackage = "none",
      isFeatured = false,
      totalSales = 0,
      rating = 0,
      numReviews = 0,
      viewCount = 0,
      wishlistCount = 0,
      engagementScore = 0,
      conversionRate = 0,
      createdAt,
      badge,
      vendorId,
    } = product;

    let score = 0;

    // 1. Sponsorship weight
    if (isSponsored) {
      const packageMultiplier = {
        bronze: 1,
        silver: 2,
        gold: 3,
        platinum: 5,
        none: 0,
      };
      score += WEIGHTS.SPONSORSHIP * (packageMultiplier[sponsorshipPackage] || 1);
    }

    // 2. Featured weight
    if (isFeatured) {
      score += WEIGHTS.FEATURED;
    }

    // 3. Badge weight
    if (badge) {
      const badgeWeights = {
        best_seller: WEIGHTS.BEST_SELLER,
        trending: WEIGHTS.TRENDING,
        top_rated: WEIGHTS.TOP_RATED,
        hot: WEIGHTS.NEW_ARRIVAL,
        new_arrival: WEIGHTS.NEW_ARRIVAL,
        limited: WEIGHTS.NEW_ARRIVAL,
      };
      score += badgeWeights[badge] || 0;
    }

    // 4. Sales weight (diminishing returns)
    score += Math.min(totalSales * WEIGHTS.SALES_PER_UNIT, 5000);

    // 5. Rating weight
    score += rating * WEIGHTS.RATING;

    // 6. Review count weight
    score += Math.min(numReviews * WEIGHTS.REVIEW, 2000);

    // 7. View count weight
    score += viewCount * WEIGHTS.VIEWS;

    // 8. Wishlist count weight
    score += wishlistCount * WEIGHTS.WISHLIST;

    // 9. Engagement score
    score += engagementScore * WEIGHTS.ENGAGEMENT;

    // 10. Conversion rate weight
    score += conversionRate * WEIGHTS.CONVERSION;

    // 11. Freshness (newer products get a boost that decays over time)
    if (createdAt) {
      const daysSinceCreation = (Date.now() - new Date(createdAt).getTime()) / (1000 * 60 * 60 * 24);
      const freshnessBoost = Math.max(0, WEIGHTS.FRESHNESS * (30 - daysSinceCreation));
      score += freshnessBoost;
    }

    // ========== SUBSCRIPTION TIER MULTIPLIER ==========
    // This is the critical marketplace impact of the subscription system
    // Higher tier = higher score multiplier applied to all weighted components
    const planSlug = vendorSub?.planSlug || "free";
    const tierMultiplier = SUBSCRIPTION_MULTIPLIERS[planSlug] || 1.0;
    
    // Apply tier multiplier to the accumulated organic score (excl pure sponsorships)
    // This means FREE = 1.0x, PREMIUM = 3.0x
    score = Math.round(score * tierMultiplier);

    // ========== SUBSCRIPTION SPONSORED BOOST (additive) ==========
    const sponsoredBoostValue = SPONSORED_BOOST[planSlug] || 0;
    score += sponsoredBoostValue * WEIGHTS.SPONSORED_BOOST;

    // ========== VENDOR TRUST SCORE ==========
    // Higher tier vendors get a trust boost
    const trustBoostMap = { free: 0, starter: 1, growth: 2, business: 4, premium: 6 };
    score += (trustBoostMap[planSlug] || 0) * WEIGHTS.VENDOR_TRUST;

    return Math.round(score);
  }

  /**
   * Get best-selling products
   */
  async getBestSellers(limit = 20, options = {}) {
    const query = { isActive: true, isApproved: true, totalSales: { $gt: 0 } };
    if (options.category) query.mainCategory = options.category;
    if (options.vendorId) query.vendorId = options.vendorId;

    const products = await Product.find(query)
      .sort({ totalSales: -1, rating: -1 })
      .limit(limit)
      .lean();

    return products.map((p) => ({
      ...p,
      badge: "best_seller",
    }));
  }

  /**
   * Get trending products (high engagement in short time)
   */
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
    if (options.category) query.mainCategory = options.category;

    const products = await Product.find(query)
      .sort({ engagementScore: -1, viewCount: -1, createdAt: -1 })
      .limit(limit)
      .lean();

    return products.map((p) => ({
      ...p,
      badge: "trending",
    }));
  }

  /**
   * Get top-rated products
   */
  async getTopRated(limit = 20, options = {}) {
    const query = {
      isActive: true,
      isApproved: true,
      rating: { $gte: 4 },
      numReviews: { $gte: 5 },
    };
    if (options.category) query.mainCategory = options.category;

    const products = await Product.find(query)
      .sort({ rating: -1, numReviews: -1 })
      .limit(limit)
      .lean();

    return products.map((p) => ({
      ...p,
      badge: "top_rated",
    }));
  }

  /**
   * Get new arrivals
   */
  async getNewArrivals(limit = 20, options = {}) {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const query = {
      isActive: true,
      isApproved: true,
      createdAt: { $gte: thirtyDaysAgo },
    };
    if (options.category) query.mainCategory = options.category;

    const products = await Product.find(query)
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    return products.map((p) => ({
      ...p,
      badge: "new_arrival",
    }));
  }

  /**
   * Get personalized recommendations for a user
   * Based on browsing history, purchase history, wishlist, cart activity
   */
  async getPersonalizedRecommendations(userId, limit = 20) {
    // Get user's recent categories of interest
    const Wishlist = require("../models/wishlistModel");
    const Order = require("../models/orderModel");

    const [wishlist, orders] = await Promise.all([
      Wishlist.findOne({ user: userId }).populate("items.product", "mainCategory"),
      Order.find({ user: userId })
        .sort({ createdAt: -1 })
        .limit(20)
        .populate("items.productId", "mainCategory"),
    ]);

    // Extract categories the user is interested in
    const interestCategories = new Set();
    if (wishlist) {
      wishlist.items.forEach((item) => {
        if (item.product?.mainCategory) interestCategories.add(item.product.mainCategory.toString());
      });
    }
    if (orders) {
      orders.forEach((order) => {
        order.items.forEach((item) => {
          if (item.productId?.mainCategory) interestCategories.add(item.productId.mainCategory.toString());
        });
      });
    }

    // If no interests, return trending products
    if (interestCategories.size === 0) {
      return this.getTrending(limit);
    }

    const query = {
      isActive: true,
      isApproved: true,
      mainCategory: { $in: [...interestCategories] },
    };

    const products = await Product.find(query)
      .sort({ searchScore: -1 })
      .limit(limit)
      .lean();

    return products;
  }

  /**
   * Get frequently bought together (based on order co-occurrence)
   */
  async getFrequentlyBoughtTogether(productId, limit = 6) {
    const Order = require("../models/orderModel");

    // Find orders containing this product
    const orders = await Order.find({
      "items.productId": productId,
    }).limit(50);

    // Count co-occurrence
    const coOccurrence = new Map();
    orders.forEach((order) => {
      order.items.forEach((item) => {
        const id = item.productId?.toString();
        if (id && id !== productId.toString()) {
          coOccurrence.set(id, (coOccurrence.get(id) || 0) + item.quantity);
        }
      });
    });

    // Sort by frequency and get top N
    const sorted = [...coOccurrence.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([id]) => id);

    if (sorted.length === 0) return [];

    const products = await Product.find({
      _id: { $in: sorted },
      isActive: true,
    }).lean();

    // Preserve order from sorting
    return sorted.map((id) => products.find((p) => p._id.toString() === id)).filter(Boolean);
  }

  /**
   * Get similar products (same category, similar price)
   */
  async getSimilarProducts(productId, limit = 8) {
    const product = await Product.findById(productId).lean();
    if (!product) return [];

    const priceRange = product.price * 0.3; // 30% price range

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
      .sort({ rating: -1, totalSales: -1 })
      .limit(limit)
      .lean();

    return similar;
  }
}

module.exports = new RankingEngine();
