const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const validator = require('validator');

const vendorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please enter a name'],
      trim: true,
    },

    email: {
      type: String,
      required: [true, 'Please enter an email'],
      unique: true,
      lowercase: true,
      trim: true,
      validate: [validator.isEmail, 'Please enter a valid email'],
    },

    password: {
      type: String,
      required: [true, 'Please enter a password'],
      minlength: [6, 'Minimum password length is 6 characters'],
    },

    description: {
      type: String,
      default: '',
    },

    address: {
      type: String,
      required: true,
      trim: true,
    },

    phoneNumber: {
      type: String,
      required: true,
      trim: true,
    },

    role: {
      type: String,
      default: 'Vendor',
    },

    avatar: {
      url: { type: String, default: '' },
      public_id: { type: String, default: '' },
    },

    matricNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    department: {
      type: String,
      required: true,
      trim: true,
    },

    studentIdCard: {
      url: { type: String, default: '' },
      public_id: { type: String, default: '' },
    },

    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },

    rejectionReason: {
      type: String,
      default: null,
    },

    registrationFeePaid: {
      type: Boolean,
      default: false,
    },

    paystackReference: {
      type: String,
      default: null,
    },

    subscription: {
      plan: {
        type: String,
        enum: ['intro-3-months', 'monthly'],
        default: 'intro-3-months',
      },
      price: {
        type: Number,
        default: 25000,
      },
      status: {
        type: String,
        enum: ['active', 'inactive', 'expired'],
        default: 'inactive',
      },
      startDate: {
        type: Date,
        default: null,
      },
      expiresAt: {
        type: Date,
        default: null,
      },
    },

    zipCode: {
      type: String,
      required: true,
      trim: true,
    },

    vendorBankInfo: {
      accountHolderName: { type: String, default: '' },
      bankName: { type: String, default: '' },
      bankAccountNumber: { type: String, default: '' },
      iban: { type: String, default: '' },
    },

    isBlocked: {
      type: Boolean,
      default: false,
    },

    resetPasswordToken: String,
    resetPasswordExpire: Date,
  },
  { timestamps: true }
);

vendorSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

vendorSchema.statics.login = async function (email, password) {
  if (!email || !password) {
    throw Error('All fields must be filled');
  }

  const user = await this.findOne({ email });

  if (!user) {
    throw Error('Incorrect email');
  }

  const match = await bcrypt.compare(password, user.password);
  if (!match) {
    throw Error('Incorrect password');
  }

  return user;
};

module.exports = mongoose.model('Vendor', vendorSchema);