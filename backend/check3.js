require('dotenv').config();
const connectDB = require('./config/db');
const Order = require('./models/orderModel');

async function run() {
  await connectDB();
  const vId = '6a5436ffb014711ceef95527';
  
  const orders = await Order.find({ "subOrders.vendorId": vId, status: { $ne: 'payment_pending' } }).lean();
  
  console.log(`Found ${orders.length} orders for vendor`);
  
  for (const order of orders) {
    const sub = order.subOrders.find(s => s.vendorId.toString() === vId);
    if (sub && !["rejected_by_vendor", "cancelled"].includes(sub.status)) {
      console.log(`Order ${order._id}: subStatus=${sub.status}, subtotal=${sub.subtotal}, netAmount=${sub.vendorNetAmount}, commission=${sub.platformCommission}, payoutStatus=${sub.payoutStatus}`);
    }
  }
  process.exit(0);
}
run().catch(console.error);
