const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const validator = require('validator');
const { koboField } = require('../core/money');

const vendorSchema = new mongoose.Schema(
  {
    clerkUserId: {
      type: String,
      unique: true,
      sparse: true,
    },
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
      required: false, // Optional due to Clerk integration
      minlength: [6, 'Minimum password length is 6 characters'],
    },

    description: {
      type: String,
      default: '',
    },

    address: {
      type: String,
      default: "",
      trim: true,
    },

    phoneNumber: {
      type: String,
      required: true,
      trim: true,
    },
    storeNameColor: {
      type: String,
      default: "#111827", // Default tailwind gray-900
    },

    // Payout Details
    bankName: { type: String },
    bankCode: { type: String },
    accountNumber: { type: String },
    accountName: { type: String },
    recipientCode: { type: String },

    role: {
      type: String,
      default: 'Vendor',
    },

    avatar: {
      url: { type: String, default: '' },
      public_id: { type: String, default: '' },
    },

    banner: {
      url: { type: String, default: '' },
      public_id: { type: String, default: '' },
    },

    followers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    ],

    vendorType: { 
      type: String, 
      enum: ["standard", "individual", "business", "company", "organization", "external", "student", "faculty"], 
      default: "standard" 
    },
    matricNumber: {
      type: String,
      sparse: true,
      trim: true,
    },

    department: {
      type: String,
      trim: true,
    },
    level: { type: String, trim: true },
    faculty: { type: String, trim: true },
    selfieHoldingId: {
      url: { type: String, default: '' },
      public_id: { type: String, default: '' },
    },
    businessName: { type: String, trim: true },
    businessType: { type: String, trim: true },
    cacNumber: { type: String, trim: true },
    socialMediaUrl: { type: String, trim: true },
    governmentId: {
      url: { type: String, default: '' },
      public_id: { type: String, default: '' },
    },
    guarantorName: { type: String }, guarantorPhone: { type: String }, guarantorRelationship: { type: String }, utilityBill: {
      url: { type: String, default: '' },
      public_id: { type: String, default: '' },
    },
    cacCertificate: {
      url: { type: String, default: '' },
      public_id: { type: String, default: '' },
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

    isVerified: {
      type: Boolean,
      default: false,
      index: true,
    },

    // ── Official University Store Fields (Phase 2) ──────────────────────────
    // When isSystemVendor is true, this vendor represents an official university
    // store (e.g. ABUAD Supply, Bookshop, ICT Centre). These accounts are seeded
    // at server startup, cannot be deleted, and do not require registration fees.
    isSystemVendor: {
      type: Boolean,
      default: false,
      index: true,
    },

    // storeType identifies which official store this is, enabling multi-store
    // support. Future stores (Bookshop, ICT, Medical Centre) simply get a new slug.
    storeType: {
      type: String,
      enum: [
        null, // null = regular vendor
        'abuad_supply',
        'bookshop',
        'ict_centre',
        'medical_centre',
        'admissions',
        'hostels',
      ],
      default: null,
    },

    // Human-readable display config for the official store badge and label
    officialStoreConfig: {
      displayName: { type: String }, // e.g. "ABUAD Supply"
      tagline: { type: String },     // e.g. "Sold directly by the university"
      logoUrl: { type: String },
      accentColor: { type: String, default: '#1a56db' },
      isLocked: { type: Boolean, default: true }, // prevents admin deletion
    },
    // ───────────────────────────────────────────────────────────────────────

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
        default: 'starter',
      },
      price: koboField({ defaultValue: 2500000 }),
      status: {
        type: String,
        enum: ['active', 'inactive', 'expired', 'grace_period'],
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

    promoCredits: {
      type: Number,
      default: 0,
      min: 0,
    },

    zipCode: {
      type: String,
      default: "",
      trim: true,
    },

    vendorBankInfo: {
      accountHolderName: { type: String, default: '' },
      bankName: { type: String, default: '' },
      bankAccountNumber: { type: String, default: '' },
      recipientCode: { type: String, default: '' },
    },
    bankDetails: {
      bankName: { type: String, default: '' },
      bankCode: { type: String, default: '' },
      accountName: { type: String, default: '' },
      accountNumber: { type: String, default: '' },
      recipientCode: { type: String, default: '' },
      verified: { type: Boolean, default: false },
    },
    bankDetailsLastUpdatedAt: { type: Date },
    bankDetailsLastChangedAt: { type: Date },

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
