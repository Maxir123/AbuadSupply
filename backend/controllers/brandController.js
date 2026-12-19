const Brand = require('../models/brandModel');
const expressAsyncHandler = require("express-async-handler");
const cloudinary = require('../utils/cloudinary');

// Get all brands
const getAllBrands = expressAsyncHandler(async (req, res) => {
  const brands = await Brand.find().lean();
  res.status(200).json({
    success: true,
    brands,
  });
});

// Create new brand
const createBrand = expressAsyncHandler(async (req, res) => {
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
  const description = typeof req.body.description === 'string' ? req.body.description.trim() : '';
  const logo = req.body.logo;

  if (!name) {
    return res.status(400).json({ success: false, message: 'Brand name is required' });
  }

  let logoUrl = typeof logo === 'string' && logo.startsWith('https://res.cloudinary.com/') ? logo : undefined;

  if (typeof logo === 'string' && logo.startsWith("data:image/")) {
    const result = await cloudinary.uploader.upload(logo, {
      folder: "brands",
      resource_type: "image",
    });
    logoUrl = result.secure_url;
  }

  const brand = await Brand.create({
    name,
    description,
    logo: logoUrl,
  });

  res.status(201).json({
    success: true,
    brand,
  });
});

// Get single brand by ID
const getBrandById = expressAsyncHandler(async (req, res) => {
  const brand = await Brand.findById(req.params.id).lean();

  if (!brand) {
    return res.status(404).json({
      success: false,
      message: 'Brand not found',
    });
  }

  res.status(200).json({
    success: true,
    brand,
  });
});

// Update brand
const updateBrand = expressAsyncHandler(async (req, res) => {
  const brand = await Brand.findById(req.params.id);

  if (!brand) {
    return res.status(404).json({
      success: false,
      message: 'Brand not found',
    });
  }

  if (typeof req.body.name === 'string' && req.body.name.trim()) {
    brand.name = req.body.name.trim();
  }
  if (typeof req.body.description === 'string') {
    brand.description = req.body.description.trim();
  }
  if (typeof req.body.logo === 'string') {
    if (req.body.logo.startsWith('data:image/')) {
      const result = await cloudinary.uploader.upload(req.body.logo, {
        folder: 'brands',
        resource_type: 'image',
      });
      brand.logo = result.secure_url;
    } else if (req.body.logo.startsWith('https://res.cloudinary.com/')) {
      brand.logo = req.body.logo;
    }
  }

  await brand.save();

  res.status(200).json({
    success: true,
    brand,
  });
});

// Delete brand
const deleteBrand = expressAsyncHandler(async (req, res) => {
  const brand = await Brand.findById(req.params.id);

  if (!brand) {
    return res.status(404).json({
      success: false,
      message: 'Brand not found',
    });
  }

  await brand.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Brand deleted successfully',
  });
});

module.exports = {
  getAllBrands,
  createBrand,
  getBrandById,
  updateBrand,
  deleteBrand,
};
