const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const mongoose = require('mongoose');
const expressAsyncHandler = require('express-async-handler');

const Product = require('../models/productModel');
const Review = require('../models/reviewModel');
const Order = require('../models/orderModel');
const Vendor = require('../models/vendorModel');
const MainCategory = require('../models/mainCategory');
const SubCategory = require('../models/subCategory');
const SubSubCategory = require('../models/subSubCategory');
const { sanitizeRichText, escapeHtml } = require('../core/validate');
const { isValidKobo, koboToNaira } = require('../core/money');

// ── Adjust this path to wherever rankingEngine.js lives in your project ──
const rankingEngine = require('../services/rankingEngine'); // Adjust the path as needed
const skuGenerator = require('../services/skuGenerator');
const subscriptionService = require('../services/subscriptionService');
const badgeService = require('../services/badgeService');
const uploadImages = require('../utils/uploadImages');
const sendEmail = require('../utils/sendEmail');
const { buildEmailTemplate } = require('../utils/emailTemplate');

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Escape regex special characters
const escapeRegex = (str = '') => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Find category by ID or slug
const findCategory = async (model, value) => {
  if (!value) return null;
  if (mongoose.Types.ObjectId.isValid(value)) {
    return model.findById(value);
  }
  const escaped = escapeRegex(value);
  return model.findOne({ slug: new RegExp(`^${escaped}$`, 'i') });
};

// Upload images locally and return public URLs
// Removed local uploadImages in favor of utils/uploadImages

