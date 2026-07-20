const mongoose = require('mongoose');
const Product = require('../models/productModel');
const Sale = require('../models/saleModel');
const ProductBoost = require('../models/productBoostModel');
require('dotenv').config();

async function run() {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/abuad-supply-db');
  
  const boosts = await ProductBoost.find({ status: 'active' }).lean();
  console.log("Active Boosts:", boosts.length);

  for (const b of boosts) {
    const p = await Product.findById(b.productId).lean();
    if (p) console.log("Product:", p._id, p.activeBoost);
    
    const s = await Sale.findById(b.productId).lean();
    if (s) console.log("Sale:", s._id, s.activeBoost);
  }
  
  process.exit();
}
run();
