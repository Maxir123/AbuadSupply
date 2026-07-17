const asyncHandler = require('express-async-handler');
const Service = require('../models/serviceModel');

// ─────────────────────────────────────────────────────────────────────────────
// PUBLIC: Get active services (with pagination & category filter)
// GET /api/services
// ─────────────────────────────────────────────────────────────────────────────
const getActiveServices = asyncHandler(async (req, res) => {
  const pageSize = Number(req.query.limit) || 12;
  const page = Number(req.query.page) || 1;
  const category = req.query.category; // Optional category filter

  // Base query: only active services
  const query = { isActive: true };

  // If a category is provided, filter by it (case-insensitive)
  if (category) {
    query.category = { $regex: new RegExp(`^${category}$`, 'i') };
  }

  const count = await Service.countDocuments(query);
  const services = await Service.find(query)
    .sort('-createdAt')
    .limit(pageSize)
    .skip(pageSize * (page - 1));

  res.status(200).json({
    success: true,
    services,
    page,
    pages: Math.ceil(count / pageSize),
    total: count,
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// PUBLIC: Get a single service by ID
// GET /api/services/:id
// ─────────────────────────────────────────────────────────────────────────────
const getServiceById = asyncHandler(async (req, res) => {
  const service = await Service.findOne({ _id: req.params.id, isActive: true });

  if (!service) {
    res.status(404);
    throw new Error('Service not found or inactive');
  }

  res.status(200).json({ success: true, service });
});

module.exports = {
  getActiveServices,
  getServiceById,
};
