const mongoose = require('mongoose');

const deliveryPersonSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please add a name'],
    },
    email: {
      type: String,
      required: [true, 'Please add an email'],
      unique: true,
      match: [
        /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
        'Please add a valid email',
      ],
    },
    phoneNumber: {
      type: String,
      required: [true, 'Please add a phone number'],
    },
    vehicleType: {
      type: String,
      enum: ['Bike', 'Car', 'Van', 'Truck', 'Other'],
      required: [true, 'Please specify a vehicle type'],
    },
    licensePlate: {
      type: String,
    },
    status: {
      type: String,
      enum: ['Active', 'Inactive'],
      default: 'Active',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('DeliveryPerson', deliveryPersonSchema);
