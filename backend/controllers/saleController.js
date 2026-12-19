// SaleController.js
const mongoose = require('mongoose');
const Vendor = require('../models/vendorModel');
const Sale = require('../models/saleModel');
const expressAsyncHandler = require('express-async-handler');
const SubCategory = require('../models/subCategory');
const SubSubCategory = require('../models/subSubCategory');
const MainCategory = require('../models/mainCategory');
const uploadImages = require('../utils/uploadImages');
const { sanitizeRichText, escapeRegex } = require('../core/validate');
const { isValidKobo } = require('../core/money');

const findCategory = async (model, value) => {
  if (!value || typeof value !== 'string' || value.trim() === '') return null;
  if (mongoose.Types.ObjectId.isValid(value)) {
    return model.findById(value);
  }
  return model.findOne({ slug: new RegExp(`^${escapeRegex(value.trim())}$`, 'i') });
};

// Create Sale (strictly scoped to authenticated vendor)
const createSale = expressAsyncHandler(async (req, res) => {
  const vendorId = req.vendor._id;
  const { mainCategory, subCategory, subSubCategory } = req.body;

  try {
    const vendor = await Vendor.findById(vendorId);
    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }

    const existingMainCategory = await findCategory(MainCategory, mainCategory);
    const existingSubCategory = await findCategory(SubCategory, subCategory);
    const existingSubSubCategory = subSubCategory
      ? await findCategory(SubSubCategory, subSubCategory)
      : null;

    if (
      !existingMainCategory ||
      !existingSubCategory ||
      (subSubCategory && !existingSubSubCategory)
    ) {
      return res.status(400).json({
        message: 'Invalid category, subcategory, or sub-subcategory ID or slug',
      });
    }

    const origKobo = req.body.originalPrice !== undefined ? Math.round(Number(req.body.originalPrice)) : undefined;
    const discKobo = req.body.discountPrice !== undefined ? Math.round(Number(req.body.discountPrice)) : origKobo;
    if (!isValidKobo(discKobo) || (origKobo !== undefined && !isValidKobo(origKobo))) {
      return res.status(400).json({ message: 'Valid non-negative integer kobo prices are required' });
    }

    let images = [];
    if (req.files && req.files.length > 0) {
      images = await uploadImages(req.files);
    }

    let parsedAttributes = {};
    if (req.body.attributes) {
      try {
        parsedAttributes =
          typeof req.body.attributes === 'string'
            ? JSON.parse(req.body.attributes)
            : req.body.attributes;
      } catch {
        parsedAttributes = {};
      }
    }

    const saleData = {
      name: String(req.body.name || '').trim(),
      description: sanitizeRichText(req.body.description || ''),
      mainCategory: existingMainCategory._id,
      subCategory: existingSubCategory._id,
      subSubCategory: existingSubSubCategory?._id,
      brand: req.body.brand ? String(req.body.brand).trim() : undefined,
      originalPrice: origKobo,
      discountPrice: discKobo,
      stock: Math.max(0, parseInt(req.body.stock || '0', 10) || 0),
      vendorId,
      saleStart: req.body.startDate || null,
      saleEnd: req.body.endDate || null,
      isFeatured: false,
      attributes: new Map(Object.entries(parsedAttributes || {})),
      images,
    };

    const sale = await Sale.create(saleData);
    return res.status(201).json({
      success: true,
      message: 'Sale created successfully',
      sale,
    });
  } catch (error) {
    console.error('ERROR_CREATING_Sale', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error',
    });
  }
});

// Get all sales of authenticated vendor (scoped strictly to req.vendor._id)
const getAllVendorSales = expressAsyncHandler(async (req, res) => {
  if (req.params.id && req.params.id !== req.vendor._id.toString()) {
    return res.status(403).json({ success: false, message: 'Not authorized to view other vendor sales' });
  }
  const sales = await Sale.find({ vendorId: req.vendor._id }).sort({ createdAt: -1 }).lean();
  return res.status(200).json({
    success: true,
    sales,
  });
});

