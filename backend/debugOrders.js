const mongoose = require('mongoose');
const Order = require('./models/orderModel');
const Vendor = require('./models/vendorModel');

require('dotenv').config();

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true });
  const vendor = await Vendor.findOne({}); // Just grab the first vendor assuming it's the main one
  if (!vendor) {
    console.log("No vendor found.");
    process.exit(1);
  }
  const orders = await Order.find({ "subOrders.vendorId": vendor._id }).lean();
  let gross = 0;
  console.log("Vendor ID:", vendor._id);
  orders.forEach(o => {
    const sub = o.subOrders.find(s => s.vendorId.toString() === vendor._id.toString());
    console.log(`Order ${o.orderNumber || o._id}: Status=${sub.status}, PaymentStatus=${o.paymentStatus}, Subtotal=${sub.subtotal}`);
    if (sub && !["rejected_by_vendor", "cancelled", "payment_pending", "refunded", "returned"].includes(sub.status)) {
        gross += sub.subtotal;
    }
  });
  console.log("Calculated Gross Sales:", gross);
  process.exit(0);
}
run();
