const asyncHandler = require('express-async-handler');
const Service = require('../models/serviceModel');
const uploadImages = require('../utils/uploadImages');
const cloudinary = require('../utils/cloudinary');

// Helper to normalize phone numbers
const normalizePhoneNumber = (phone) => {
  // Remove all non-digit characters
  let digits = phone.replace(/\D/g, '');
  
  // If it's a Nigerian local number starting with 0, replace with 234
  if (digits.length === 11 && digits.startsWith('0')) {
    digits = '234' + digits.substring(1);
  }
  
  return digits;
};

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN: Create a new service
// POST /api/admin/services
// ─────────────────────────────────────────────────────────────────────────────
const createService = asyncHandler(async (req, res) => {
  const { title, category, description, phoneNumber, startingPrice, isActive } = req.body;

  if (!title || !category || !description || !phoneNumber || !startingPrice) {
    res.status(400);
    throw new Error('Title, category, description, phoneNumber, and startingPrice are required');
  }

  // Handle single image upload
  const imageFiles = req.files || [];
  if (imageFiles.length === 0) {
    res.status(400);
    throw new Error('An image is required for a service.');
  }

  const uploadedImages = await uploadImages(imageFiles);

  const service = await Service.create({
    title,
    category,
    description,
    phoneNumber: normalizePhoneNumber(phoneNumber),
    startingPrice: Number(startingPrice),
    isActive: isActive !== undefined ? isActive : true,
    image: {
      url: uploadedImages[0].url,
      publicId: uploadedImages[0].public_id,
    },
    createdBy: req.admin?._id,
  });

  res.status(201).json({ success: true, service });
});

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN: Update an existing service
// PUT /api/admin/services/:id
// ─────────────────────────────────────────────────────────────────────────────
const updateService = asyncHandler(async (req, res) => {
  const serviceId = req.params.id;
  const service = await Service.findById(serviceId);

  if (!service) {
    res.status(404);
    throw new Error('Service not found');
  }

  const { title, category, description, phoneNumber, startingPrice, isActive } = req.body;

  if (title) service.title = title;
  if (category) service.category = category;
  if (description) service.description = description;
  if (phoneNumber) service.phoneNumber = normalizePhoneNumber(phoneNumber);
  if (startingPrice) service.startingPrice = Number(startingPrice);
  if (isActive !== undefined) service.isActive = isActive;

  // Handle new image upload
  const imageFiles = req.files || [];
  if (imageFiles.length > 0) {
    // Delete old image from Cloudinary
    if (service.image && service.image.publicId) {
      await cloudinary.uploader.destroy(service.image.publicId);
    }
    const uploadedImages = await uploadImages(imageFiles);
    service.image = {
      url: uploadedImages[0].url,
      publicId: uploadedImages[0].public_id,
    };
  }

  const updatedService = await service.save();

  res.status(200).json({ success: true, service: updatedService });
});

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN: Delete a service
// DELETE /api/admin/services/:id
// ─────────────────────────────────────────────────────────────────────────────
const deleteService = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id);

  if (!service) {
    res.status(404);
    throw new Error('Service not found');
  }

  // Delete image from Cloudinary
  if (service.image && service.image.publicId) {
    await cloudinary.uploader.destroy(service.image.publicId);
  }

  await Service.findByIdAndDelete(req.params.id);

  res.status(200).json({ success: true, message: 'Service deleted successfully' });
});

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN: Toggle service status (isActive)
// PATCH /api/admin/services/:id/toggle
// ─────────────────────────────────────────────────────────────────────────────
const toggleServiceStatus = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id);

  if (!service) {
    res.status(404);
    throw new Error('Service not found');
  }

  service.isActive = !service.isActive;
  await service.save();

  res.status(200).json({ success: true, isActive: service.isActive, message: `Service ${service.isActive ? 'activated' : 'deactivated'}` });
});

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN: Get all services (includes inactive)
// GET /api/admin/services
// ─────────────────────────────────────────────────────────────────────────────
const getAllServicesAdmin = asyncHandler(async (req, res) => {
  const services = await Service.find().sort('-createdAt').populate('createdBy', 'name email');
  res.status(200).json({ success: true, services });
});

module.exports = {
  createService,
  updateService,
  deleteService,
  toggleServiceStatus,
  getAllServicesAdmin,
};
