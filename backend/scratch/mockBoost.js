const mongoose = require('mongoose');
const Product = require('../models/productModel');
const Sale = require('../models/saleModel');
const ProductBoost = require('../models/productBoostModel');
require('dotenv').config({ path: __dirname + '/../.env' });

async function run() {
  await mongoose.connect(process.env.MONGO_URI);
  
  let product = await Product.findOne({});
  let isSale = false;
  if (!product) {
    product = await Sale.findOne({});
    isSale = true;
  }
  if (!product) {
    console.log("No product or sale found");
    process.exit(1);
  }

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7);

  await ProductBoost.create({
    vendorId: product.vendorId,
    productId: product._id,
    tier: 'basic',
    pricePaid: 1000,
    rankingBonus: 25000,
    paidWith: 'paystack',
    paystackReference: 'mock_ref_' + Date.now(),
    expiresAt,
    status: 'active'
  });

  product.activeBoost = {
    tier: 'basic',
    label: 'Boosted',
    rankingBonus: 25000,
    expiresAt,
    status: 'active'
  };
  await product.save();
  
  console.log("Mock boost created for product:", product.name);
  process.exit();
}
run();
