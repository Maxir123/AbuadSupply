const mongoose = require('mongoose');
const Product = require('./models/productModel');
require('dotenv').config({ path: './.env' });

async function fix() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to DB');
    
    // Find all products that have a compareAtPrice higher than price
    const products = await Product.find({ compareAtPrice: { $gt: 0 } });
    let count = 0;
    
    for (const p of products) {
      if (p.compareAtPrice > p.price) {
        const discountPercent = Math.round(((p.compareAtPrice - p.price) / p.compareAtPrice) * 100);
        p.discountPercent = discountPercent;
        await p.save();
        count++;
      }
    }
    
    console.log(`Successfully updated ${count} products with missing discount percentages.`);
  } catch (err) {
    console.error('Error:', err);
  } finally {
    mongoose.disconnect();
    process.exit(0);
  }
}

fix();
