/**
 * wipe_data.js
 * ─────────────────────────────────────────────────────────────────
 * Permanently deletes all Vendors, Products, Sales, Services, Orders,
 * and regular Users from the database.
 *
 * SAFE: Admins, Categories (main/sub/subsub), Brands, Site Settings,
 * and Subscription Plans are intentionally preserved.
 *
 * Uses the project's config/db.js to ensure DNS resolution on Windows works.
 *
 * Run with:  node scripts/wipe_data.js
 */

const path = require("path");
require("colors");
require("dotenv").config({ path: path.join(__dirname, "../.env") });
if (!process.env.MONGO_URI) {
  require("dotenv").config({ path: path.join(process.cwd(), ".env") });
}

const mongoose = require("mongoose");
const connectDB = require("../config/db");

// ── Models to wipe ──────────────────────────────────────────────────────────
const Order                 = require("../models/orderModel");
const Dispute               = require("../models/disputeModel");
const Coupon                = require("../models/couponCodeModel");
const ProductBoost          = require("../models/productBoostModel");
const Wallet                = require("../models/walletModel");
const WalletTransaction     = require("../models/walletTransactionModel");
const WithdrawalRequest     = require("../models/withdrawalRequestModel");
const VendorSubscription    = require("../models/vendorSubscriptionModel");
const SubscriptionPayment   = require("../models/subscriptionPaymentModel");
const SubscriptionHistory   = require("../models/subscriptionHistoryModel");
const VendorApplication     = require("../models/vendorApplicationModel");
const VendorNotification    = require("../models/vendorNotificationModel");
const VendorPayment         = require("../models/vendorPaymentModel");
const Review                = require("../models/reviewModel");
const Sale                  = require("../models/saleModel");
const Product               = require("../models/productModel");
const ProductVariant        = require("../models/productVariantModel");
const { Inventory, InventoryMovement } = require("../models/inventoryModel");
const Service               = require("../models/serviceModel");
const Vendor                = require("../models/vendorModel");
const Notification          = require("../models/notificationModel");
const Wishlist              = require("../models/wishlistModel");
const Referral              = require("../models/referralModel");
const Loyalty               = require("../models/loyaltyModel");
const CustomerWallet        = require("../models/customerWalletModel");
const Conversation          = require("../models/conversationModel");
const Message               = require("../models/messageModel");
const Report                = require("../models/reportModel");
const DeliveryPerson        = require("../models/deliveryPersonModel");
const JobApplication       = require("../models/jobApplicationModel");
const User                  = require("../models/userModel");

// ── Main ────────────────────────────────────────────────────────────────────

async function wipe() {
  console.log("🔌  Connecting to MongoDB via project config/db.js…".yellow);
  await connectDB();
  console.log("✅  Connected successfully.\n".green);

  const collections = [
    // 1. Transactions and orders
    { model: Order,                 name: "Orders" },
    { model: Dispute,               name: "Disputes" },
    { model: Coupon,                name: "Coupons" },
    { model: ProductBoost,          name: "ProductBoosts" },
    { model: WalletTransaction,     name: "WalletTransactions" },
    { model: WithdrawalRequest,     name: "WithdrawalRequests" },
    { model: Wallet,                name: "VendorWallets" },
    { model: VendorSubscription,    name: "VendorSubscriptions" },
    { model: SubscriptionPayment,   name: "SubscriptionPayments" },
    { model: SubscriptionHistory,   name: "SubscriptionHistory" },
    { model: VendorPayment,         name: "VendorPayments" },
    { model: VendorApplication,     name: "VendorApplications" },
    { model: VendorNotification,    name: "VendorNotifications" },

    // 2. Products, Sales, Variants, Services
    { model: Review,                name: "Reviews" },
    { model: Inventory,             name: "Inventory" },
    { model: ProductVariant,        name: "ProductVariants" },
    { model: Sale,                  name: "Sales" },
    { model: Product,               name: "Products" },
    { model: Service,               name: "Services" },

    // 3. Vendors
    { model: Vendor,                name: "Vendors" },

    // 4. User activity & records
    { model: Notification,          name: "UserNotifications" },
    { model: Wishlist,              name: "Wishlists" },
    { model: Referral,              name: "Referrals" },
    { model: Loyalty,               name: "LoyaltyRecords" },
    { model: CustomerWallet,        name: "CustomerWallets" },
    { model: Conversation,          name: "Conversations" },
    { model: Message,               name: "Messages" },
    { model: Report,                name: "Reports" },
    { model: DeliveryPerson,        name: "DeliveryPersons" },
    { model: JobApplication,         name: "JobApplications" },

    // 5. Users (Admins are stored separately in Admin model and are NOT touched)
    { model: User,                  name: "Users (Regular)" },
  ];

  console.log("🗑️   Starting wipe of requested data…\n".magenta.bold);

  let totalDeleted = 0;
  for (const { model, name } of collections) {
    try {
      const result = await model.deleteMany({});
      console.log(`  ✓  ${name.padEnd(24)}: deleted ${result.deletedCount} documents`.green);
      totalDeleted += result.deletedCount;
    } catch (err) {
      console.error(`  ✗  ${name.padEnd(24)}: ERROR — ${err.message}`.red);
    }
  }

  console.log(`\n🎉 Total documents deleted: ${totalDeleted}`.cyan.bold);
  console.log("🔒 Preserved: Admins, Categories (Main, Sub, SubSub), Brands, Site Settings, Plans.\n".blue.bold);

  await mongoose.disconnect();
  console.log("🔌  Disconnected from MongoDB.".gray);
  process.exit(0);
}

wipe().catch((err) => {
  console.error("❌  Fatal error:", err);
  process.exit(1);
});
