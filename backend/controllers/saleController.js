// SaleController.js
const mongoose = require("mongoose");
const Vendor = require("../models/vendorModel");
const Sale = require("../models/saleModel");
const expressAsyncHandler = require("express-async-handler");
const cloudinary = require("../utils/cloudinary");
const SubCategory = require("../models/subCategory");
const SubSubCategory = require("../models/subSubCategory");
const MainCategory = require("../models/mainCategory");
const uploadImages = require("../utils/uploadImages");

// Create product
const createSale = expressAsyncHandler(async (req, res) => {
console.log("BODY ", req.body)
  const { mainCategory, subCategory, subSubCategory, vendorId } = req.body;

  try {
    const vendor = await Vendor.findById(vendorId);

    // Check if vendor exists
    if (!vendor) {
      return res.status(400).json({ message: "Vendor Id is invalid!" });
    }

    // Function to find category by ID or name (case insensitive)
    const findCategory = async (model, value) => {
      if (!value || value.trim() === '') return null;
      if (mongoose.Types.ObjectId.isValid(value)) {
        return model.findById(value);
      } else {
        return model.findOne({ slug: new RegExp(`^${value}$`, "i") });
      }
    };

    // Find categories by ID or name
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
      return res
        .status(400)
        .json({
          message:
            "Invalid category, subcategory, or sub-subcategory ID or name",
        });
    }

    // Upload images to cloudinary
    let images = [];
    if (req.files && req.files.length > 0) {
      images = await uploadImages(req.files);
    }
    // Parse attributes from JSON string
    let parsedAttributes = {};
    if (req.body.attributes) {
      try {
        parsedAttributes = typeof req.body.attributes === 'string'
          ? JSON.parse(req.body.attributes)
          : req.body.attributes;
      } catch {
        parsedAttributes = {};
      }
    }

    // Create product data
    const saleData = {
      name: req.body.name,
      description: req.body.description,
      mainCategory: existingMainCategory._id,
      subCategory: existingSubCategory._id,
      subSubCategory: existingSubSubCategory?._id,
      brand: req.body.brand || undefined,
      originalPrice: req.body.originalPrice ? Number(req.body.originalPrice) : undefined,
      discountPrice: req.body.discountPrice ? Number(req.body.discountPrice) : Number(req.body.originalPrice),
      stock: Number(req.body.stock),
      vendorId: vendorId,
      vendor: vendor,
      saleStart: req.body.startDate || null,
      saleEnd: req.body.endDate || null,
      isFeatured: req.body.isFeatured === 'true' || req.body.isFeatured === true,
      attributes: new Map(Object.entries(parsedAttributes)),
      images: images,
    };

    const sale = await Sale.create(saleData);

    res.status(201).json({
      success: true,
      message: "Sale created successfully",
      sale,
    });
  } catch (error) {
    console.error("ERROR_CREATING_Sale", error);
    return res
      .status(500)
      .json({ message: "Server error", error: error.message });
  }
});



// Get all Sales
const getAllSales = expressAsyncHandler(async (req, res) => {
  try {
    const sales = await Sale.find()
      .populate('mainCategory', 'name slug')
      .populate('subCategory', 'name slug')
      .populate('subSubCategory', 'name slug')
      .sort({ createdAt: -1 })
      .lean();

    // For any legacy sale where mainCategory/subCategory is still a slug string
    // (populate silently returns null for non-ObjectId values), resolve manually
    const slugSales = sales.filter(
      s => !s.mainCategory && s._doc?.mainCategory || typeof s.mainCategory === 'string'
    );
    // NOTE: post-populate, Mongoose replaces unpopulated refs with null if they weren't ObjectIds.
    // We expose the raw _id for those via lean(), so the filter UI in the frontend
    // will simply not match them to a category (they show as uncategorised).
    // Legacy data should be migrated; new creates always use ObjectIds.

    res.status(200).json({
      success: true,
      sales,
    });
  } catch (error) {
    return res.status(400).json(error);
  }
});

