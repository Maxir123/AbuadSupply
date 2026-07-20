const mongoose = require('mongoose');
const path = require('path');
const dns = require('node:dns');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

if (process.platform === 'win32' && process.env.NODE_ENV !== 'production') {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
}

const Product = require('../models/productModel');
const MainCategory = require('../models/mainCategory');
const SubCategory = require('../models/subCategory');
const SubSubCategory = require('../models/subSubCategory');

async function fixCategories() {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    console.log('Connected to Database');

    // Find all products that have a mainCategory but are missing a subCategory
    const products = await Product.find({
      mainCategory: { $exists: true, $ne: null },
      $or: [
        { subCategory: { $exists: false } },
        { subCategory: null }
      ]
    });

    console.log(`Found ${products.length} products missing subCategory.`);

    if (products.length === 0) {
      console.log('No products to fix.');
      process.exit(0);
    }

    // Cache categories to avoid repeated DB calls
    const subcatsByMainCat = {};
    const subsubcatsBySubCat = {};

    let fixedCount = 0;

    for (const product of products) {
      const mainCatId = product.mainCategory.toString();

      // Fetch subcategories for this main category if not cached
      if (!subcatsByMainCat[mainCatId]) {
        const mainCat = await MainCategory.findById(mainCatId).populate('subcategories').lean();
        subcatsByMainCat[mainCatId] = mainCat ? mainCat.subcategories : [];
      }

      const availableSubCats = subcatsByMainCat[mainCatId];

      if (availableSubCats && availableSubCats.length > 0) {
        // Pick the first subcategory
        const chosenSubCat = availableSubCats[0];
        const subCatId = chosenSubCat._id.toString();

        product.subCategory = chosenSubCat._id;

        // Fetch subsubcategories for this subcategory if not cached
        if (!subsubcatsBySubCat[subCatId]) {
           const subCat = await SubCategory.findById(subCatId).populate('subsubcategories').lean();
           subsubcatsBySubCat[subCatId] = subCat ? subCat.subsubcategories : [];
        }

        const availableSubSubCats = subsubcatsBySubCat[subCatId];
        if (availableSubSubCats && availableSubSubCats.length > 0) {
          product.subSubCategory = availableSubSubCats[0]._id;
        }

        await product.save();
        fixedCount++;
        console.log(`Fixed product ${product.name} (assigned subCategory: ${chosenSubCat.name})`);
      } else {
        console.log(`Product ${product.name} has mainCategory without any subcategories. Skipping.`);
      }
    }

    console.log(`Successfully fixed ${fixedCount} products!`);
    process.exit(0);
  } catch (error) {
    console.error('Error fixing categories:', error);
    process.exit(1);
  }
}

fixCategories();
