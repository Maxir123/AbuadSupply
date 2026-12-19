const expressAsyncHandler = require("express-async-handler");
const SiteSettings = require("../models/siteSettingModel");
const cloudinary = require("../utils/cloudinary");
const { isValidKobo } = require("../core/money");
const { logAuditSafe } = require("../core/audit");

// Public, read-only settings (no auth)
const getPublicSiteSettings = expressAsyncHandler(async (req, res) => {
  let settings = await SiteSettings.findOne().lean();
  if (!settings) {
    settings = await SiteSettings.create({});
  }
  // Only expose what the storefront needs
  const payload = {
    siteName: settings.siteName || "AbuadSupply",
    logo: settings.logo || null,
    notifications: settings.notifications || {},
    advanced: {
      maintenanceMode: !!settings.advanced?.maintenanceMode,
      maintenanceEndTime: settings.advanced?.maintenanceEndTime || null,
      adminOnlyMode: !!settings.advanced?.adminOnlyMode,
      enableErrorLogging: !!settings.advanced?.enableErrorLogging,
      defaultMetaTitle: settings.advanced?.defaultMetaTitle || "",
      defaultMetaDescription: settings.advanced?.defaultMetaDescription || "",
    },
    deliveryFees: {
      standardDeliveryFee: Number(
        settings.deliveryFees?.standardDeliveryFee > 0
          ? settings.deliveryFees.standardDeliveryFee
          : settings.deliveryFees?.externalDeliveryFee ?? 350000
      ),
      freeShippingThreshold: Number(settings.deliveryFees?.freeShippingThreshold ?? 5000000),
      platformFeeKobo: Number(settings.deliveryFees?.platformFeeKobo ?? 20000),
      pickupDiscount: Number(settings.deliveryFees?.pickupDiscount ?? 0),
    },
    boostTiers: settings.boostTiers || {},
  };

  res.status(200).json(payload);
});

// Get Site Settings
const getSiteSettings = expressAsyncHandler(async (req, res) => {
  let settings = await SiteSettings.findOne();
  if (!settings) {
    settings = await SiteSettings.create({});
  }
  res.status(200).json(settings);
});