const toIdString = (value) => {
  if (!value) return '';
  if (typeof value === 'object' && value._id) return String(value._id);
  return String(value);
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/products/ranked  — ranked, filtered, paginated product listing
// ─────────────────────────────────────────────────────────────────────────────
const getRankedProducts = expressAsyncHandler(async (req, res) => {
  try {
    const {
      page = '1',
      limit = '20',
      category,        // ObjectId _id OR slug OR comma-separated list
      search,          // full-text search string
      minPrice,
      maxPrice,
      rating,          // minimum rating (1-5)
      sort = 'ranked', // "ranked"|"price_asc"|"price_desc"|"newest"|"rating"|"best_selling"
      excludeSponsored,
      brand,
      section,         // "deals"|"new"|"promoted"|"subscription"
    } = req.query;

    const result = await rankingEngine.getHomepageProducts({
      page: Math.max(1, parseInt(page, 10) || 1),
      limit: Math.min(100, Math.max(1, parseInt(limit, 10) || 20)),
      category: category || undefined,
      searchQuery: (search || '').trim(),
      minPrice: minPrice ? parseFloat(minPrice) : undefined,
      maxPrice: maxPrice ? parseFloat(maxPrice) : undefined,
      minRating: rating ? parseFloat(rating) : 0,
      sortBy: sort,
      excludeSponsored: excludeSponsored === 'true',
      brand: brand || undefined,
      section: section || undefined,
      // Session seed for stable PRNG across pages/reloads within a session.
      // Frontend passes Clerk userId (logged in) or a localStorage UUID (guest).
      sessionSeed: req.query.seed || '0',
    });

    return res.status(200).json({
      success: true,
      products: result.products,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error('getRankedProducts error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch ranked products',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/products  — create product
// ─────────────────────────────────────────────────────────────────────────────
const createProduct = expressAsyncHandler(async (req, res) => {
    const vendorId = req.vendor._id;
    const {
      mainCategory,
      subCategory,
      subSubCategory,
      brand,
      isFeatured,
      attributes: attributesRaw,
      specifications: specificationsRaw,
      name,
      description,
      originalPrice,
      discountPrice,
      stock,
      variants: variantsRaw,
    } = req.body;


  try {
    const vendor = await Vendor.findById(vendorId);

    let finalPrice = Number(req.body.price || originalPrice);
    let finalCompareAtPrice = req.body.compareAtPrice !== undefined ? Number(req.body.compareAtPrice) : (discountPrice ? Number(discountPrice) : undefined);

    // If using originalPrice/discountPrice convention, price is the selling price (lower) and compareAtPrice is the original (higher)
    if (originalPrice !== undefined) {
      const pOrig = Number(originalPrice);
      const pDisc = discountPrice ? Number(discountPrice) : 0;
      if (pDisc > 0 && pDisc < pOrig) {
        finalPrice = pDisc;
        finalCompareAtPrice = pOrig;
      } else {
        finalPrice = pOrig;
        finalCompareAtPrice = undefined;
      }
    }

    const price = Math.round(finalPrice);
    const compareAtPrice = finalCompareAtPrice !== undefined ? Math.round(finalCompareAtPrice) : undefined;
    if (!isValidKobo(price) || (compareAtPrice !== undefined && !isValidKobo(compareAtPrice))) {
      return res.status(400).json({ message: 'Prices must be valid non-negative integers in kobo.' });
    }
    let discountPercent = 0;
    if (compareAtPrice && compareAtPrice > price) {
      discountPercent = Math.round(((compareAtPrice - price) / compareAtPrice) * 100);
    }

    if (!vendor) {
      return res.status(400).json({ message: 'Vendor Id is invalid!' });
    }

    if (vendor.status !== 'approved' || vendor.isBlocked) {
      return res.status(403).json({
        message: 'Your vendor account is not approved or is blocked.',
      });
    }

    // NEW: Enforce Subscription Limits
    const limitCheck = await subscriptionService.canCreateProduct(vendorId);
    if (!limitCheck.allowed) {
      return res.status(403).json({
        message: limitCheck.reason,
      });
    }

    if (vendor.subscription?.status !== 'active') {
      return res.status(403).json({
        message: 'You need an active subscription to upload products.',
      });
    }

    // General marketplace: campusAvailability is no longer required
    // ────────────────────────────────────────────────────────────────────────

    let attributes = {};
    if (attributesRaw) {
      try {
        attributes =
          typeof attributesRaw === 'string'
            ? JSON.parse(attributesRaw)
            : attributesRaw;
      } catch {
        return res.status(400).json({ message: 'Invalid attributes format' });
      }
    }

    let parsedSpecifications = [];
    if (specificationsRaw) {
      try {
        parsedSpecifications = typeof specificationsRaw === 'string' ? JSON.parse(specificationsRaw) : specificationsRaw;
      } catch {
        return res.status(400).json({ message: 'Invalid specifications format' });
      }
    }

    let parsedVariants = [];
    if (variantsRaw) {
      try {
        parsedVariants = typeof variantsRaw === 'string' ? JSON.parse(variantsRaw) : variantsRaw;
      } catch {
        return res.status(400).json({ message: 'Invalid variants format' });
      }
    }

    const existingMainCategory = await findCategory(MainCategory, mainCategory);
    const existingSubCategory = await findCategory(SubCategory, subCategory);
    const existingSubSubCategory = await findCategory(SubSubCategory, subSubCategory);

    if (!existingMainCategory || !existingSubCategory || (subSubCategory && !existingSubSubCategory)) {
      return res.status(400).json({
        message: 'Invalid category, subcategory, or sub-subcategory ID or name',
      });
    }

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        message: 'At least one product image is required',
      });
    }

    const images = await uploadImages(req.files);

    const sku = skuGenerator.generate(vendor, existingSubCategory, { isDigital: false, hasVariants: false, uniqueId: Date.now().toString().slice(-4) });
    const barcode = skuGenerator.generateBarcode();

    const isFeatured = req.body.isFeatured === 'true' || req.body.isFeatured === true;
    const isSponsoredReq = req.body.isSponsored === 'true' || req.body.isSponsored === true;

    // NEW: Enforce Sponsored Slots Limit
    let isSponsored = false;
    let sponsorshipPackage = "none";
    if (isSponsoredReq) {
      const sponsorCheck = await subscriptionService.canSponsorProduct(vendorId);
      if (!sponsorCheck.allowed) {
        return res.status(403).json({
          message: sponsorCheck.reason,
        });
      }
      isSponsored = true;
      sponsorshipPackage = "silver"; // default applied package
    }

    const productData = {
      name,
      description: sanitizeRichText(description || ''),
      shortDescription: req.body.shortDescription ? sanitizeRichText(req.body.shortDescription) : undefined,
      sku,
      barcode,
      mainCategory: existingMainCategory._id,
      subCategory: existingSubCategory._id,
      subSubCategory: existingSubSubCategory?._id,
      brand,
      price,
      compareAtPrice: compareAtPrice !== undefined ? compareAtPrice : undefined,
      discountPercent,
      stock: parsedVariants.length > 0 ? parsedVariants.reduce((acc, v) => acc + (Number(v.quantity) || 0), 0) : Math.max(0, Number(stock) || 0),
      vendorId,
      vendor: {
        name: vendor.name,
        avatar: vendor.avatar,
        createdAt: vendor.createdAt,
        phoneNumber: vendor.phoneNumber,
        email: vendor.email,
      },
      isFeatured,
      isSponsored,
      sponsorshipPackage,
      isApproved: true,
      attributes: new Map(Object.entries(attributes)),
      specifications: parsedSpecifications,
      hasVariants: parsedVariants.length > 0,
      variants: parsedVariants.map((v) => ({
        ...v,
        amount: v.amount !== undefined && v.amount !== '' ? Math.round(Number(v.amount)) : undefined,
        quantity: Math.max(0, parseInt(v.quantity || 0, 10) || 0),
      })),
      images,
      numReviews: 0,
      rating: 0,
      ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
    };

    const product = await Product.create(productData);

    // ── Email: notify admin of new product listing (fire-and-forget) ──
    const adminProductLink = `${process.env.ADMIN_FRONTEND_URL || process.env.FRONTEND_URL || 'http://localhost:3001'}/products`;
    const priceNairaDisplay = koboToNaira(product.price).toLocaleString('en-NG');
    const productBodyHtml = `
      <p style="margin:0 0 16px;color:#374151;">A vendor has listed a new product on the platform.</p>
      <table style="width:100%;border-collapse:collapse;margin-bottom:20px;">
        <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;width:140px;">Product</td><td style="padding:8px 0;color:#111827;font-weight:600;">${escapeHtml(product.name)}</td></tr>
        <tr style="background:#f9fafb;"><td style="padding:8px 6px;color:#6b7280;font-size:14px;">Vendor</td><td style="padding:8px 6px;color:#111827;">${escapeHtml(vendor.name)}</td></tr>
        <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Category</td><td style="padding:8px 0;color:#111827;">${escapeHtml(existingMainCategory.name)} › ${escapeHtml(existingSubCategory.name)}${existingSubSubCategory ? ' › ' + escapeHtml(existingSubSubCategory.name) : ''}</td></tr>
        <tr style="background:#f9fafb;"><td style="padding:8px 6px;color:#6b7280;font-size:14px;">Price</td><td style="padding:8px 6px;color:#111827;">₦${priceNairaDisplay}</td></tr>
        <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Stock</td><td style="padding:8px 0;color:#111827;">${product.stock} units</td></tr>
      </table>
      <a href="${adminProductLink}" style="display:inline-block;background:#10b981;color:#ffffff;font-weight:600;padding:12px 24px;border-radius:8px;text-decoration:none;font-size:14px;">View Product in Admin →</a>
    `;
    sendEmail({
      to: process.env.ADMIN_EMAIL,
      subject: `New Product Listed: "${product.name}" by ${vendor.name}`,
      html: buildEmailTemplate({ title: 'New Product Listed', body: productBodyHtml, preheader: `${escapeHtml(vendor.name)} just added "${escapeHtml(product.name)}" for ₦${priceNairaDisplay}.` }),
    }).catch(err => console.error('[productController] Admin notify error:', err));
    // ────────────────────────────────────────────────────────────────────────────

    // Phase 4.2 - Automatic Badge Trigger
    await badgeService.refreshProductBadges(product);


    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      product,
    });
  } catch (error) {
    console.error('Create product error:', error);
    const statusCode = error.message.includes('Unsupported') ? 400 : 500;
    return res.status(statusCode).json({
      message: error.message || 'Server error',
      error: process.env.NODE_ENV === 'development' ? error.stack : undefined,
    });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/products/vendor/:vendorId  — all products of a store
// ─────────────────────────────────────────────────────────────────────────────
const getVendorAllProducts = expressAsyncHandler(async (req, res) => {
  const { vendorId } = req.params;

  try {
    if (!mongoose.Types.ObjectId.isValid(vendorId)) {
      return res.status(400).json({ message: 'Invalid vendor ID' });
    }

    const products = await Product.find({ vendorId })
      .select('-reviews')
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({ success: true, products });
  } catch (error) {
    console.error('Error fetching products:', error.message);
    return res.status(500).json({ message: 'Server error' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// DELETE /api/products/:id
// ─────────────────────────────────────────────────────────────────────────────
const deleteProduct = expressAsyncHandler(async (req, res) => {
  try {
    const existing = await Product.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    if (existing.vendorId.toString() !== req.vendor._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this product' });
    }
    await existing.deleteOne();

    res.status(200).json({ success: true, message: 'Product deleted successfully' });
  } catch (error) {
    return res.status(400).json({ message: 'Product not found' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// PATCH /api/products/:id  — update product
// ─────────────────────────────────────────────────────────────────────────────
const updateProduct = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;
  // NOTE: isSponsored intentionally excluded — vendor cannot set this from here.
  const {
    name,
    description,
    shortDescription,
    tags: tagsRaw,
    price,
    originalPrice,
    compareAtPrice,
    discountPrice,
    stock,
    brand,
    manufacturer,
    warranty,
    condition,
    saleStart,
    saleEnd,
    metaTitle,
    metaDescription,
    metaKeywords: metaKeywordsRaw,
    mainCategory,
    subCategory,
    subSubCategory,
    variants: variantsRaw,
    specifications: specificationsRaw,
    existingImages: existingImagesRaw,
  } = req.body;

  try {
    // ── Server-side validation ───────────────────────────────────────────────
    const VALID_CONDITIONS = ['new', 'refurbished', 'used', 'open_box'];
    if (condition && !VALID_CONDITIONS.includes(condition)) {
      return res.status(400).json({ message: `Invalid condition. Must be one of: ${VALID_CONDITIONS.join(', ')}` });
    }
    if (saleStart && saleEnd && new Date(saleEnd) <= new Date(saleStart)) {
      return res.status(400).json({ message: 'Sale end date must be after sale start date' });
    }


    let finalPrice = price !== undefined ? Number(price) : undefined;
    let finalCompareAtPrice = compareAtPrice !== undefined ? Number(compareAtPrice) : undefined;

    if (originalPrice !== undefined || discountPrice !== undefined) {
      const pOrig = originalPrice !== undefined ? Number(originalPrice) : undefined;
      const pDisc = discountPrice !== undefined ? Number(discountPrice) : undefined;

      if (pDisc > 0 && pOrig > 0 && pDisc < pOrig) {
        finalPrice = pDisc;
        finalCompareAtPrice = pOrig;
      } else if (pOrig > 0 && (!pDisc || pDisc >= pOrig)) {
        finalPrice = pOrig;
        finalCompareAtPrice = null; // Unset compare at price
      }
    }

    let parsedVariants = [];
    if (variantsRaw) {
      try {
        parsedVariants = typeof variantsRaw === 'string' ? JSON.parse(variantsRaw) : variantsRaw;
      } catch {
        return res.status(400).json({ message: 'Invalid variants format' });
      }
    }

    let parsedTags = undefined;
    if (tagsRaw !== undefined) {
      try {
        parsedTags = typeof tagsRaw === 'string' ? JSON.parse(tagsRaw) : tagsRaw;
      } catch {
        parsedTags = [tagsRaw]; // fallback: treat as single-item array
      }
    }

    let parsedMetaKeywords = undefined;
    if (metaKeywordsRaw !== undefined) {
      try {
        parsedMetaKeywords = typeof metaKeywordsRaw === 'string' ? JSON.parse(metaKeywordsRaw) : metaKeywordsRaw;
      } catch {
        parsedMetaKeywords = [metaKeywordsRaw];
      }
    }

    const finalStock = parsedVariants.length > 0
      ? parsedVariants.reduce((acc, v) => acc + (Number(v.quantity) || 0), 0)
      : (stock !== undefined ? Number(stock) : undefined);

    const updateData = {};
    if (name !== undefined) updateData.name = name;
    if (brand !== undefined) updateData.brand = brand;

    // ── Scalar text fields (XSS-sanitized) ────────────────────────────────────
    if (description !== undefined) updateData.description = sanitizeRichText(description);
    if (shortDescription !== undefined) updateData.shortDescription = sanitizeRichText(shortDescription);
    if (manufacturer !== undefined) updateData.manufacturer = manufacturer;
    if (warranty !== undefined) updateData.warranty = warranty;
    if (condition) updateData.condition = condition;
    if (metaTitle !== undefined) updateData.metaTitle = metaTitle;
    if (metaDescription !== undefined) updateData.metaDescription = metaDescription;


    // ── Array fields ─────────────────────────────────────────────────────────
    if (parsedTags !== undefined) updateData.tags = parsedTags;
    if (parsedMetaKeywords !== undefined) updateData.metaKeywords = parsedMetaKeywords;

    // ── Sale dates ───────────────────────────────────────────────────────────
    if (saleStart !== undefined) updateData.saleStart = saleStart ? new Date(saleStart) : null;
    if (saleEnd !== undefined) updateData.saleEnd = saleEnd ? new Date(saleEnd) : null;

    // ── Stock / pricing ──────────────────────────────────────────────────────
    if (finalStock !== undefined) updateData.stock = Math.max(0, Number(finalStock) || 0);

    if (finalPrice !== undefined) {
      const koboPrice = Math.round(finalPrice);
      if (!isValidKobo(koboPrice)) return res.status(400).json({ message: 'Invalid kobo price' });
      updateData.price = koboPrice;
    }
    if (finalCompareAtPrice !== undefined && finalCompareAtPrice !== null) {
      const koboComp = Math.round(finalCompareAtPrice);
      if (!isValidKobo(koboComp)) return res.status(400).json({ message: 'Invalid compareAtPrice' });
      updateData.compareAtPrice = koboComp;
    } else if (finalCompareAtPrice === null) {
      updateData.compareAtPrice = undefined;
    }

    if (variantsRaw) {
      updateData.variants = parsedVariants.map((v) => ({
        ...v,
        amount: v.amount !== undefined && v.amount !== '' ? Math.round(Number(v.amount)) : undefined,
        quantity: Math.max(0, parseInt(v.quantity || 0, 10) || 0),
      }));
      updateData.hasVariants = parsedVariants.length > 0;
    }

    // Calculate discount percent for update & enforce vendor ownership
    const existingProduct = await Product.findById(id);
    if (!existingProduct) {
      return res.status(404).json({ message: 'Product not found' });
    }
    if (existingProduct.vendorId.toString() !== req.vendor._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to update this product' });
    }

    const newPrice = updateData.price !== undefined ? updateData.price : existingProduct.price;
    const newCompareAtPrice = finalCompareAtPrice !== undefined 
      ? (finalCompareAtPrice === null ? 0 : Math.round(finalCompareAtPrice)) 
      : (existingProduct.compareAtPrice || 0);

    if (newCompareAtPrice > newPrice) {
      updateData.discountPercent = Math.round(((newCompareAtPrice - newPrice) / newCompareAtPrice) * 100);
    } else {
      updateData.discountPercent = 0;
    }

    if (mainCategory) {
      const existingMainCategory = await findCategory(MainCategory, mainCategory);
      if (!existingMainCategory) return res.status(400).json({ message: 'Invalid main category' });
      updateData.mainCategory = existingMainCategory._id;
    }
    if (subCategory) {
      const existingSubCategory = await findCategory(SubCategory, subCategory);
      if (!existingSubCategory) return res.status(400).json({ message: 'Invalid sub category' });
      updateData.subCategory = existingSubCategory._id;
    }
    if (subSubCategory) {
      const existingSubSubCategory = await findCategory(SubSubCategory, subSubCategory);
      if (!existingSubSubCategory) return res.status(400).json({ message: 'Invalid sub-sub category' });
      updateData.subSubCategory = existingSubSubCategory._id;
    }

    // isSponsored intentionally stripped — cannot be toggled via vendor product update.
    // Sponsorship is managed exclusively through the paid boost payment flow.



    if (specificationsRaw) {
      try {
        const parsedSpecifications = typeof specificationsRaw === 'string' ? JSON.parse(specificationsRaw) : specificationsRaw;
        updateData.specifications = parsedSpecifications;
      } catch {
        return res.status(400).json({ message: 'Invalid specifications format' });
      }
    }
    
    let finalImages = [];
    if (existingImagesRaw) {
      try {
        finalImages = typeof existingImagesRaw === 'string' ? JSON.parse(existingImagesRaw) : existingImagesRaw;
      } catch {
        return res.status(400).json({ message: 'Invalid existingImages format' });
      }
    }
    
    if (req.files && req.files.length > 0) {
      const newUploadedImages = await uploadImages(req.files);
      finalImages = [...finalImages, ...newUploadedImages];
    }
    
    if (finalImages.length > 0) {
      updateData.images = finalImages;
    }

    Object.assign(existingProduct, updateData);
    const updatedProduct = await existingProduct.save();

    // Phase 4.2 - Automatic Badge Trigger
    await badgeService.refreshProductBadges(updatedProduct);

    res.json(updatedProduct);
  } catch (error) {
    console.error('Update product error:', error);
    res.status(500).json({ message: 'Error updating product', error: error.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/products  — all products (admin/internal use; no approval filter)
// ─────────────────────────────────────────────────────────────────────────────
const getAllProducts = expressAsyncHandler(async (req, res) => {
  try {
    const result = await rankingEngine._dbLevelSort({}, 'newest', 1, 1000);

    if (!result.products) {
      return res.status(404).json({ message: 'No products found' });
    }

    res.status(200).json({ success: true, products: result.products });
  } catch (error) {
    return res.status(500).json({ message: 'Internal server error', error: error.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/products/:id  — single product by ID
// ─────────────────────────────────────────────────────────────────────────────
const getProductById = expressAsyncHandler(async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('vendorId', 'name subscription storeNameColor isSystemVendor storeType avatar role')
      .populate({ path: 'mainCategory', select: 'name' })
      .populate({ path: 'reviews', populate: { path: 'user', select: 'name username avatar' } });

    if (!product || product.isActive === false || product.isApproved === false) {
      return res.status(404).json({ message: 'Product not found' });
    }

    // Increment view count (fire-and-forget; don't await to avoid latency)
    Product.findByIdAndUpdate(
      req.params.id,
      { $inc: { viewCount: 1 } },
      { new: false }
    ).exec();

    res.status(200).json({ success: true, product });
  } catch (error) {
    return res.status(500).json({ message: 'Internal server error', error: error.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/products  (with ?subSubCategory=)
// ─────────────────────────────────────────────────────────────────────────────
const getProductsBySubSubCategory = expressAsyncHandler(async (req, res) => {
  const { subSubCategory } = req.query;

  const result = await rankingEngine.getHomepageProducts({ 
    category: subSubCategory,
    page: 1,
    limit: 100 
  });

  return res.status(200).json({ success: true, products: result.products || [] });
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/products/vendor-dashboard/:id  — single product for vendor dashboard
// ─────────────────────────────────────────────────────────────────────────────
const getVendorSingleProduct = expressAsyncHandler(async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('vendorId', 'name subscription storeNameColor isSystemVendor storeType avatar role')
      .populate({
        path: 'reviews',
        populate: { path: 'user', select: 'name username avatar' }
      });

    if (!product || product.isActive === false || product.isApproved === false) {
      return res.status(404).json({ message: 'Product not found' });
    }

    if (!product.vendorId) {
      return res.status(403).json({ message: 'Not authorized to access this product' });
    }

    const productVendorIdStr = product.vendorId._id ? product.vendorId._id.toString() : product.vendorId.toString();
    if (productVendorIdStr !== req.vendor._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to access this product' });
    }

    res.status(200).json({ success: true, product });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/products/review  — create product review
// ─────────────────────────────────────────────────────────────────────────────
const createProductReview = expressAsyncHandler(async (req, res) => {
  try {
    const { rating, comment, title, productId } = req.body;

    // Always bind reviewer strictly to authenticated req.user — never trust req.body.userId
    const userId = req.user?._id;
    const userName = req.user?.name || req.user?.username || 'Anonymous Buyer';

    if (!userId) {
      return res.status(401).json({ message: 'Please log in to submit a review.' });
    }

    if (!productId || !mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ message: 'Valid product ID is required.' });
    }

    const reviewRating = Number(rating);
    if (!Number.isInteger(reviewRating) || reviewRating < 1 || reviewRating > 5) {
      return res.status(400).json({ message: 'Please provide a valid rating between 1 and 5.' });
    }

    const product = await Product.findById(productId).select('ratingDistribution rating numReviews');
    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    // Spec §6.4: Verified Purchase ONLY when a genuine delivered order exists in DB
    const verifiedOrder = await Order.exists({
      user: userId,
      'items.productId': new mongoose.Types.ObjectId(productId),
      $or: [
        { parentStatus: 'completed' },
        { status: 'delivered' },
        { 'subOrders.status': { $in: ['delivered', 'completed'] } },
      ],
    });

    let reviewImages = [];
    if (req.files && req.files.length > 0) {
      const uploadedAssets = await uploadImages(req.files);
      reviewImages = uploadedAssets.map((img) => ({ public_id: img.public_id, url: img.url }));
    }

    const newReview = new Review({
      user: new mongoose.Types.ObjectId(userId),
      product: new mongoose.Types.ObjectId(productId),
      name: userName,
      rating: reviewRating,
      title: title?.trim() || '',
      comment: comment?.trim() || '',
      images: reviewImages,
      status: 'approved',
      isVerifiedPurchase: Boolean(verifiedOrder),
      createdAt: new Date(),
    });

    try {
      await newReview.save();
    } catch (err) {
      if (err.code === 11000) {
        return res.status(400).json({ message: 'You have already reviewed this product.' });
      }
      throw err;
    }

    // Recalculate product rating stats using aggregation
    const stats = await Review.aggregate([
      { $match: { product: product._id, status: 'approved' } },
      {
        $group: {
          _id: null,
          numReviews: { $sum: 1 },
          avgRating: { $avg: '$rating' },
          1: { $sum: { $cond: [{ $eq: ['$rating', 1] }, 1, 0] } },
          2: { $sum: { $cond: [{ $eq: ['$rating', 2] }, 1, 0] } },
          3: { $sum: { $cond: [{ $eq: ['$rating', 3] }, 1, 0] } },
          4: { $sum: { $cond: [{ $eq: ['$rating', 4] }, 1, 0] } },
          5: { $sum: { $cond: [{ $eq: ['$rating', 5] }, 1, 0] } },
        },
      },
    ]);

    let newRating = 0;
    let nextReviewsLength = 0;
    let nextDistribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

    if (stats.length > 0) {
      nextReviewsLength = stats[0].numReviews;
      newRating = stats[0].avgRating;
      nextDistribution = {
        1: stats[0][1],
        2: stats[0][2],
        3: stats[0][3],
        4: stats[0][4],
        5: stats[0][5],
      };
    }

    const updatedDoc = await Product.findOneAndUpdate(
      { _id: productId },
      {
        $set: {
          numReviews: nextReviewsLength,
          rating: newRating,
          ratingDistribution: nextDistribution,
        },
      },
      { new: true }
    );

    // Phase 4.2 - Automatic Badge Trigger
    if (updatedDoc) {
      await badgeService.refreshProductBadges(updatedDoc);
    }

    return res.status(201).json({
      success: true,
      message: 'Review posted successfully!',
      rating: newRating,
      numReviews: nextReviewsLength,
      review: newReview,
    });
  } catch (error) {
    console.error('Create product review error:', error);
    return res.status(500).json({
      message: error.message || 'Server error while posting review.',
    });
  }
});

// ─── Phase 2: Get Official Store Products (public endpoint) ─────────────────
// GET /api/products/official?storeType=abuad_supply&category=electronics&page=1&limit=20
// Uses RankingEngine for all sorting — no custom priority logic here.
// Supports filtering by specific official store (storeType) and category.
const getOfficialProducts = expressAsyncHandler(async (req, res) => {
  const {
    storeType,      // e.g. 'abuad_supply' — optional
    category,       // mainCategory slug — optional
    subCategory,    // subCategory slug — optional
    page = 1,
    limit = 20,
  } = req.query;

  const baseQuery = {
    isOfficialProduct: true,
    isActive: true,
    isApproved: true,
  };

  if (category) baseQuery.mainCategory = category;
  if (subCategory) baseQuery.subCategory = subCategory;

  if (storeType) {
    const systemVendor = await Vendor.findOne({ storeType, isSystemVendor: true }).select("_id").lean();
    if (!systemVendor) return res.status(404).json({ message: `No official store found for: ${storeType}` });
    baseQuery.officialStoreId = systemVendor._id;
  }

  const result = await rankingEngine.getRankedProducts({
    query: baseQuery,
    page: parseInt(page),
    limit: parseInt(limit),
  });

  res.status(200).json({ success: true, ...result });
});

// ─────────────────────────────────────────────────────────────────────────────
// PHASE 4: Ranking Engine Endpoints
// ─────────────────────────────────────────────────────────────────────────────
const getTrending = expressAsyncHandler(async (req, res) => {
  const { limit = 20, category } = req.query;
  const products = await rankingEngine.getTrending(Number(limit), { category });
  res.json({ products });
});

const getBestSellers = expressAsyncHandler(async (req, res) => {
  const { limit = 20, category } = req.query;
  const products = await rankingEngine.getBestSellers(Number(limit), { category });
  res.json({ products });
});

const getTopRated = expressAsyncHandler(async (req, res) => {
  const { limit = 20, category } = req.query;
  const products = await rankingEngine.getTopRated(Number(limit), { category });
  res.json({ products });
});

const getNewArrivals = expressAsyncHandler(async (req, res) => {
  const { limit = 20, category } = req.query;
  const products = await rankingEngine.getNewArrivals(Number(limit), { category });
  res.json({ products });
});

const getRecommendations = expressAsyncHandler(async (req, res) => {
  const { limit = 20 } = req.query;
  const userId = req.user ? req.user._id : null; 
  if (userId) {
    const products = await rankingEngine.getPersonalizedRecommendations(userId, Number(limit));
    res.json({ products });
  } else {
    const products = await rankingEngine.getTrending(Number(limit));
    res.json({ products });
  }
});

const getSimilarProducts = expressAsyncHandler(async (req, res) => {
  const { limit = 8 } = req.query;
  const { id } = req.params;
  const products = await rankingEngine.getSimilarProducts(id, Number(limit));
  res.json({ products });
});

const searchProducts = expressAsyncHandler(async (req, res) => {
  const { q, page = 1, limit = 20, category, minPrice, maxPrice, rating, brand } = req.query;
  
  if (!q || q.trim() === '') {
    return res.json({ products: [] });
  }

  const result = await rankingEngine.searchProducts({
    searchQuery: q,
    page: Number(page),
    limit: Number(limit),
    category,
    minPrice: minPrice ? Number(minPrice) : undefined,
    maxPrice: maxPrice ? Number(maxPrice) : undefined,
    minRating: rating ? Number(rating) : undefined,
    brand
  });

  res.json(result);
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/products/frequently-bought/:id — co-purchased products (spec §10.3)
// ─────────────────────────────────────────────────────────────────────────────
const getFrequentlyBoughtTogether = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;
  const limit = Math.min(parseInt(req.query.limit) || 8, 20);

  try {
    const Order = require('../models/orderModel');

    // Find all orders that contain this product
    const ordersWithProduct = await Order.find({
      'items.productId': new mongoose.Types.ObjectId(id),
      status: { $in: ['delivered', 'completed'] },
    }).select('items').lean();

    // Count how often each OTHER product appears alongside this one
    const coCount = {};
    for (const order of ordersWithProduct) {
      for (const item of (order.items || [])) {
        const pid = item.productId?.toString();
        if (pid && pid !== id) {
          coCount[pid] = (coCount[pid] || 0) + 1;
        }
      }
    }

    // Sort by frequency and take top N
    const topIds = Object.entries(coCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([pid]) => pid);

    if (topIds.length === 0) {
      return res.json({ products: [] });
    }

    const products = await Product.find({
      _id: { $in: topIds },
      isActive: true,
      stock: { $gt: 0 },
    }).select('name images price discountPrice originalPrice rating numReviews vendorId stock').lean();

    // Restore frequency order
    const ordered = topIds
      .map((pid) => products.find((p) => p._id.toString() === pid))
      .filter(Boolean);

    res.json({ products: ordered });
  } catch (err) {
    console.error('FrequentlyBoughtTogether error:', err);
    res.json({ products: [] }); // graceful degradation
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// Admin: GET /api/admin/reviews — list all product reviews for moderation
// ─────────────────────────────────────────────────────────────────────────────
const adminGetAllReviews = expressAsyncHandler(async (req, res) => {
  const { status = 'all', page = 1, limit = 20, productId } = req.query;
  const pageNum = Math.max(1, parseInt(page));
  const limitNum = Math.min(100, parseInt(limit));

  try {
    const query = {};
    if (status !== 'all') query.status = status;
    if (productId && mongoose.Types.ObjectId.isValid(productId)) {
      query.product = new mongoose.Types.ObjectId(productId);
    }

    const total = await Review.countDocuments(query);
    const reviews = await Review.find(query)
      .populate('user', 'name email')
      .populate({
        path: 'product',
        select: 'name images vendorId',
        populate: {
          path: 'vendorId',
          select: 'name subscription storeNameColor isSystemVendor storeType avatar role'
        }
      })
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean();

    const formattedReviews = reviews.map(r => ({
      ...r,
      productId: r.product?._id,
      productName: r.product?.name,
      productImage: r.product?.images?.[0]?.url,
      vendorName: r.product?.vendorId?.name,
    }));

    res.json({
      reviews: formattedReviews,
      pagination: {
        total,
        page: pageNum,
        pages: Math.ceil(total / limitNum),
        hasNextPage: pageNum * limitNum < total,
      },
    });
  } catch (err) {
    console.error('adminGetAllReviews error:', err);
    res.status(500).json({ message: 'Failed to retrieve reviews', error: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// Admin: PUT /api/admin/reviews/:productId/:reviewId — moderate a review
// ─────────────────────────────────────────────────────────────────────────────
const adminModerateReview = expressAsyncHandler(async (req, res) => {
  const { productId, reviewId } = req.params;
  const { action, moderationNote } = req.body;

  const allowedActions = ['approve', 'reject', 'feature', 'unflag', 'delete'];
  if (!allowedActions.includes(action)) {
    return res.status(400).json({ message: `action must be one of: ${allowedActions.join(', ')}` });
  }

  const review = await Review.findById(reviewId);
  if (!review) return res.status(404).json({ message: 'Review not found' });

  if (action === 'delete') {
    await review.deleteOne();
  } else {
    // Map action to status
    const statusMap = {
      approve: 'approved',
      reject: 'rejected',
      feature: 'approved',
      unflag: 'approved',
    };

    review.status = statusMap[action] || 'approved';
    if (action === 'feature') review.isFeatured = true;
    review.moderationNote = moderationNote || '';
    review.moderatedAt = new Date();
    review.moderatedBy = req.admin?._id;
    await review.save();
  }

  // Recalculate product rating stats using aggregation
  const stats = await Review.aggregate([
    { $match: { product: new mongoose.Types.ObjectId(productId), status: 'approved' } },
    {
      $group: {
        _id: null,
        numReviews: { $sum: 1 },
        avgRating: { $avg: '$rating' },
        1: { $sum: { $cond: [{ $eq: ['$rating', 1] }, 1, 0] } },
        2: { $sum: { $cond: [{ $eq: ['$rating', 2] }, 1, 0] } },
        3: { $sum: { $cond: [{ $eq: ['$rating', 3] }, 1, 0] } },
        4: { $sum: { $cond: [{ $eq: ['$rating', 4] }, 1, 0] } },
        5: { $sum: { $cond: [{ $eq: ['$rating', 5] }, 1, 0] } },
      },
    },
  ]);

  let newRating = 0;
  let nextReviewsLength = 0;
  let nextDistribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

  if (stats.length > 0) {
    nextReviewsLength = stats[0].numReviews;
    newRating = stats[0].avgRating;
    nextDistribution = {
      1: stats[0][1],
      2: stats[0][2],
      3: stats[0][3],
      4: stats[0][4],
      5: stats[0][5],
    };
  }

  const updatedDoc = await Product.findOneAndUpdate(
    { _id: productId },
    {
      $set: {
        numReviews: nextReviewsLength,
        rating: newRating,
        ratingDistribution: nextDistribution,
      },
    },
    { new: true }
  );

  if (updatedDoc) {
    await badgeService.refreshProductBadges(updatedDoc);
  }

  res.json({ message: `Review ${action}d successfully`, review });
});



module.exports = {
  getRankedProducts,
  getDiscoverProducts: getRankedProducts,
  createProduct,
  getVendorAllProducts,
  deleteProduct,
  updateProduct,
  getAllProducts,
  getProductById,
  createProductReview,
  getProductsBySubSubCategory,
  getVendorSingleProduct,
  getOfficialProducts, // Phase 2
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
};



