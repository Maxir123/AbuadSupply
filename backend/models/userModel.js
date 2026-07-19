const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const validator = require("validator");

const userSchema = new mongoose.Schema(
  {
    clerkUserId: {
      type: String,
      unique: true,
      sparse: true,
    },
    name: {
      type: String,
      required: [true, "Please enter a name"],
    },
    email: {
      type: String,
      required: [true, "Please enter an email"],
      unique: true,
      validate: [validator.isEmail, "Please enter a valid email"],
    },
    password: {
      type: String,
      required: false, // Allow Google users to skip password
      validate: {
        validator: function (value) {
          // Only validate length if password is provided
          return !value || value.length >= 6;
        },
        message: "Minimum password length is 6 characters",
      },
    },
    
    phoneNumber: {
      type: String,
      default: 72000000
    },
    addresses: [
      {
        deliveryType: { type: String, enum: ["campus", "external"], default: "external" },
        country: String,
        state: String,
        city: String,
        street: String,
        zipCode: Number,
        addressType: String,
        hostelName: String,
        roomNumber: String,
        phoneNumber: String,
        landmark: String,
        isDefault: { type: Boolean, default: false },
      },
    ],
    role: {
      type: String,
      default: "user",
    },
    followingVendors: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Vendor'
      }
    ],
    avatar: {
      public_id: {
        type: String,
        required: true,
      },
      url: {
        type: String,
        required: true,
      },
    },
    // Payment method - only stores a reference/token, never raw card details
    paymentMethod: {
      type: { type: String, enum: ["card", "bank", "paystack", "stripe", ""], default: "" },
      lastFour: { type: String, default: "" },
      cardBrand: { type: String, default: "" },
      expiryMonth: { type: String, default: "" },
      expiryYear: { type: String, default: "" },
      paystackAuthorization: { type: Object, default: null },
      stripePaymentMethodId: { type: String, default: "" },
    },
    // Referral system
    referralCode: {
      type: String,
      unique: true,
      sparse: true,
    },
    referredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    pointsBalance: {
      type: Number,
      default: 0,
      min: 0,
    },

    resetPasswordToken: String,
    resetPasswordExpire: Date,
    
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Pre-save middleware to hash password
userSchema.pre('save', async function (next) {
  if (!this.isModified('password') || !this.password) {
    return next();
  }

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare user entered password to hashed password in database
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model("User", userSchema);
