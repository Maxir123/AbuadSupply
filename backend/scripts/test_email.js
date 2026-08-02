/**
 * End-to-end test: exercises sendOrderConfirmationEmails() directly
 * using a real order ID from the database (or a synthetic one).
 * Pastes full console output so we can confirm the email path works.
 *
 * Run from backend/:
 *   node scripts/test_email.js
 */
require('dotenv').config();
const dns = require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);
const mongoose = require('mongoose');

async function main() {
  console.log('\n=== EMAIL PATH END-TO-END TEST ===\n');
  console.log('SMTP_HOST:', process.env.SMTP_HOST || '(not set)');
  console.log('SMTP_USER:', process.env.SMTP_USER || '(not set)');
  console.log('SMTP_PASS:', process.env.SMTP_PASS ? '[set, length ' + process.env.SMTP_PASS.length + ']' : '(not set)');
  console.log('ADMIN_EMAIL:', process.env.ADMIN_EMAIL || '(not set)');
  console.log('');

  await mongoose.connect(process.env.MONGO_URI);
  console.log('✅ MongoDB connected');

  // Pull the most recent real order from DB
  const Order = require('../models/orderModel');
  const mostRecentOrder = await Order.findOne().sort({ createdAt: -1 }).lean();
  if (!mostRecentOrder) {
    console.error('❌ No orders in DB — cannot test. Place an order in the UI first.');
    await mongoose.disconnect();
    return;
  }

  console.log('📦 Using order:', mostRecentOrder._id.toString());
  console.log('   user ref:', mostRecentOrder.user?.toString() || '(no user)');
  console.log('   totalPrice:', mostRecentOrder.totalPrice);
  console.log('   subOrders count:', mostRecentOrder.subOrders?.length || 0);
  console.log('   paymentMethod:', mostRecentOrder.paymentInfo?.method || mostRecentOrder.paymentMethod || 'unknown');
  console.log('');

  // Verify user is findable  
  const User = require('../models/userModel');
  const buyer = await User.findById(mostRecentOrder.user).select('name email').lean();
  console.log('👤 Buyer found:', !!buyer, '| email:', buyer?.email || '(none)');
  console.log('');

  // Now invoke the actual helper — same call path as createOrder
  console.log('📧 Calling sendOrderConfirmationEmails...\n---');
  const { sendOrderConfirmationEmails } = require('../utils/orderEmailHelper');
  await sendOrderConfirmationEmails(mostRecentOrder._id);
  console.log('---\n✅ sendOrderConfirmationEmails returned (check logs above for success/failure)');

  await mongoose.disconnect();
  console.log('\n=== TEST COMPLETE ===\n');
}

main().catch(err => {
  console.error('❌ Test script fatal error:', err);
  mongoose.disconnect();
  process.exit(1);
});
