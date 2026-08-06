/**
 * migrate_specs.js
 * 
 * This script migrates Product specifications from two unstructured/semi-structured 
 * sources into a unified, structured `specifications` array format.
 * 
 * Usage:
 *   node backend/scripts/migrate_specs.js --dry-run
 *   node backend/scripts/migrate_specs.js --apply
 */

require('dotenv').config({ path: __dirname + '/../.env' });
require('colors');
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const cheerio = require('cheerio');
const Product = require('../models/productModel');
const connectDB = require('../config/db');

const isDryRun = process.argv.includes('--dry-run');
const isApply = process.argv.includes('--apply');

if (!isDryRun && !isApply) {
  console.log('Please specify --dry-run or --apply');
  process.exit(1);
}

// Whitelist of allowed spec labels to extract from unstructured text
const SPEC_WHITELIST = [
  'PROCESSOR', 'MEMORY', 'STORAGE', 'DISPLAY', 'GRAPHICS', 'KEYBOARD', 
  'CAMERA', 'PORTS', 'BATTERY', 'BATTERY TYPE', 'OPERATING SYSTEM', 'OS',
  'WARRANTY', 'CONDITION', 'MODEL', 'BRAND', 'WEIGHT', 'DIMENSIONS',
  'CONNECTIVITY', 'WIRELESS'
];

async function migrate() {
  try {
    console.log(`Connecting to MongoDB...`);
    await connectDB();
    console.log(`Connected. Fetching products...`);

    const products = await Product.find({}).lean();
    console.log(`Found ${products.length} products.`);

    let modifiedCount = 0;
    const backups = [];
    const manualReviewLog = [];

    for (let product of products) {
      let modified = false;
      let originalDescription = product.description;
      let originalAttributes = product.attributes || {};
      
      let newDescriptionHTML = originalDescription;
      let newSpecifications = [];

      // 1. Migrate existing flat `attributes` Map to `specifications` array
      if (originalAttributes && Object.keys(originalAttributes).length > 0) {
        for (const [key, value] of Object.entries(originalAttributes)) {
          if (value && typeof value === 'string' && value.trim() !== '') {
            newSpecifications.push({ name: key, value: value.trim() });
            modified = true;
          }
        }
      }

      // 2. HTML-Safe Parsing of Description for unstructured specs
      if (originalDescription && originalDescription.includes('<')) {
        const $ = cheerio.load(originalDescription, null, false);
        
        // Find block level elements to test (p, div, li)
        $('p, div, li').each((i, el) => {
          const text = $(el).text().trim();
          
          // Match standard pattern: "LABEL: Value" or "LABEL - Value"
          const match = text.match(/^([A-Z\s]+)[\s]*[:\-][\s]*(.+)$/i);
          
          if (match) {
            const rawLabel = match[1].trim();
            const value = match[2].trim();
            const upperLabel = rawLabel.toUpperCase();
            
            if (SPEC_WHITELIST.includes(upperLabel)) {
              // Valid spec found!
              
              // Check if we already migrated this from attributes to avoid duplicates
              const exists = newSpecifications.find(s => s.name.toUpperCase() === upperLabel);
              if (!exists) {
                newSpecifications.push({ name: rawLabel, value: value });
              }
              
              // Remove the element completely from the HTML
              $(el).remove();
              modified = true;
            } else if (rawLabel === rawLabel.toUpperCase() && rawLabel.length > 2) {
              // It looks like a spec (ALL CAPS: value), but wasn't on whitelist. Log it!
              manualReviewLog.push(`[UNRECOGNIZED SPEC] Product: ${product.name} (${product._id}) | Line: "${text}"`);
            }
          } else if (text.toUpperCase() === 'TECHNICAL SPECIFICATION' || text.toUpperCase() === 'TECHNICAL SPECIFICATIONS' || text.toUpperCase() === 'SPECIFICATIONS') {
            // Remove the header line
            $(el).remove();
            modified = true;
          }
        });
        
        // Save the cleaned HTML back
        newDescriptionHTML = $.html();
        if (newDescriptionHTML !== originalDescription) {
            modified = true;
        }
      }

      // 3. Log / Apply changes
      if (modified) {
        modifiedCount++;
        
        if (isDryRun) {
          console.log(`\n=================================================`);
          console.log(`PRODUCT: ${product.name} (${product._id})`);
          console.log(`-------------------------------------------------`);
          console.log(`OLD ATTRIBUTES:\n`, originalAttributes);
          console.log(`\nEXTRACTED SPECIFICATIONS:\n`, newSpecifications);
          console.log(`\nMODIFIED DESCRIPTION (TRUNCATED):\n`, newDescriptionHTML.substring(0, 500) + (newDescriptionHTML.length > 500 ? '...' : ''));
          console.log(`=================================================\n`);
        }
        
        if (isApply) {
          // Backup before saving
          backups.push({
            _id: product._id,
            name: product.name,
            old_description: originalDescription,
            old_attributes: originalAttributes
          });

          await Product.updateOne(
            { _id: product._id }, 
            { 
              $set: { 
                description: newDescriptionHTML, 
                specifications: newSpecifications 
              },
              $unset: {
                attributes: 1 // Completely remove attributes field!
              }
            }
          );
        }
      }
    }

    if (isApply && backups.length > 0) {
      const backupPath = path.join(__dirname, '..', `specs_migration_backup_${Date.now()}.json`);
      fs.writeFileSync(backupPath, JSON.stringify(backups, null, 2));
      console.log(`\n[SUCCESS] Applied changes to ${modifiedCount} products.`);
      console.log(`[BACKUP] Saved pre-migration states to: ${backupPath}`);
    } else if (isDryRun) {
      console.log(`\n[DRY RUN] Would modify ${modifiedCount} products.`);
    }

    if (manualReviewLog.length > 0) {
      const logPath = path.join(__dirname, '..', `manual_review_specs_${Date.now()}.log`);
      fs.writeFileSync(logPath, manualReviewLog.join('\n'));
      console.log(`\n[WARNING] Found ${manualReviewLog.length} unrecognized potential spec lines. See: ${logPath}`);
    }

  } catch (error) {
    console.error('Migration failed:', error);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

migrate();