// Get all Sales of a store
const getAllVendorSales = expressAsyncHandler(async (req, res) => {
  try {
    const sales = await Sale.find({ vendorId: req.params.id })
      .populate('mainCategory', 'name')
      .populate('subCategory', 'name')
      .populate('subSubCategory', 'name');

    // Self-healing: if a Sale was boosted but lacks the activeBoost object due to earlier bug, fix it now
    const ProductBoost = require("../models/productBoostModel");
    let needsSave = false;
    for (let sale of sales) {
      if (!sale.activeBoost || sale.activeBoost.status !== 'active') {
        const boost = await ProductBoost.findOne({ productId: sale._id, status: 'active' }).sort({ createdAt: -1 });
        if (boost && new Date(boost.expiresAt) > new Date()) {
          sale.activeBoost = {
            tier: boost.tier,
            label: boost.label || 'Featured',
            rankingBonus: boost.rankingBonus,
            expiresAt: boost.expiresAt,
            status: 'active'
          };
          await sale.save();
          needsSave = true;
        }
      }
    }

    res.status(201).json({
      success: true,
      sales,
    });
  } catch (error) {
    return res.status(400).json(error);
  }
});

// Get a single Sale by ID
const getSingleSale = expressAsyncHandler(async (req, res) => {
  try {
    const sale = await Sale.findById(req.params.id)
      .populate('vendorId', 'name email phoneNumber address avatar')
      .populate('mainCategory', 'name')
      .populate('subCategory', 'name')
      .populate('subSubCategory', 'name');
    if (!sale) {
      return res.status(404).json({ message: "Sale not found" });
    }
    res.status(200).json({
      success: true,
      sale,
    });
  } catch (error) {
    return res.status(400).json(error);
  }
});

// Delete Sale of a store
const deleteSale = expressAsyncHandler(async (req, res) => {
  try {
    const sale = await Sale.findById(req.params.id);

    if (!sale) {
      return res.status(404).json({
        success: false,
        message: "Sale not found",
      });
    }

    const saleVendorIdStr = sale.vendorId._id ? sale.vendorId._id.toString() : sale.vendorId.toString();
    if (saleVendorIdStr !== req.vendor._id.toString()) {
      return res.status(403).json({ message: "Not authorized to delete this sale" });
    }

    await Sale.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: "Sale deleted successfully",
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
});

  // Update Sale
  const updateSale = expressAsyncHandler(async (req, res) => {
    const sale = await Sale.findById(req.params.id);
    if (!sale) return res.status(404).json({ message: "Sale not found" });

    const saleVendorIdStr = sale.vendorId._id ? sale.vendorId._id.toString() : sale.vendorId.toString();
    if (saleVendorIdStr !== req.vendor._id.toString()) {
      return res.status(403).json({ message: "Not authorized to update this sale" });
    }
  
    Object.assign(sale, req.body);
    await sale.save();
  
    res.status(200).json({ message: "Sale updated successfully", sale });
  });

  // Get a single Sale for a Vendor
const getSingleSaleByVendor = expressAsyncHandler(async (req, res) => {
  try {
    const sale = await Sale.findById(req.params.id)
      .populate('vendorId', 'name email phoneNumber address avatar')
      .populate('mainCategory', 'name')
      .populate('subCategory', 'name')
      .populate('subSubCategory', 'name');
    if (!sale) {
      return res.status(404).json({ message: "Sale not found" });
    }

    // Optional: Only allow vendor to view their own sale
    const saleVendorIdStr = sale.vendorId._id ? sale.vendorId._id.toString() : sale.vendorId.toString();
    if (saleVendorIdStr !== req.vendor._id.toString()) {
      return res.status(403).json({ message: "Not authorized to view this sale" });
    }

    res.status(200).json({
      success: true,
      sale,
    });
  } catch (error) {
    return res.status(400).json({ message: "Error fetching sale", error: error.message });
  }
});

module.exports = {
  createSale,
  getAllVendorSales,
  getAllSales,
  getSingleSale,
  deleteSale,
  updateSale,
  getSingleSaleByVendor
};
