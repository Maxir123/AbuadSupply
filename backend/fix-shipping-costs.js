require('dotenv').config();
require('colors');
const connectDB = require('./config/db');
const Order = require('./models/orderModel');

connectDB().then(async () => {
  try {
    console.log("Connected. Finding orders...");
    const orders = await Order.find({ shippingCost: { $in: [null, 0, undefined] } });
    let updated = 0;
    for (const order of orders) {
      let cost = 0;
      if (order.deliveryType === 'campus') cost = 1000;
      else if (order.deliveryType === 'external') cost = 5000;
      
      if (cost > 0) {
        order.shippingCost = cost;
        order.totalPrice = (order.subtotal || order.totalPrice) + cost;
        await order.save();
        updated++;
      }
    }
    console.log('Successfully updated ' + updated + ' orders');
  } catch (err) {
    console.error(err);
  } finally {
    process.exit(0);
  }
});
