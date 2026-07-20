const mongoose = require('mongoose');
const Sale = require('./models/saleModel');
const Product = require('./models/productModel');
require('dotenv').config({ path: './.env' });

async function check() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected');

    const sales = await Sale.find({ 'activeBoost.status': 'active' });
    console.log('Sales boosted:', sales.map(s => s._id));

    const products = await Product.find({ 'activeBoost.status': 'active' });
    console.log('Products boosted:', products.map(p => p._id));

    mongoose.disconnect();
  } catch(e) {
    console.error(e);
  }
}

check();
