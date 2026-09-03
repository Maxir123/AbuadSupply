/**
 * backfill_campus_availability.js
 *
 * One-shot migration — run once:
 *   node backend/scripts/backfill_campus_availability.js
 *
 * Looks up every Product missing campusAvailability, fetches its vendor's
 * vendorType, applies the same derivation rule as createProduct, and writes
 * the value. Products that already have campusAvailability set are skipped.
 *
 * Safe to re-run: the $exists:false filter ensures already-migrated docs
 * are never touched again.
 */

'use strict';

require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const mongoose = require('mongoose');
const Product = require('../models/productModel');
const Vendor  = require('../models/vendorModel');

const ON_CAMPUS_VENDOR_TYPES = ['student', 'faculty'];

async function run() {
  const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
  if (!uri) {
    console.error('ERROR: MONGO_URI / MONGODB_URI not set in environment.');
    process.exit(1);
  }

  await mongoose.connect(uri);
  console.log('Connected to MongoDB.');

  // Only touch products that are genuinely missing the field
  const missing = await Product.find({ campusAvailability: { $exists: false } })
    .select('_id vendorId campusAvailability')
    .lean();

  console.log(`\nProducts missing campusAvailability: ${missing.length}`);

  if (missing.length === 0) {
    console.log('Nothing to migrate. Exiting.');
    await mongoose.disconnect();
    return;
  }

  // Collect unique vendor IDs to avoid N+1 lookups
  const vendorIds = [...new Set(missing.map(p => String(p.vendorId)).filter(Boolean))];
  const vendors = await Vendor.find({ _id: { $in: vendorIds } })
    .select('_id vendorType')
    .lean();

  const vendorTypeMap = {};
  for (const v of vendors) {
    vendorTypeMap[String(v._id)] = v.vendorType;
  }

  let countOnCampus = 0;
  let countOffCampus = 0;
  let countNoVendor  = 0;
  let countSkipped   = 0; // already had value (shouldn't happen given filter, but guard anyway)

  const ops = [];

  for (const product of missing) {
    if (product.campusAvailability) {
      countSkipped++;
      continue;
    }

    const vType = vendorTypeMap[String(product.vendorId)];
    let derived;

    if (!vType) {
      // Vendor deleted or vendorId missing — default to off_campus conservatively
      derived = 'off_campus';
      countNoVendor++;
    } else if (ON_CAMPUS_VENDOR_TYPES.includes(vType)) {
      derived = 'on_campus';
      countOnCampus++;
    } else {
      derived = 'off_campus';
      countOffCampus++;
    }

    ops.push({
      updateOne: {
        filter: { _id: product._id, campusAvailability: { $exists: false } },
        update:  { $set: { campusAvailability: derived } },
      },
    });
  }

  if (ops.length > 0) {
    const result = await Product.bulkWrite(ops, { ordered: false });
    console.log(`\nBulkWrite result:`);
    console.log(`  matchedCount:  ${result.matchedCount}`);
    console.log(`  modifiedCount: ${result.modifiedCount}`);
  }

  console.log('\n── Backfill Summary ─────────────────────────────────────────');
  console.log(`  Already had campusAvailability (skipped): ${countSkipped}`);
  console.log(`  Set to on_campus  (student/faculty):      ${countOnCampus}`);
  console.log(`  Set to off_campus (external/company/org): ${countOffCampus}`);
  console.log(`  Set to off_campus (vendor not found):     ${countNoVendor}`);
  console.log(`  Total processed:                          ${ops.length}`);
  console.log('─────────────────────────────────────────────────────────────\n');

  await mongoose.disconnect();
  console.log('Disconnected. Migration complete.');
}

run().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
