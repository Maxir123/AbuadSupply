const mongoose = require('mongoose');

const siteSettingSchema = new mongoose.Schema(
  {
    siteName: {
      type: String,
      default: "AbuadSupply",
    },

    siteDescription: {
      type: String,
      default:
        "AbuadSupply is Nigeria's trusted general online marketplace, connecting buyers with reliable vendors across all states and categories.",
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
        default: "AbuadSupply - Nigeria's Online Marketplace",
      },

      defaultMetaDescription: {
        type: String,
        default:
          "Shop quality products from trusted vendors across Nigeria on AbuadSupply. Fast, secure, nationwide delivery.",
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
        standard: { type: Number, default: 0 },
        student: { type: Number, default: 0 },
        external: { type: Number, default: 0 },
        renewal: { type: Number, default: 0 },
        featured: { type: Number, default: 10000 }
      },
      commissionPercentage: { type: Number, default: 5 },
      maxUploadSizeMb: { type: Number, default: 5 }
    },

    // Delivery fee configuration (spec §12)
    deliveryFees: {
      campusDeliveryFee: { type: Number, default: 1000 },     // Legacy fallback
      externalDeliveryFee: { type: Number, default: 3500 },   // Standard Nigeria delivery fee
      freeShippingThreshold: { type: Number, default: 50000 }, // ₦50,000+ free shipping
      pickupDiscount: { type: Number, default: 0 },
    },

    // Ranking algorithm weights (spec §10 — tunable by super admin)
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

    // Feature flags (spec §12 — toggle features without code deploys)
    featureFlags: {
      wishlistEnabled: { type: Boolean, default: true },
      couponsEnabled: { type: Boolean, default: true },
      flashSalesEnabled: { type: Boolean, default: true },
      customerWalletEnabled: { type: Boolean, default: true },
      loyaltyProgramEnabled: { type: Boolean, default: true },
      referralsEnabled: { type: Boolean, default: true },
      // Points credited to a referrer when their referee becomes a vendor
      vendorConversionPoints: { type: Number, default: 100 },
      returnsEnabled: { type: Boolean, default: true },
      disputesEnabled: { type: Boolean, default: true },
      reviewsEnabled: { type: Boolean, default: true },
      vendorSubscriptionsEnabled: { type: Boolean, default: true },
      productPromotionsEnabled: { type: Boolean, default: true },
    },

    // Configurable Boost Tiers for Vendors
    boostTiers: {
      basic: {
        price: { type: Number, default: 1000 },
        durationDays: { type: Number, default: 7 },
        rankingBonus: { type: Number, default: 25000 },
        label: { type: String, default: "Boosted" }
      },
      standard: {
        price: { type: Number, default: 1800 },
        durationDays: { type: Number, default: 14 },
        rankingBonus: { type: Number, default: 50000 },
        label: { type: String, default: "Popular" }
      },
      premium: {
        price: { type: Number, default: 3500 },
        durationDays: { type: Number, default: 30 },
        rankingBonus: { type: Number, default: 100000 },
        label: { type: String, default: "Featured" }
      }
    },

    // Review thresholds (spec §14)
    reviewSettings: {
      minRatingForBestSeller: { type: Number, default: 4 },
      minReviewsForTopRated: { type: Number, default: 5 },
      autoFlagSuspiciousReviews: { type: Boolean, default: true },
      reviewWindowDays: { type: Number, default: 30 },  // days after delivery to leave review
    },

    // Wallet settings (spec §16)
    walletSettings: {
      pendingHoldDays: { type: Number, default: 5 },  // days before moving to available
      minWithdrawalAmount: { type: Number, default: 1000 }, // ₦1,000
      maxWithdrawalAmount: { type: Number, default: 500000 }, // ₦500,000
      withdrawalFeePercent: { type: Number, default: 0 },
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("SiteSetting", siteSettingSchema);