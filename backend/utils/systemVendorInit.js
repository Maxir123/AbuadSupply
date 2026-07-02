/**
 * System Vendor Initializer (Phase 2)
 *
 * Seeds permanent, locked official university store accounts at server startup.
 * These vendors cannot be deleted via the admin portal (officialStoreConfig.isLocked = true).
 *
 * To add a new official store (e.g. "Sports Centre") in the future:
 *  1. Add a new entry to SYSTEM_VENDORS below.
 *  2. Add the storeType slug to vendorModel.js storeType enum.
 *  3. Add the prefix to SKUGenerator.OFFICIAL_STORE_PREFIXES.
 *
 * Call initSystemVendors() once from server.js after the DB connects.
 */

const crypto = require("crypto");
const Vendor = require("../models/vendorModel");

// ─── Official university stores ───────────────────────────────────────────────
const SYSTEM_VENDORS = [
  {
    storeType: "abuad_supply",
    name: "ABUAD Supply",
    email: "supply@abuad.edu.ng",
    phoneNumber: "+2348000000001",
    matricNumber: "SYS-ABUAD-SUPPLY",
    department: "University Administration",
    officialStoreConfig: {
      displayName: "ABUAD Supply",
      tagline: "Sold directly by Afe Babalola University",
      accentColor: "#1a56db",
      isLocked: true,
    },
  },
  {
    storeType: "bookshop",
    name: "ABUAD Bookshop",
    email: "bookshop@abuad.edu.ng",
    phoneNumber: "+2348000000002",
    matricNumber: "SYS-ABUAD-BOOKSHOP",
    department: "University Bookshop",
    officialStoreConfig: {
      displayName: "ABUAD Bookshop",
      tagline: "Official academic books and stationery",
      accentColor: "#0e9f6e",
      isLocked: true,
    },
  },
  {
    storeType: "ict_centre",
    name: "ABUAD ICT Centre",
    email: "ict@abuad.edu.ng",
    phoneNumber: "+2348000000003",
    matricNumber: "SYS-ABUAD-ICT",
    department: "ICT Centre",
    officialStoreConfig: {
      displayName: "ICT Centre",
      tagline: "Official tech and computing supplies",
      accentColor: "#7c3aed",
      isLocked: true,
    },
  },
  {
    storeType: "medical_centre",
    name: "ABUAD Medical Centre",
    email: "medical@abuad.edu.ng",
    phoneNumber: "+2348000000004",
    matricNumber: "SYS-ABUAD-MEDICAL",
    department: "Medical Centre",
    officialStoreConfig: {
      displayName: "Medical Centre",
      tagline: "Official health and pharmaceutical supplies",
      accentColor: "#dc2626",
      isLocked: true,
    },
  },
  {
    storeType: "admissions",
    name: "ABUAD Admissions",
    email: "admissions@abuad.edu.ng",
    phoneNumber: "+2348000000005",
    matricNumber: "SYS-ABUAD-ADMISSIONS",
    department: "Admissions Office",
    officialStoreConfig: {
      displayName: "Admissions Office",
      tagline: "Official admission forms and documents",
      accentColor: "#d97706",
      isLocked: true,
    },
  },
  {
    storeType: "hostels",
    name: "ABUAD Hostels",
    email: "hostels@abuad.edu.ng",
    phoneNumber: "+2348000000006",
    matricNumber: "SYS-ABUAD-HOSTELS",
    department: "Student Affairs and Hostels",
    officialStoreConfig: {
      displayName: "ABUAD Hostels",
      tagline: "Official hostel supplies and accessories",
      accentColor: "#059669",
      isLocked: true,
    },
  },
];

/**
 * Ensures all system vendors exist in the database.
 * Idempotent — safe to call on every server restart.
 * @returns {Promise<Map<string, object>>} storeType -> Vendor document map
 */
async function initSystemVendors() {
  const storeMap = new Map();

  for (const config of SYSTEM_VENDORS) {
    try {
      let vendor = await Vendor.findOne({ storeType: config.storeType });

      if (!vendor) {
        const placeholderPassword = crypto.randomBytes(32).toString("hex");

        vendor = await Vendor.create({
          ...config,
          password: placeholderPassword,
          status: "approved",
          isSystemVendor: true,
          registrationFeePaid: true,
          subscription: {
            plan: "intro-3-months",
            status: "active",
            startDate: new Date(),
            expiresAt: null,
          },
        });

        console.log(`[SystemVendor] Created: ${config.officialStoreConfig.displayName} (${vendor._id})`);
      } else {
        let needsSave = false;
        if (!vendor.isSystemVendor) { vendor.isSystemVendor = true; needsSave = true; }
        if (vendor.status !== "approved") { vendor.status = "approved"; needsSave = true; }
        if (vendor.subscription && vendor.subscription.status !== "active") {
          vendor.subscription.status = "active";
          needsSave = true;
        }
        if (needsSave) await vendor.save();
      }

      storeMap.set(config.storeType, vendor);
    } catch (err) {
      console.error(`[SystemVendor] Failed to seed ${config.storeType}:`, err.message);
    }
  }

  console.log(`[SystemVendor] ${storeMap.size} official store(s) ready.`);
  return storeMap;
}

/**
 * Retrieve a system vendor by its storeType slug.
 * @param {string} storeType
 * @returns {Promise<object|null>}
 */
async function getSystemVendorByStoreType(storeType) {
  return Vendor.findOne({ storeType, isSystemVendor: true });
}

module.exports = { initSystemVendors, getSystemVendorByStoreType };
