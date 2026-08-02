/**
 * AbuadSupply Database Cleanup Script
 * =====================================
 * Run this ONCE before going live to remove all test/dummy data.
 *
 * HOW TO RUN:
 *   1. cd backend
 *   2. node scripts/cleanup.js
 *
 * This script is SAFE – it will show you a summary BEFORE deleting anything
 * and ask for confirmation. Type "yes" to proceed or anything else to abort.
 *
 * WHAT IT DOES:
 *   - Keeps your superadmin account (abuadsupply@gmail.com) and any real users
 *   - Deletes test users whose emails contain 'test', 'demo', 'example', or 'fake'
 *   - Deletes all products, orders, vendors, reviews, conversations, notifications,
 *     audit logs, failed webhooks, and disputes that belong to test accounts
 *   - Clears one-time transient data: audit logs, notifications, failed webhooks
 *
 * WHAT IT KEEPS:
 *   - The superadmin (abuadsupply@gmail.com)
 *   - Real newsletter subscribers
 *   - Site settings / subscription plans / categories
 *   - Real admin accounts
 */

require('dotenv').config();
const mongoose = require('mongoose');
const readline = require('readline');
const dns = require('node:dns');

// Fix Windows DNS issue in local dev
if (process.platform === 'win32') {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
}

// ── Models ──────────────────────────────────────────────────────────────────
const User            = require('../models/userModel');
const Vendor          = require('../models/vendorModel');
const Product         = require('../models/productModel');
const Order           = require('../models/orderModel');
const Sale            = require('../models/saleModel');
const Review          = require('../models/reviewModel');
const Conversation    = require('../models/conversationModel');
const Message         = require('../models/messageModel');
const Notification    = require('../models/notificationModel');
const AuditLog        = require('../models/auditLogModel');
const FailedWebhook   = require('../models/failedWebhookModel');
const Dispute         = require('../models/disputeModel');
const VendorApplication = require('../models/vendorApplicationModel');
const VendorPayment   = require('../models/vendorPaymentModel');
const Report          = require('../models/reportModel');
const CustomerWallet  = require('../models/customerWalletModel');
const Wallet          = require('../models/walletModel');
const WalletTransaction = require('../models/walletTransactionModel');
const LoyaltyProgram  = require('../models/loyaltyModel');

// ── Config ───────────────────────────────────────────────────────────────────
const SUPERADMIN_EMAIL = 'abuadsupply@gmail.com';

// Test email patterns – any user matching these will be marked for deletion
const TEST_EMAIL_PATTERNS = [/test/i, /demo/i, /example/i, /fake/i, /sample/i, /dummy/i];

function isTestEmail(email = '') {
  return TEST_EMAIL_PATTERNS.some(p => p.test(email));
}

async function confirm(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise(resolve => {
    rl.question(question, answer => {
      rl.close();
      resolve(answer.trim().toLowerCase());
    });
  });
}