// Update Site Settings
const updateSiteSettings = expressAsyncHandler(async (req, res) => {
  let settings = await SiteSettings.findOne();
  if (!settings) {
    settings = await SiteSettings.create({});
  }

  const { siteName, siteDescription, contactEmail, supportPhone } = req.body;
  if (siteName !== undefined) settings.siteName = siteName;
  if (siteDescription !== undefined) settings.siteDescription = siteDescription;
  if (contactEmail !== undefined) settings.contactEmail = contactEmail;
  if (supportPhone !== undefined) settings.supportPhone = supportPhone;


  
  // Handle notifications (JSON string from frontend)
  if (req.body.notifications) {
    try {
      const incoming =
        typeof req.body.notifications === "string"
          ? JSON.parse(req.body.notifications)
          : req.body.notifications;

      settings.notifications = {
        ...settings.notifications,
        ...incoming,
      };
    } catch (error) {
      console.error("Failed to parse notifications:", error);
    }
  }

  //For advance site setting 
  if (req.body.advanced) {
    try {
      const parsed =
        typeof req.body.advanced === "string"
          ? JSON.parse(req.body.advanced)
          : req.body.advanced;

      // Parse maintenanceEndTime safely
      if (parsed.maintenanceEndTime) {
        parsed.maintenanceEndTime = new Date(parsed.maintenanceEndTime);
      }
      
      settings.advanced = {
        ...settings.advanced,
        ...parsed,
      };
    } catch (error) {
      console.error("Failed to parse advanced settings:", error);
    }
  }

  if (req.body.vendorRegistration) {
    try {
      const parsed =
        typeof req.body.vendorRegistration === "string"
          ? JSON.parse(req.body.vendorRegistration)
          : req.body.vendorRegistration;
      const nextReg = { ...(settings.vendorRegistration?.toObject ? settings.vendorRegistration.toObject() : settings.vendorRegistration || {}) };
      if (parsed.studentFee !== undefined) {
        const fee = Math.round(Number(parsed.studentFee));
        if (!isValidKobo(fee)) return res.status(400).json({ message: "Invalid studentFee kobo value" });
        nextReg.studentFee = fee;
      }
      if (parsed.externalFee !== undefined) {
        const fee = Math.round(Number(parsed.externalFee));
        if (!isValidKobo(fee)) return res.status(400).json({ message: "Invalid externalFee kobo value" });
        nextReg.externalFee = fee;
      }
      if (parsed.allowRegistration !== undefined) {
        nextReg.allowRegistration = Boolean(parsed.allowRegistration);
      }
      if (parsed.commissionPercentage !== undefined) {
        const pct = Number(parsed.commissionPercentage);
        if (!Number.isFinite(pct) || pct < 0 || pct > 50) {
          return res.status(400).json({ message: "Invalid commissionPercentage (0-50)" });
        }
        nextReg.commissionPercentage = pct;
      }
      settings.vendorRegistration = nextReg;
    } catch (error) {
      console.error("Failed to parse vendorRegistration:", error);
    }
  }

  if (req.body.deliveryFees) {
    try {
      const parsed =
        typeof req.body.deliveryFees === "string"
          ? JSON.parse(req.body.deliveryFees)
          : req.body.deliveryFees;
      const nextFees = {
        ...(settings.deliveryFees?.toObject
          ? settings.deliveryFees.toObject()
          : settings.deliveryFees || {}),
      };
      for (const field of [
        "standardDeliveryFee",
        "campusDeliveryFee",
        "externalDeliveryFee",
        "freeShippingThreshold",
        "platformFeeKobo",
        "pickupDiscount",
      ]) {
        if (parsed[field] !== undefined) {
          const val = Math.round(Number(parsed[field]));
          if (!isValidKobo(val)) {
            return res.status(400).json({ message: `Invalid integer kobo value for ${field}` });
          }
          nextFees[field] = val;
        }
      }
      settings.deliveryFees = nextFees;
    } catch (error) {
      console.error("Failed to parse deliveryFees:", error);
    }
  }

  if (req.body.boostTiers) {
    try {
      const parsed =
        typeof req.body.boostTiers === "string"
          ? JSON.parse(req.body.boostTiers)
          : req.body.boostTiers;
      const nextTiers = { ...(settings.boostTiers?.toObject ? settings.boostTiers.toObject() : settings.boostTiers || {}) };
      for (const tier of ["basic", "standard", "premium"]) {
        if (parsed[tier]) {
          const price = Math.round(Number(parsed[tier].price));
          if (!isValidKobo(price)) {
            return res.status(400).json({ message: `Invalid boost price for ${tier}` });
          }
          nextTiers[tier] = {
            ...(nextTiers[tier] || {}),
            price,
            durationDays: Math.max(1, parseInt(parsed[tier].durationDays, 10) || 7),
            rankingBonus: Math.max(0, Number(parsed[tier].rankingBonus) || 0),
            label: String(parsed[tier].label || tier).slice(0, 40),
          };
        }
      }
      settings.boostTiers = nextTiers;
    } catch (error) {
      console.error("Failed to parse boostTiers:", error);
    }
  }
  // If a new logo file is uploaded via multer, req.file will exist.
  if (req.file) {
    try {
      // If there's an existing logo, delete it from Cloudinary.
      if (settings.logo && settings.logo.public_id) {
        await cloudinary.uploader.destroy(settings.logo.public_id);
      }
      // Use Cloudinary's upload_stream to upload the new logo.
      const streamUpload = (buffer) => {
        return new Promise((resolve, reject) => {
          const stream = cloudinary.uploader.upload_stream(
            { folder: "site_logos", format: "png" },
            (error, result) => {
              if (result) {
                resolve(result);
              } else {
                reject(error);
              }
            }
          );
          stream.end(buffer);
        });
      };

      const result = await streamUpload(req.file.buffer);
      settings.logo = {
        public_id: result.public_id,
        url: result.secure_url,
      };
    } catch (error) {
      console.error("Logo upload error:", error);
      return res.status(500).json({ message: "Logo upload failed", error: error.message });
    }
  }
  // If no file is uploaded but a logo object is sent in the JSON body.
  else if (req.body.logo && typeof req.body.logo === "object") {
    settings.logo = req.body.logo;
  }

  const updatedSettings = await settings.save();
  await logAuditSafe({
    action: "admin_site_settings_updated",
    entity: "SiteSettings",
    entityId: updatedSettings._id,
    performedBy: req.admin,
    req,
    description: "Admin updated site settings",
    metadata: {
      updatedFields: Object.keys(req.body || {}),
      logoUpdated: Boolean(req.file),
    },
  });
  return res.status(200).json({
    success: true,
    message: "Site settings updated successfully",
    settings: updatedSettings,
  });
});

module.exports = {
  getPublicSiteSettings,
  getSiteSettings,
  updateSiteSettings,
};