const getAllSales = expressAsyncHandler(async (req, res) => {
  try {
    const sales = await Sale.find()
      .populate('vendorId', 'name storeName avatar isVerified isSystemVendor')
      .populate('mainCategory', 'name')
      .populate('subCategory', 'name')
      .populate('subSubCategory', 'name')
      .lean();
    return res.status(200).json({
      success: true,
      sales,
    });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

const getSingleSale = expressAsyncHandler(async (req, res) => {
  try {
    const sale = await Sale.findById(req.params.id)
      .populate('vendorId', 'name storeName avatar isVerified isSystemVendor')
      .populate('mainCategory', 'name')
      .populate('subCategory', 'name')
      .populate('subSubCategory', 'name')
      .lean();
    if (!sale) {
      return res.status(404).json({ message: 'Sale not found' });
    }
    return res.status(200).json({
      success: true,
      sale,
    });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

const deleteSale = expressAsyncHandler(async (req, res) => {
  try {
    const sale = await Sale.findById(req.params.id);
    if (!sale) {
      return res.status(404).json({ success: false, message: 'Sale not found' });
    }
    const saleVendorIdStr = sale.vendorId._id ? sale.vendorId._id.toString() : sale.vendorId.toString();
    if (saleVendorIdStr !== req.vendor._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to delete this sale' });
    }
    await sale.deleteOne();
    return res.status(200).json({
      success: true,
      message: 'Sale deleted successfully',
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
});

// Update Sale (strict field allowlist — prevents overwriting vendorId, activeBoost, sold_out, etc.)
const updateSale = expressAsyncHandler(async (req, res) => {
  const sale = await Sale.findById(req.params.id);
  if (!sale) return res.status(404).json({ message: 'Sale not found' });

  const saleVendorIdStr = sale.vendorId._id ? sale.vendorId._id.toString() : sale.vendorId.toString();
  if (saleVendorIdStr !== req.vendor._id.toString()) {
    return res.status(403).json({ message: 'Not authorized to update this sale' });
  }

  if (req.body.name !== undefined) sale.name = String(req.body.name).trim();
  if (req.body.description !== undefined) sale.description = sanitizeRichText(req.body.description);
  if (req.body.brand !== undefined) sale.brand = String(req.body.brand).trim();
  if (req.body.originalPrice !== undefined) {
    const val = Math.round(Number(req.body.originalPrice));
    if (!isValidKobo(val)) return res.status(400).json({ message: 'Invalid originalPrice' });
    sale.originalPrice = val;
  }
  if (req.body.discountPrice !== undefined) {
    const val = Math.round(Number(req.body.discountPrice));
    if (!isValidKobo(val)) return res.status(400).json({ message: 'Invalid discountPrice' });
    sale.discountPrice = val;
  }
  if (req.body.stock !== undefined) {
    sale.stock = Math.max(0, parseInt(req.body.stock, 10) || 0);
  }
  if (req.body.startDate !== undefined) sale.saleStart = req.body.startDate;
  if (req.body.endDate !== undefined) sale.saleEnd = req.body.endDate;

  if (req.body.mainCategory) {
    const main = await findCategory(MainCategory, req.body.mainCategory);
    if (!main) return res.status(400).json({ message: 'Invalid main category' });
    sale.mainCategory = main._id;
  }
  if (req.body.subCategory) {
    const sub = await findCategory(SubCategory, req.body.subCategory);
    if (!sub) return res.status(400).json({ message: 'Invalid sub category' });
    sale.subCategory = sub._id;
  }
  if (req.body.subSubCategory) {
    const subSub = await findCategory(SubSubCategory, req.body.subSubCategory);
    if (!subSub) return res.status(400).json({ message: 'Invalid sub-sub category' });
    sale.subSubCategory = subSub._id;
  }

  await sale.save();
  return res.status(200).json({ success: true, message: 'Sale updated successfully', sale });
});

const getSingleSaleByVendor = expressAsyncHandler(async (req, res) => {
  try {
    const sale = await Sale.findById(req.params.id)
      .populate('mainCategory', 'name')
      .populate('subCategory', 'name')
      .populate('subSubCategory', 'name')
      .lean();
    if (!sale) {
      return res.status(404).json({ message: 'Sale not found' });
    }
    const saleVendorIdStr = sale.vendorId._id ? sale.vendorId._id.toString() : sale.vendorId.toString();
    if (saleVendorIdStr !== req.vendor._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to view this sale' });
    }
    return res.status(200).json({ success: true, sale });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

module.exports = {
  createSale,
  getAllVendorSales,
  getAllSales,
  getSingleSale,
  deleteSale,
  updateSale,
  getSingleSaleByVendor,
};