async function run() {
  // ── Connect ──────────────────────────────────────────────────────────────
  await mongoose.connect(process.env.MONGO_URI);
  console.log('\n✅  Connected to MongoDB Atlas\n');

  // ── 1. Identify test users ───────────────────────────────────────────────
  const allUsers = await User.find({}, '_id email name');
  const testUsers = allUsers.filter(u => isTestEmail(u.email));
  const testUserIds = testUsers.map(u => u._id);

  // ── 2. Identify test vendors (vendors whose owner is a test user) ─────────
  const testVendors = await Vendor.find({ user: { $in: testUserIds } }, '_id businessName');
  const testVendorIds = testVendors.map(v => v._id);

  // ── 3. Count affected documents ──────────────────────────────────────────
  const [
    productCount,
    orderCount,
    saleCount,
    reviewCount,
    conversationCount,
    notifCount,
    auditCount,
    failedWebhookCount,
    disputeCount,
    vendorAppCount,
    vendorPaymentCount,
    reportCount,
    walletCount,
    loyaltyCount,
  ] = await Promise.all([
    Product.countDocuments({ vendorId: { $in: testVendorIds } }),
    Order.countDocuments({ user: { $in: testUserIds } }),
    Sale.countDocuments({ vendorId: { $in: testVendorIds } }),
    Review.countDocuments({ user: { $in: testUserIds } }),
    Conversation.countDocuments({ members: { $in: testUserIds } }),
    Notification.countDocuments(),
    AuditLog.countDocuments(),
    FailedWebhook.countDocuments(),
    Dispute.countDocuments({ customerId: { $in: testUserIds } }),
    VendorApplication.countDocuments({ user: { $in: testUserIds } }),
    VendorPayment.countDocuments({ vendor: { $in: testVendorIds } }),
    Report.countDocuments({ reportedBy: { $in: testUserIds } }),
    CustomerWallet.countDocuments({ user: { $in: testUserIds } }),
    LoyaltyProgram.countDocuments({ userId: { $in: testUserIds } }),
  ]);

  // ── 4. Summary report ────────────────────────────────────────────────────
  console.log('═══════════════════════════════════════════════════════════');
  console.log('  DATABASE CLEANUP SUMMARY');
  console.log('═══════════════════════════════════════════════════════════');
  console.log(`  Total users in DB:         ${allUsers.length}`);
  console.log(`  Test users to DELETE:      ${testUsers.length}`);
  if (testUsers.length > 0) {
    testUsers.forEach(u => console.log(`    - ${u.email} (${u.name || 'no name'})`));
  }
  console.log();
  console.log(`  Test vendors to DELETE:    ${testVendors.length}`);
  if (testVendors.length > 0) {
    testVendors.forEach(v => console.log(`    - ${v.businessName}`));
  }
  console.log();
  console.log(`  Products (test vendor):    ${productCount}`);
  console.log(`  Orders (test users):       ${orderCount}`);
  console.log(`  Flash Deals (test vendor): ${saleCount}`);
  console.log(`  Reviews (test users):      ${reviewCount}`);
  console.log(`  Conversations:             ${conversationCount}`);
  console.log(`  Disputes (test users):     ${disputeCount}`);
  console.log(`  Vendor Applications:       ${vendorAppCount}`);
  console.log(`  Vendor Payments:           ${vendorPaymentCount}`);
  console.log(`  Reports:                   ${reportCount}`);
  console.log(`  Customer Wallets:          ${walletCount}`);
  console.log(`  Loyalty Records:           ${loyaltyCount}`);
  console.log();
  console.log(`  Notifications (ALL):       ${notifCount}`);
  console.log(`  Audit Logs (ALL):          ${auditCount}`);
  console.log(`  Failed Webhooks (ALL):     ${failedWebhookCount}`);
  console.log('═══════════════════════════════════════════════════════════');
  console.log(`  ⚠️  SUPERADMIN KEPT:       ${SUPERADMIN_EMAIL}`);
  console.log('═══════════════════════════════════════════════════════════\n');

  if (testUsers.length === 0 && notifCount === 0 && auditCount === 0 && failedWebhookCount === 0) {
    console.log('✅  Nothing to clean up! Database looks clean.\n');
    await mongoose.disconnect();
    return;
  }

  const answer = await confirm('  ⚡ Type "yes" to DELETE the above data, or anything else to abort: ');

  if (answer !== 'yes') {
    console.log('\n❌  Aborted. No data was deleted.\n');
    await mongoose.disconnect();
    return;
  }

  // ── 5. Delete ─────────────────────────────────────────────────────────────
  console.log('\n🗑️  Deleting...\n');

  // Remove all test-vendor products
  if (productCount > 0) {
    await Product.deleteMany({ vendorId: { $in: testVendorIds } });
    console.log(`  ✅ Deleted ${productCount} products`);
  }

  // Remove test orders
  if (orderCount > 0) {
    await Order.deleteMany({ user: { $in: testUserIds } });
    console.log(`  ✅ Deleted ${orderCount} orders`);
  }

  // Remove test flash deals
  if (saleCount > 0) {
    await Sale.deleteMany({ vendorId: { $in: testVendorIds } });
    console.log(`  ✅ Deleted ${saleCount} flash deals`);
  }

  // Remove test reviews
  if (reviewCount > 0) {
    await Review.deleteMany({ user: { $in: testUserIds } });
    console.log(`  ✅ Deleted ${reviewCount} reviews`);
  }

  // Remove conversations involving test users
  if (conversationCount > 0) {
    const testConvIds = (await Conversation.find({ members: { $in: testUserIds } }, '_id')).map(c => c._id);
    await Message.deleteMany({ conversation: { $in: testConvIds } });
    await Conversation.deleteMany({ _id: { $in: testConvIds } });
    console.log(`  ✅ Deleted ${conversationCount} conversations & messages`);
  }

  // Remove disputes
  if (disputeCount > 0) {
    await Dispute.deleteMany({ customerId: { $in: testUserIds } });
    console.log(`  ✅ Deleted ${disputeCount} disputes`);
  }

  // Remove vendor applications
  if (vendorAppCount > 0) {
    await VendorApplication.deleteMany({ user: { $in: testUserIds } });
    console.log(`  ✅ Deleted ${vendorAppCount} vendor applications`);
  }

  // Remove vendor payments
  if (vendorPaymentCount > 0) {
    await VendorPayment.deleteMany({ vendor: { $in: testVendorIds } });
    console.log(`  ✅ Deleted ${vendorPaymentCount} vendor payments`);
  }

  // Remove reports
  if (reportCount > 0) {
    await Report.deleteMany({ reportedBy: { $in: testUserIds } });
    console.log(`  ✅ Deleted ${reportCount} reports`);
  }

  // Remove customer wallets & loyalty
  if (walletCount > 0) {
    await CustomerWallet.deleteMany({ user: { $in: testUserIds } });
    await WalletTransaction.deleteMany({ user: { $in: testUserIds } });
    await Wallet.deleteMany({ vendor: { $in: testVendorIds } }); // vendor wallets
    console.log(`  ✅ Deleted wallets and wallet transactions`);
  }

  if (loyaltyCount > 0) {
    await LoyaltyProgram.deleteMany({ userId: { $in: testUserIds } });
    console.log(`  ✅ Deleted ${loyaltyCount} loyalty records`);
  }

  // Remove test vendors
  if (testVendors.length > 0) {
    await Vendor.deleteMany({ _id: { $in: testVendorIds } });
    console.log(`  ✅ Deleted ${testVendors.length} vendors`);
  }

  // Remove test users
  if (testUsers.length > 0) {
    await User.deleteMany({ _id: { $in: testUserIds } });
    console.log(`  ✅ Deleted ${testUsers.length} users`);
  }

  // Clear transient collections (ALL records)
  if (notifCount > 0) {
    await Notification.deleteMany({});
    console.log(`  ✅ Cleared ${notifCount} notifications`);
  }

  if (auditCount > 0) {
    await AuditLog.deleteMany({});
    console.log(`  ✅ Cleared ${auditCount} audit logs`);
  }

  if (failedWebhookCount > 0) {
    await FailedWebhook.deleteMany({});
    console.log(`  ✅ Cleared ${failedWebhookCount} failed webhooks`);
  }

  console.log('\n🎉  Database cleanup complete! Ready for launch.\n');
  await mongoose.disconnect();
}

run().catch(err => {
  console.error('❌  Cleanup script failed:', err);
  mongoose.disconnect();
  process.exit(1);
});
