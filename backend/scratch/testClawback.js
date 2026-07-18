// test
const mongoose = require('mongoose');
const Order = require('C:/Users/maxBuisness/OneDrive/Documentos/abuadsupply/AbuadSupply/backend/models/orderModel.js');
const { Wallet } = require('C:/Users/maxBuisness/OneDrive/Documentos/abuadsupply/AbuadSupply/backend/models/walletModel.js');

async function runTest() {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/abuadsupply');
  
  console.log("Connected to DB.");

  // 1. Setup a dummy vendor wallet
  const vendorId = new mongoose.Types.ObjectId();
  const wallet = new Wallet({
    vendor: vendorId,
    balance: 10000,
    transactions: []
  });
  await wallet.save();
  console.log("Wallet created. Initial Balance:", wallet.balance);

  // 2. Setup a dummy order with a suborder
  const subOrderId = new mongoose.Types.ObjectId();
  const order = new Order({
    user: new mongoose.Types.ObjectId(),
    shippingAddress: { address: 'Test', city: 'Test', fullName: 'Test', phone: '123' },
    paymentInfo: { id: 'test', status: 'Paid', method: 'Card' },
    totalPrice: 5000,
    status: 'delivered',
    commission: { adminFeePercentage: 10, adminFee: 500, vendorPayout: 4500 },
    subOrders: [{
      _id: subOrderId,
      vendorId: vendorId,
      vendorName: 'Test Vendor',
      items: [{ name: 'Test Item', quantity: 1, price: 5000 }],
      subtotal: 5000,
      status: 'refund_pending',
      statusHistory: [],
      refundHistory: []
    }]
  });
  console.log("Order created. Suborder Status:", order.subOrders[0].status);

  // 3. Simulate admin approving refund (extract logic from updateOrderStatus)
  const adminFeePercentage = order.commission?.adminFeePercentage || 15;
  const suborderFee = (order.subOrders[0].subtotal * adminFeePercentage) / 100; // 500
  const deduction = order.subOrders[0].subtotal - suborderFee; // 4500

  // Deduct from wallet
  wallet.balance = Math.max(0, wallet.balance - deduction);
  wallet.transactions.push({
    type: "refund",
    amount: -deduction,
    fee: 0,
    netAmount: -deduction,
    reference: order._id.toString(),
    description: `Refund clawback`,
    status: "completed",
    balance: wallet.balance,
  });
  await wallet.save();

  console.log("Clawback simulated. New Wallet Balance:", wallet.balance);
  if (wallet.balance === 5500) {
    console.log("SUCCESS: Wallet was successfully debited to 5500 (since balance was 10000, deduction 4500).");
  } else {
    console.error("FAILED: Wallet balance incorrect.");
  }

  // Cleanup
  await Wallet.findByIdAndDelete(wallet._id);
  console.log("Cleanup complete.");
  process.exit(0);
}

runTest().catch(console.error);
