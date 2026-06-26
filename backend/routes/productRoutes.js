const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');

const Product = require('../models/productModel');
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
  getRankedProducts,               // ← NEW
} = require('../controllers/productController');

const { isVendor, isAuthenticated } = require('../middleware/authMiddleware');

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
router.get('/search', async (req, res) => {
  try {
    const { q } = req.query;
    if (!q || q.trim() === '') {
      return res.json({ products: [] });
    }

    const searchRegex = new RegExp(q, 'i');
    const products = await Product.find({
      $or: [
        { name: searchRegex },
        { description: searchRegex },
        { mainCategory: searchRegex },
        { subCategory: searchRegex },
        { brand: searchRegex },
      ],
    })
      .select('name images price compareAtPrice mainCategory subCategory')
      .limit(10);

    res.json({ products });
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ error: 'Search failed' });
  }
});

// ── Ranked product listing (powers the /products page) ────────────────────
// GET /api/products/ranked
// Query params:
//   page, limit, category (id or slug, comma-separated), search,
//   minPrice, maxPrice, rating (1-5), sort, excludeSponsored, brand
//
// MUST stay above /:id so Express doesn't treat "ranked" as a product ID.
router.get('/ranked', getRankedProducts);

// ── Reviews ───────────────────────────────────────────────────────────────
router.post('/reviews', isAuthenticated, upload.array('images', 5), createProductReview);

// ── Vendor-specific ───────────────────────────────────────────────────────
router.get('/vendor/product/:id', isVendor, getVendorSingleProduct);
router.get('/:vendorId/products', getVendorAllProducts);

// ── Create / update / delete ──────────────────────────────────────────────
router.post('/create-product', isVendor, upload.array('images', 5), createProduct);
router.put('/update-product/:id', isVendor, updateProduct);
router.delete('/:id', isVendor, deleteProduct);

// ── Generic (must stay last) ──────────────────────────────────────────────
router.get('/', async (req, res, next) => {
  if (req.query.subSubCategory) {
    return getProductsBySubSubCategory(req, res, next);
  }
  return getAllProducts(req, res, next);
});

router.get('/:id', getProductById);

module.exports = router;