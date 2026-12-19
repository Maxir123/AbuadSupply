const CouponCode = require('../models/couponCodeModel');
const expressAsyncHandler = require('express-async-handler');

const createCouponCode = expressAsyncHandler(async (req, res) => {
  const vendorId = req.vendor._id;
  const { name, value, type, validityStart, validityEnd, status, selectedProducts } = req.body;

  if (!name || value === undefined || !type || !validityStart || !validityEnd || !status) {
    return res.status(400).json({ message: 'All fields are required' });
  }

  const numericValue = Math.round(Number(value));
  if (!Number.isFinite(numericValue) || numericValue < 0) {
    return res.status(400).json({ message: 'Coupon value must be non-negative' });
  }
  if (!['percentage', 'fixed'].includes(type)) {
    return res.status(400).json({ message: 'Coupon type must be percentage or fixed' });
  }

  const selectedProductsArray = selectedProducts
    ? (Array.isArray(selectedProducts) ? selectedProducts : [selectedProducts])
    : [];

  const cleanName = String(name).trim().toUpperCase();
  const existing = await CouponCode.findOne({ name: cleanName });
  if (existing) {
    return res.status(400).json({ message: 'Coupon Code already exists!' });
  }

  const couponCode = await CouponCode.create({
    name: cleanName,
    value: numericValue,
    type,
    validityStart,
    validityEnd,
    status,
    selectedProducts: selectedProductsArray,
    vendorId,
  });

  return res.status(201).json({
    success: true,
    message: 'Coupon Code created successfully',
    couponCode: {
      id: couponCode._id,
      name: couponCode.name,
      value: couponCode.value,
      type: couponCode.type,
      validityStart: couponCode.validityStart,
      validityEnd: couponCode.validityEnd,
      status: couponCode.status,
      selectedProducts: couponCode.selectedProducts,
      vendorId: couponCode.vendorId,
    },
  });
});

const updateCouponCode = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;
  const vendorId = req.vendor._id;
  const { name, value, type, validityStart, validityEnd, status, selectedProducts } = req.body;

  if (!name || value === undefined || !type || !validityStart || !validityEnd || !status) {
    return res.status(400).json({ message: 'All fields are required' });
  }

  const couponCode = await CouponCode.findOne({ _id: id, vendorId });
  if (!couponCode) {
    return res.status(404).json({ message: 'Coupon code not found' });
  }

  couponCode.name = String(name).trim().toUpperCase();
  couponCode.value = Math.round(Number(value));
  couponCode.type = type;
  couponCode.validityStart = validityStart;
  couponCode.validityEnd = validityEnd;
  couponCode.status = status;
  couponCode.selectedProducts = selectedProducts
    ? (Array.isArray(selectedProducts) ? selectedProducts : [selectedProducts])
    : [];

  await couponCode.save();

  return res.status(200).json({
    success: true,
    message: 'Coupon code updated successfully',
    couponCode: {
      id: couponCode._id,
      name: couponCode.name,
      value: couponCode.value,
      type: couponCode.type,
      validityStart: couponCode.validityStart,
      validityEnd: couponCode.validityEnd,
      status: couponCode.status,
      selectedProducts: couponCode.selectedProducts,
      vendorId: couponCode.vendorId,
    },
  });
});

const getAllCouponCodes = expressAsyncHandler(async (req, res) => {
  if (req.params.vendorId && req.params.vendorId !== req.vendor._id.toString()) {
    return res.status(403).json({ success: false, message: 'Not authorized to view other vendor coupons' });
  }
  const coupons = await CouponCode.find({ vendorId: req.vendor._id }).lean();
  return res.status(200).json({
    success: true,
    coupons,
  });
});

const deleteCouponCode = expressAsyncHandler(async (req, res) => {
  const coupon = await CouponCode.findOneAndDelete({
    _id: req.params.id,
    vendorId: req.vendor._id,
  });
  if (!coupon) {
    return res.status(404).json({ message: 'Coupon code not found' });
  }
  return res.status(200).json({
    success: true,
    message: 'Coupon code deleted successfully',
    _id: coupon._id,
  });
});

const getCouponCodeValue = expressAsyncHandler(async (req, res) => {
  const now = new Date();
  const couponCode = await CouponCode.findOne({
    name: String(req.params.name || '').trim().toUpperCase(),
    status: 'active',
    validityStart: { $lte: now },
    validityEnd: { $gte: now },
  }).lean();
  if (!couponCode) {
    return res.status(404).json({ msg: 'Coupon code not found or expired!' });
  }
  return res.status(200).json({
    success: true,
    couponCode,
    message: 'Coupon code fetched successfully',
  });
});

module.exports = {
  createCouponCode,
  getAllCouponCodes,
  deleteCouponCode,
  updateCouponCode,
  getCouponCodeValue,
};
