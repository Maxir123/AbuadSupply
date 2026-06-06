const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const Product = require('../models/productModel'); // ✅ required for search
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
} = require('../controllers/productController');
const { isVendor, isAuthenticated } = require('../middleware/authMiddleware');

// Configure multer to use memory storage
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB per file
    fieldSize: 25 * 1024 * 1024, // 25 MB for fields
    files: 5, // Limit the number of files uploaded to 5
  },
  fileFilter: function (req, file, cb) {
    const filetypes = /jpeg|jpg|png/;
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = filetypes.test(file.mimetype);
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only images are allowed (jpeg, jpg, png)'));
    }
  },
});

// ========== SEARCH ROUTE – MUST BE BEFORE /:id ==========
router.get("/search", async (req, res) => {
  try {
    const { q } = req.query;
    if (!q || q.trim() === "") {
      return res.json({ products: [] });
    }

    const searchRegex = new RegExp(q, "i");
    const products = await Product.find({
      $or: [
        { name: searchRegex },
        { description: searchRegex },
        { mainCategory: searchRegex },
        { subCategory: searchRegex },
        { brand: searchRegex },
      ],
    })
      .select("name images discountPrice mainCategory subCategory")
      .limit(10);

    res.json({ products });
  } catch (error) {
    console.error("Search error:", error);
    res.status(500).json({ error: "Search failed" });
  }
});

// ========== GENERIC ROUTES ==========
router.get('/:id', getProductById);
router.get('/', async (req, res, next) => {
  if (req.query.subSubCategory) {
    return getProductsBySubSubCategory(req, res, next);
  }
  return getAllProducts(req, res, next);
});

// ========== VENDOR SPECIFIC ==========
router.get('/:vendorId/products', getVendorAllProducts);
router.get("/vendor/product/:id", isVendor, getVendorSingleProduct);

// ========== CREATE, UPDATE, DELETE ==========
router.post('/create-product', isVendor, upload.array("images", 5), createProduct);
router.delete('/:id', isVendor, deleteProduct);
router.put("/update-product/:id", isVendor, updateProduct);

// ========== REVIEWS ==========
router.post('/reviews', isAuthenticated, createProductReview);

module.exports = router;