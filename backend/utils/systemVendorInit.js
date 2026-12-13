/**
 * System Vendor Initializer (Phase 2)
 *
 * Seeds permanent, locked official platform store accounts at server startup.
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

// ─── Official flagship store ───────────────────────────────────────────────
const SYSTEM_VENDORS = [
  {
    storeType: "abuad_supply",
    name: "AbuadSupply Official",
    email: "official@abuadsupply.com",
    phoneNumber: "+2348000000001",
    businessName: "AbuadSupply Official",
    businessType: "Official Store",
    officialStoreConfig: {
      displayName: "AbuadSupply Official",
      tagline: "Sold directly by AbuadSupply",
      accentColor: "#1a56db",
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
