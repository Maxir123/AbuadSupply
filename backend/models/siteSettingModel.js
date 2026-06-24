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
        "AbuadSupply is your trusted marketplace for quality products, connecting buyers with reliable vendors across multiple categories.",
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
      default: "+2349039557658", // Replace with actual support number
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
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("SiteSetting", siteSettingSchema);