require('dotenv').config();
const mongoose = require('mongoose');
const Order = require('./models/orderModel');

mongoose.connect(process.env.MONGO_URI).then(async () => {
  const topVendorsAggregate = await Order.aggregate([
    { $unwind: "$subOrders" },
    { $group: { 
        _id: "$subOrders.vendorId", 
        name: { $first: "$subOrders.vendorName" }, 
        totalRevenue: { $sum: "$subOrders.subtotal" }, 
        totalOrders: { $sum: 1 },
        statuses: { $addToSet: "$subOrders.status" }
    } },
    { $sort: { totalRevenue: -1 } },
    { $limit: 3 }
  ]);
  console.log(JSON.stringify(topVendorsAggregate, null, 2));
  process.exit(0);
}).catch(console.error);
