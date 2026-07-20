const asyncHandler = require("express-async-handler");
const axios = require("axios");
const Vendor = require("../models/vendorModel");
const Product = require("../models/productModel");
const ProductBoost = require("../models/productBoostModel");
const SiteSetting = require("../models/siteSettingModel");
const Sale = require("../models/saleModel");

// Helper to get boost tiers
const getBoostTiers = async () => {
  const settings = await SiteSetting.findOne();
  return settings?.boostTiers || {
    basic: { price: 1000, durationDays: 7, rankingBonus: 25000, label: "Boosted" },
    standard: { price: 1800, durationDays: 14, rankingBonus: 50000, label: "Popular" },
    premium: { price: 3500, durationDays: 30, rankingBonus: 100000, label: "Featured" }
  };
};

/**
 * Initiate Paystack payment for a product boost
 * Route: POST /api/boosts/initiate
 * Access: Private (Vendor)
 */
const initiateBoostPayment = asyncHandler(async (req, res) => {
  const { productId, tier } = req.body;
  const vendorId = req.vendor._id;

  if (!productId) {
    res.status(400);
    throw new Error("Product ID is required");
  }

  let product = await Product.findOne({ _id: productId, vendorId });
  let isSale = false;
  if (!product) {
    product = await Sale.findOne({ _id: productId, vendorId });
    if (product) {
      isSale = true;
    }
  }

  if (!product) {
    res.status(404);
    throw new Error(`Product or Sale not found or doesn't belong to you. productId: ${productId}, vendorId: ${vendorId}`);
  }

  // Prevent double initiation if already actively boosted
  if (product.activeBoost && product.activeBoost.status === 'active' && new Date(product.activeBoost.expiresAt) > new Date()) {
    res.status(400);
    throw new Error("Item is already boosted. Please wait for current boost to expire.");
  }

  const boostTiers = await getBoostTiers();
  const selectedTier = boostTiers[tier];
  if (!selectedTier) {
    res.status(400);
    throw new Error("Invalid boost tier selected");
  }

  const vendor = await Vendor.findById(vendorId);

  // Initialize Paystack
  const amountInKobo = selectedTier.price * 100;
  
  try {
    const response = await axios.post(
      "https://api.paystack.co/transaction/initialize",
      {
        email: vendor.email,
        amount: amountInKobo,
        callback_url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/vendor/promotions`,
        metadata: {
          paymentType: "product_boost",
          vendorId: vendor._id.toString(),
          productId: product._id.toString(),
          itemType: isSale ? "sale" : "product",
          tier,
          pricePaid: selectedTier.price,
          rankingBonus: selectedTier.rankingBonus,
          durationDays: selectedTier.durationDays,
          label: selectedTier.label
        }
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
          "Content-Type": "application/json"
        }
      }
    );

    res.status(200).json({
      success: true,
      authorizationUrl: response.data.data.authorization_url,
      reference: response.data.data.reference
    });
  } catch (error) {
    console.error("Paystack Init Error:", error.response?.data || error.message);
    res.status(500);
    throw new Error("Payment gateway error");
  }
});

/**
 * Purchase a product boost using a Promo Credit
 * Route: POST /api/boosts/credit
 * Access: Private (Vendor)
 */
const purchaseBoostWithCredit = asyncHandler(async (req, res) => {
  const { productId } = req.body;
  const vendorId = req.vendor._id;
  const tier = "basic"; // Credits are strictly for the basic tier

  let product = await Product.findOne({ _id: productId, vendorId });
  let isSale = false;
  if (!product) {
    product = await Sale.findOne({ _id: productId, vendorId });
    if (product) {
      isSale = true;
    }
  }

  if (!product) {
    res.status(404);
    throw new Error("Product or Sale not found or doesn't belong to you");
  }

  // Prevent double initiation if already actively boosted
  if (product.activeBoost && product.activeBoost.status === 'active' && new Date(product.activeBoost.expiresAt) > new Date()) {
    res.status(400);
    throw new Error("Item is already boosted.");
  }

  const boostTiers = await getBoostTiers();
  const selectedTier = boostTiers[tier];

  // ATOMIC DEDUCTION to prevent double-spending
  const vendor = await Vendor.findOneAndUpdate(
    { _id: vendorId, promoCredits: { $gte: 1 } },
    { $inc: { promoCredits: -1 } },
    { new: true }
  );

  if (!vendor) {
    res.status(400);
    throw new Error("Insufficient promo credits or concurrent transaction error");
  }

  // Calculate expiration
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + selectedTier.durationDays);

  // Log the boost
  await ProductBoost.create({
    vendorId,
    productId,
    tier,
    pricePaid: 0,
    rankingBonus: selectedTier.rankingBonus,
    paidWith: 'promo_credit',
    expiresAt,
    status: 'active'
  });

  // Update product activeBoost
  product.activeBoost = {
    tier,
    label: selectedTier.label,
    rankingBonus: selectedTier.rankingBonus,
    expiresAt,
    status: 'active'
  };
  await product.save();

  res.status(200).json({
    success: true,
    message: "Boost activated using promo credit!",
    promoCreditsRemaining: vendor.promoCredits,
    product
  });
});

/**
 * Admin: Cancel an active boost
 * Route: POST /api/boosts/:id/cancel
 * Access: Private (Admin)
 */
const cancelBoost = asyncHandler(async (req, res) => {
  const boost = await ProductBoost.findById(req.params.id);
  if (!boost) {
    res.status(404);
    throw new Error("Boost not found");
  }

  boost.status = 'cancelled';
  await boost.save();

  const product = await Product.findById(boost.productId);
  if (product && product.activeBoost && product.activeBoost.status === 'active') {
    product.activeBoost.status = 'cancelled';
    await product.save();
  }

  res.status(200).json({ success: true, message: "Boost cancelled successfully" });
});

/**
 * Admin: Get all boosts
 * Route: GET /api/boosts
 * Access: Private (Admin)
 */
const getAdminBoosts = asyncHandler(async (req, res) => {
  const boosts = await ProductBoost.find()
    .populate("vendorId", "name storeName")
    .populate("productId", "name image")
    .sort("-createdAt");

  res.status(200).json({ success: true, boosts });
});

/**
 * Public: Get boosted products for homepage
 * Route: GET /api/boosts/active
 * Access: Public
 */
const getActiveBoosts = asyncHandler(async (req, res) => {
  const limit = parseInt(req.query.limit) || 10;
  
  // Find products that have an active boost in the future
  const products = await Product.find({
    "activeBoost.status": "active",
    "activeBoost.expiresAt": { $gt: new Date() }
  })
  .populate("vendorId", "name storeName")
  .populate("category")
  .limit(limit)
  .sort("-activeBoost.rankingBonus"); // Highest bonus first

  res.status(200).json({ success: true, products });
});

module.exports = {
  initiateBoostPayment,
  purchaseBoostWithCredit,
  cancelBoost,
  getAdminBoosts,
  getActiveBoosts
};
