const mongoose = require('mongoose');
const { koboField } = require('../core/money');

const siteSettingSchema = new mongoose.Schema(
  {
    siteName: {
      type: String,
      default: "AbuadSupply",
    },

    siteDescription: {
      type: String,
      default:
        "AbuadSupply is a Nigerian e-commerce and social-commerce marketplace connecting buyers, creators, and trusted sellers.",
    },

    logo: {
      url: {
        type: String,
        default: "",
      },
      public_id: {
        type: String,
        default: "",
      },
    },

    defaultCurrency: {
      type: String,
      default: "NGN",
    },

    contactEmail: {
      type: String,
      default: "support@abuadsupply.com",
    },

    supportPhone: {
      type: String,
      default: "07041665118", // Replace with actual support number
    },

    notifications: {
      newUserRegistered: {
        type: Boolean,
        default: true,
      },
      newVendorRegistered: {
        type: Boolean,
        default: true,
      },
      newOrderPlaced: {
        type: Boolean,
        default: true,
      },
      refundRequested: {
        type: Boolean,
        default: true,
      },
      productReviewSubmitted: {
        type: Boolean,
        default: true,
      },
    },

    advanced: {
      maintenanceMode: {
        type: Boolean,
        default: false,
      },

      defaultMetaTitle: {
        type: String,
        default: "AbuadSupply - Your Trusted Marketplace",
      },

      defaultMetaDescription: {
        type: String,
        default:
          "Shop quality products from trusted vendors on AbuadSupply. Fast, secure, and convenient online marketplace.",
      },

      enableErrorLogging: {
        type: Boolean,
        default: true,
      },

      adminOnlyMode: {
        type: Boolean,
        default: false,
      },

      maintenanceEndTime: {
        type: Date,
      },
    },
    vendorRegistration: {
      fees: {
        standard: koboField({ defaultValue: 0 }),
        student: koboField({ defaultValue: 500000 }),
        external: koboField({ defaultValue: 1500000 }),
        renewal: koboField({ defaultValue: 500000 }),
        featured: koboField({ defaultValue: 1000000 }),
      },
      commissionPercentage: { type: Number, default: 5 },
      maxUploadSizeMb: { type: Number, default: 5 }
    },

    // Delivery fee configuration (integer kobo)
    deliveryFees: {
      standardDeliveryFee: koboField({ defaultValue: 350000 }),
      campusDeliveryFee: koboField({ defaultValue: 100000 }),
      externalDeliveryFee: koboField({ defaultValue: 500000 }),
      freeShippingThreshold: koboField({ defaultValue: 5000000 }),
      platformFeeKobo: koboField({ defaultValue: 20000 }),
      pickupDiscount: koboField({ defaultValue: 0 }),
    },

    // Ranking algorithm weights
    rankingWeights: {
      salesPerUnit: { type: Number, default: 15 },
      conversion: { type: Number, default: 500 },
      rating: { type: Number, default: 100 },
      review: { type: Number, default: 5 },
      views: { type: Number, default: 0.1 },
      wishlist: { type: Number, default: 5 },
      engagement: { type: Number, default: 10 },
      freshness: { type: Number, default: 50 },
      officialProduct: { type: Number, default: 100000 },
      productPromotion: { type: Number, default: 25000 },
      sponsorshipPackage: { type: Number, default: 10000 },
    },

    // Feature flags
    featureFlags: {
      wishlistEnabled: { type: Boolean, default: true },
      couponsEnabled: { type: Boolean, default: true },
      flashSalesEnabled: { type: Boolean, default: true },
      customerWalletEnabled: { type: Boolean, default: true },
      disputesEnabled: { type: Boolean, default: true },
      reviewsEnabled: { type: Boolean, default: true },
      vendorSubscriptionsEnabled: { type: Boolean, default: true },
      productPromotionsEnabled: { type: Boolean, default: true },
    },

    // Configurable Boost Tiers for Vendors (integer kobo)
    boostTiers: {
      basic: {
        price: koboField({ defaultValue: 100000 }),
        durationDays: { type: Number, default: 7 },
        rankingBonus: { type: Number, default: 25000 },
        label: { type: String, default: "Boosted" }
      },
      standard: {
        price: koboField({ defaultValue: 180000 }),
        durationDays: { type: Number, default: 14 },
        rankingBonus: { type: Number, default: 50000 },
        label: { type: String, default: "Popular" }
      },
      premium: {
        price: koboField({ defaultValue: 350000 }),
        durationDays: { type: Number, default: 30 },
        rankingBonus: { type: Number, default: 100000 },
        label: { type: String, default: "Featured" }
      }
    },

    // Review thresholds
    reviewSettings: {
      minRatingForBestSeller: { type: Number, default: 4 },
      minReviewsForTopRated: { type: Number, default: 5 },
      autoFlagSuspiciousReviews: { type: Boolean, default: true },
      reviewWindowDays: { type: Number, default: 30 },
    },

    // Wallet settings (integer kobo)
    walletSettings: {
      pendingHoldDays: { type: Number, default: 5 },
      minWithdrawalAmount: koboField({ defaultValue: 200000 }), // N2,000
      maxWithdrawalAmount: koboField({ defaultValue: 50000000 }), // N500,000
      withdrawalFeePercent: { type: Number, default: 0 },
      payoutEnabled: { type: Boolean, default: true },
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("SiteSetting", siteSettingSchema);