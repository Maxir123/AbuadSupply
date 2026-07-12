require('dotenv').config({ path: 'c:\\Users\\maxBuisness\\OneDrive\\Documentos\\abuadsupply\\AbuadSupply\\backend\\.env' });
const mongoose = require('mongoose');
const Order = require('./models/orderModel');

mongoose.connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(async () => {
    const orders = await Order.find().sort({createdAt: -1}).limit(1);
    console.log(JSON.stringify(orders, null, 2));
    process.exit(0);
  })
  .catch(err => {
    console.error(err);
    process.exit(1);
  });
