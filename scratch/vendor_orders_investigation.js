const mongoose = require('mongoose');
const Order = require('../backend/models/orderModel');
const Vendor = require('../backend/models/vendorModel');
const Wallet = require('../backend/models/walletModel');
const WalletTransaction = require('../backend/models/walletTransactionModel');
const connectDB = require('../backend/config/db');

async function run() {
  await connectDB();
  
  // Find the vendor by email (Max's vendor account)
  const vendor = await Vendor.findOne({}); // get any vendor, or we can get Max's
  console.log(`Checking for vendor: ${vendor._id}`);

  // Get orders
  const orders = await Order.find({
    $or: [{ vendorId: vendor._id }, { "subOrders.vendorId": vendor._id }],
    status: { $ne: 'payment_pending' }
  });

  console.log(`Found ${orders.length} orders for vendor`);

  let totalRev = 0;
  for (const order of orders) {
    let rev = 0;
    let status = order.status;
    let subStatus = null;
    let payoutReleaseAt = null;
    let payoutStatus = null;

    if (order.subOrders && order.subOrders.length > 0) {
      const sub = order.subOrders.find(s => s.vendorId.toString() === vendor._id.toString());
      if (sub && !["rejected_by_vendor", "cancelled"].includes(sub.status)) {
        rev = sub.subtotal;
        subStatus = sub.status;
        payoutReleaseAt = sub.payoutReleaseAt;
        payoutStatus = sub.payoutStatus;
      }
    } else {
      if (!["cancelled", "failed"].includes(order.status)) {
        rev = order.totalPrice;
      }
    }

    if (rev > 0) {
      totalRev += rev;
      console.log(`Order ${order._id}: status=${status}, subStatus=${subStatus}, subtotal=${rev}, payoutStatus=${payoutStatus}, releaseAt=${payoutReleaseAt}`);
      
      const tx = await WalletTransaction.findOne({ order: order._id, vendor: vendor._id });
      console.log(`  -> WalletTransaction: ${tx ? tx.type + ' (' + tx.status + ')' : 'NONE'}`);
    }
  }
  
  console.log(`Total Revenue logic: ${totalRev}`);

  const wallet = await Wallet.findOne({ vendor: vendor._id });
  console.log(`Wallet state:`, wallet);

  process.exit(0);
}

run().catch(console.error);
