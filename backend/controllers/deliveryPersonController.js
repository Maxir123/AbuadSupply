const DeliveryPerson = require('../models/deliveryPersonModel');
const asyncHandler = require('express-async-handler');

// @desc    Get all delivery personnel
// @route   GET /api/delivery-personnel
// @access  Private/Admin
const getDeliveryPersonnel = asyncHandler(async (req, res) => {
  const deliveryPersonnel = await DeliveryPerson.find({}).sort({ createdAt: -1 });
  res.json({ deliveryPersonnel });
});

// @desc    Create a delivery person
// @route   POST /api/delivery-personnel
// @access  Private/Admin
const createDeliveryPerson = asyncHandler(async (req, res) => {
  const { name, email, phoneNumber, vehicleType, licensePlate, status } = req.body;

  const personExists = await DeliveryPerson.findOne({ email });

  if (personExists) {
    res.status(400);
    throw new Error('Delivery person with this email already exists');
  }

  const deliveryPerson = await DeliveryPerson.create({
    name,
    email,
    phoneNumber,
    vehicleType,
    licensePlate,
    status: status || 'Active',
  });

  if (deliveryPerson) {
    res.status(201).json(deliveryPerson);
  } else {
    res.status(400);
    throw new Error('Invalid delivery person data');
  }
});

// @desc    Update a delivery person
// @route   PUT /api/delivery-personnel/:id
// @access  Private/Admin
const updateDeliveryPerson = asyncHandler(async (req, res) => {
  const deliveryPerson = await DeliveryPerson.findById(req.params.id);

  if (deliveryPerson) {
    deliveryPerson.name = req.body.name || deliveryPerson.name;
    deliveryPerson.email = req.body.email || deliveryPerson.email;
    deliveryPerson.phoneNumber = req.body.phoneNumber || deliveryPerson.phoneNumber;
    deliveryPerson.vehicleType = req.body.vehicleType || deliveryPerson.vehicleType;
    deliveryPerson.licensePlate = req.body.licensePlate !== undefined ? req.body.licensePlate : deliveryPerson.licensePlate;
    deliveryPerson.status = req.body.status || deliveryPerson.status;

    const updatedDeliveryPerson = await deliveryPerson.save();
    res.json(updatedDeliveryPerson);
  } else {
    res.status(404);
    throw new Error('Delivery person not found');
  }
});

// @desc    Delete a delivery person
// @route   DELETE /api/delivery-personnel/:id
// @access  Private/Admin
const deleteDeliveryPerson = asyncHandler(async (req, res) => {
  const deliveryPerson = await DeliveryPerson.findById(req.params.id);

  if (deliveryPerson) {
    await deliveryPerson.deleteOne();
    res.json({ message: 'Delivery person removed' });
  } else {
    res.status(404);
    throw new Error('Delivery person not found');
  }
});

module.exports = {
  getDeliveryPersonnel,
  createDeliveryPerson,
  updateDeliveryPerson,
  deleteDeliveryPerson,
};
