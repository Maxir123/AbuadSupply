require('dotenv').config();
require('colors');
const mongoose = require('mongoose');
const Order = require('./models/orderModel');
const connectDB = require('./config/db');

async function run() {
  await connectDB();
  const vId = '6a5436ffb014711ceef95527';
  
  const start = new Date();
  start.setDate(start.getDate() - 30);
  
  const matchStage = {
    createdAt: { $gte: start, $lte: new Date() },
    $or: [
      { vendorId: vId },
      { "subOrders.vendorId": vId }
    ],
    status: { $ne: 'payment_pending' }
  };

  const orders = await Order.find(matchStage).lean();
  
  console.log(`Found ${orders.length} orders in the last 30 days`);
  
  let totalRevenue = 0;
  for (const order of orders) {
    let rev = 0;
    let counted = false;
    if (order.subOrders && order.subOrders.length > 0) {
      const sub = order.subOrders.find(s => s.vendorId && s.vendorId.toString() === vId);
      if (sub && !["rejected_by_vendor", "cancelled"].includes(sub.status)) {
        counted = true;
        rev = sub.subtotal || 0;
        console.log(`Order ${order._id} (subOrder): status=${sub.status}, subtotal=${rev}`);
      } else if (sub) {
        console.log(`Order ${order._id} (subOrder): status=${sub.status}, NOT COUNTED`);
      }
    } else {
      if (!["cancelled", "failed"].includes(order.status) && 
          !["cancelled", "payment_failed"].includes(order.parentStatus)) {
        counted = true;
        rev = order.totalPrice || 0;
        console.log(`Order ${order._id} (legacy): status=${order.status}, totalPrice=${rev}`);
      } else {
        console.log(`Order ${order._id} (legacy): status=${order.status}, NOT COUNTED`);
      }
    }
    if (counted) totalRevenue += rev;
  }
  
  console.log(`Total Revenue: ${totalRevenue}`);
  process.exit(0);
}
run().catch(console.error);
