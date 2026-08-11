const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');

const Product = require('../models/productModel');
const { generateProductDetails } = require('../controllers/productAIController');
const {
  createProduct,
  getVendorAllProducts,
  deleteProduct,
  getAllProducts,
  createProductReview,
  getProductById,
  getProductsBySubSubCategory,
  updateProduct,
  getVendorSingleProduct,
  getRankedProducts,
  getOfficialProducts, // Phase 2
  getDiscoverProducts,
  getTrending,
  getBestSellers,
  getTopRated,
  getNewArrivals,
  getRecommendations,
  getSimilarProducts,
  searchProducts,
  getFrequentlyBoughtTogether,
  adminGetAllReviews,
  adminModerateReview,
} = require('../controllers/productController');


const { isVendor, isAuthenticated } = require('../middleware/authMiddleware');
const { requireFeature } = require('../middleware/subscriptionMiddleware');

// Multer memory storage
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024,
    fieldSize: 25 * 1024 * 1024,
    files: 5,
  },
  fileFilter: function (req, file, cb) {
    const filetypes = /jpeg|jpg|png/;
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = filetypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    }
    cb(new Error('Only images are allowed (jpeg, jpg, png)'));
  },
});

// ── Search ─────────────────────────────────────────────────────────────────
router.get('/search', searchProducts);

// ── Ranked product listing (powers the /products page) ────────────────────
// GET /api/products/ranked
// Query params:
//   page, limit, category (id or slug, comma-separated), search,
//   minPrice, maxPrice, rating (1-5), sort, excludeSponsored, brand
//
// MUST stay above /:id so Express doesn't treat "ranked" as a product ID.
router.get('/ranked', getRankedProducts);

// Phase 2: Official store products — GET /api/products/official
// ?storeType=abuad_supply&category=electronics&page=1&limit=20
// Powered by RankingEngine — no manual priority sorting.
// MUST stay above /:id catch-all.
router.get('/official', getOfficialProducts);

// ── Phase 4: Ranking Engine Endpoints ─────────────────────────────────────
router.get('/discover', getDiscoverProducts);
router.get('/trending', getTrending);
router.get('/best-sellers', getBestSellers);
router.get('/top-rated', getTopRated);
router.get('/new-arrivals', getNewArrivals);
router.get('/recommendations', getRecommendations);
router.get('/:id/similar', getSimilarProducts);
router.get('/frequently-bought/:id', getFrequentlyBoughtTogether);


// ── Reviews ───────────────────────────────────────────────────────────────
router.post('/reviews', isAuthenticated, upload.array('images', 5), createProductReview);

// ── Vendor-specific ───────────────────────────────────────────────────────
router.get('/vendor/product/:id', isVendor, getVendorSingleProduct);
router.get('/:vendorId/products', getVendorAllProducts);

// ── Create / update / delete ──────────────────────────────────────────────
router.post(
  '/create-product',
  isVendor,
  upload.array('images', 5),
  requireFeature('featuredSlotGuaranteed', { ifBodyField: 'isFeatured' }),
  requireFeature('sponsoredEligibility', { ifBodyField: 'isSponsored' }),
  createProduct
);
router.put(
  '/update-product/:id',
  isVendor,
  upload.array('images', 5),
  requireFeature('featuredSlotGuaranteed', { ifBodyField: 'isFeatured' }),
  requireFeature('sponsoredEligibility', { ifBodyField: 'isSponsored' }),
  updateProduct
);
router.delete('/:id', isVendor, deleteProduct);

// ── AI-assisted product detail generation ─────────────────────────────────
router.post('/generate-details', isVendor, generateProductDetails);

// ── Generic (must stay last) ──────────────────────────────────────────────
router.get('/', async (req, res, next) => {
  if (req.query.subSubCategory) {
    return getProductsBySubSubCategory(req, res, next);
  }
  return getAllProducts(req, res, next);
});

router.get('/:id', getProductById);

module.exports = router;