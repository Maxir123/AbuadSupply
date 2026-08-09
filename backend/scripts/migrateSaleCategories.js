/**
 * One-time migration script: converts any Sale documents that still
 * store string slugs in mainCategory / subCategory / subSubCategory
 * into proper ObjectId references.
 *
 * Run once:  node scripts/migrateSaleCategories.js
 */

require("dotenv").config({ path: require("path").join(__dirname, "../.env") });
const mongoose = require("mongoose");
const dns = require("node:dns");

if (process.platform === 'win32' && process.env.NODE_ENV !== 'production') {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
}

const Sale = require("../models/saleModel");
const MainCategory = require("../models/mainCategory");
const SubCategory = require("../models/subCategory");
const SubSubCategory = require("../models/subSubCategory");

const MONGO_URI = process.env.MONGO_URI;

async function migrate() {
  console.log("Connecting to database...");
  await mongoose.connect(MONGO_URI);
  console.log("Connected.");

  const sales = await Sale.find({}).lean();
  console.log(`Found ${sales.length} sales to inspect.`);

  let fixed = 0;
  let skipped = 0;

  for (const sale of sales) {
    const updates = {};

    // Check mainCategory
    if (sale.mainCategory && !mongoose.Types.ObjectId.isValid(sale.mainCategory)) {
      const cat = await MainCategory.findOne({
        $or: [{ slug: sale.mainCategory }, { name: new RegExp(`^${sale.mainCategory}$`, "i") }],
      });
      if (cat) {
        updates.mainCategory = cat._id;
        console.log(`  [${sale._id}] mainCategory "${sale.mainCategory}" → ${cat._id} (${cat.name})`);
      } else {
        console.warn(`  [${sale._id}] mainCategory "${sale.mainCategory}" — could not resolve!`);
      }
    }

    // Check subCategory
    if (sale.subCategory && !mongoose.Types.ObjectId.isValid(sale.subCategory)) {
      const sub = await SubCategory.findOne({
        $or: [{ slug: sale.subCategory }, { name: new RegExp(`^${sale.subCategory}$`, "i") }],
      });
      if (sub) {
        updates.subCategory = sub._id;
        console.log(`  [${sale._id}] subCategory "${sale.subCategory}" → ${sub._id} (${sub.name})`);
      } else {
        console.warn(`  [${sale._id}] subCategory "${sale.subCategory}" — could not resolve!`);
      }
    }

    // Check subSubCategory
    if (sale.subSubCategory && !mongoose.Types.ObjectId.isValid(sale.subSubCategory)) {
      const subSub = await SubSubCategory.findOne({
        $or: [{ slug: sale.subSubCategory }, { name: new RegExp(`^${sale.subSubCategory}$`, "i") }],
      });
      if (subSub) {
        updates.subSubCategory = subSub._id;
        console.log(`  [${sale._id}] subSubCategory "${sale.subSubCategory}" → ${subSub._id} (${subSub.name})`);
      } else {
        console.warn(`  [${sale._id}] subSubCategory "${sale.subSubCategory}" — could not resolve!`);
      }
    }

    if (Object.keys(updates).length > 0) {
      await Sale.updateOne({ _id: sale._id }, { $set: updates });
      fixed++;
    } else {
      skipped++;
    }
  }

  console.log(`\nDone! Fixed: ${fixed}, Already correct: ${skipped}`);
  await mongoose.disconnect();
}

migrate().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
