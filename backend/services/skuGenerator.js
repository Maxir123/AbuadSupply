const crypto = require("crypto");

class SKUGenerator {
  constructor() {
    this.vendorPrefixes = {};
    this.categoryCodes = {};
  }

  /**
   * Generate intelligent SKU: VENDOR-CATEGORY-VARIANT-COLOR-SIZE
   * Example: ABU-ELE-LAP-BLK-256
   */
  generate(vendor, category, variant = {}) {
    const vendorPrefix = this.getVendorPrefix(vendor.name || vendor._id);
    const categoryCode = this.getCategoryCode(category);
    const variantCode = this.getVariantCode(variant);
    const colorCode = variant.color ? this.getColorCode(variant.color) : "XX";
    const sizeCode = variant.size ? variant.size.toUpperCase().replace(/[^A-Z0-9]/g, "") : "00";
    const unique = crypto.randomBytes(2).toString("hex").toUpperCase();

    const skuParts = [vendorPrefix, categoryCode, variantCode, colorCode, sizeCode].filter(Boolean);
    return `${skuParts.join("-")}-${unique}`;
  }

  /**
   * Generate a GTIN-compatible barcode (EAN-13 style)
   */
  generateBarcode() {
    const prefix = "200"; // marketplace prefix
    const random = String(Math.floor(Math.random() * 1000000000)).padStart(9, "0");
    const barcode = prefix + random;

    // Calculate check digit
    let sum = 0;
    for (let i = 0; i < barcode.length; i++) {
      sum += parseInt(barcode[i]) * (i % 2 === 0 ? 1 : 3);
    }
    const checkDigit = (10 - (sum % 10)) % 10;

    return barcode + checkDigit;
  }

  getVendorPrefix(name) {
    if (this.vendorPrefixes[name]) return this.vendorPrefixes[name];

    const words = name.split(/[\s_-]+/);
    let prefix = "";
    if (words.length >= 2) {
      prefix = words[0].substring(0, 2) + words[1].substring(0, 1);
    } else {
      prefix = name.substring(0, 3);
    }

    this.vendorPrefixes[name] = prefix.toUpperCase();
    return this.vendorPrefixes[name];
  }

  getCategoryCode(category) {
    if (!category) return "GEN";
    if (this.categoryCodes[category]) return this.categoryCodes[category];

    const words = category.split(/[\s_-/]+/);
    let code = "";
    if (words.length >= 2) {
      code = words.map(w => w[0]).join("").substring(0, 3);
    } else {
      code = category.substring(0, 3);
    }

    this.categoryCodes[category] = code.toUpperCase();
    return this.categoryCodes[category];
  }

  getVariantCode(variant) {
    if (variant.sku) return variant.sku.substring(0, 3).toUpperCase();
    if (variant.material) return variant.material.substring(0, 3).toUpperCase();
    if (variant.storage) return variant.storage.toString();
    if (variant.ram) return `RAM${variant.ram}`;
    return "VAR";
  }

  getColorCode(color) {
    const colorMap = {
      black: "BLK", white: "WHT", red: "RED", blue: "BLU", green: "GRN",
      yellow: "YLW", purple: "PPL", orange: "ORG", pink: "PNK", gray: "GRY",
      grey: "GRY", brown: "BRN", gold: "GLD", silver: "SLV", navy: "NVY",
      beige: "BGE", ivory: "IVY", teal: "TEL", maroon: "MRN", coral: "CRL",
    };
    return colorMap[color.toLowerCase()] || color.substring(0, 3).toUpperCase();
  }
}

module.exports = new SKUGenerator();
