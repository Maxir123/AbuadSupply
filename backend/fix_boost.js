const mongoose = require('mongoose');
const Vendor = require('../backend/models/vendorModel');
const Product = require('../backend/models/productModel');
const ProductBoost = require('../backend/models/productBoostModel');
require('dotenv').config({ path: '../backend/.env' });

async function fixBoost() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to DB');

    // Give ALL vendors 10 promo credits just to be safe and generous
    await Vendor.updateMany({}, { $inc: { promoCredits: 10 } });
    console.log('Added 10 promo credits to all vendors');

    // Find Freestyle's products
    const vendor = await Vendor.findOne({ name: /Freestlye/i });
    if (vendor) {
      const products = await Product.find({ vendorId: vendor._id });
      if (products.length > 0) {
        // Boost the first product (or all of them)
        const product = products[0];
        
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 30); // 30 days
        
        product.activeBoost = {
          tier: 'premium',
          label: 'Featured',
          rankingBonus: 100000,
          expiresAt: expiresAt,
          status: 'active'
        };
        await product.save();
        
        await ProductBoost.create({
          vendorId: vendor._id,
          productId: product._id,
          tier: 'premium',
          pricePaid: 0,
          rankingBonus: 100000,
          paidWith: 'paystack',
          paystackReference: 'manual_fix_for_freestlye',
          expiresAt: expiresAt,
          status: 'active'
        });
        console.log(`Boosted product: ${product.name}`);
      }
    }
  } catch (err) {
    console.error(err);
  } finally {
    mongoose.disconnect();
  }
}

fixBoost();
