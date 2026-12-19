/**
 * Idempotent DB migration: converts existing legacy Naira floats/integers to integer kobo.
 *
 * SAFETY GUARDRAILS:
 *  - Runs in --dry-run mode by default (makes zero DB writes).
 *  - Requires BOTH `--confirm` CLI flag AND `SEED_CONFIRM=yes` env var to execute writes.
 *  - Locked by SchemaMigration key `v1_naira_to_kobo` so it CANNOT run twice against live data.
 */
require('dotenv').config();
const mongoose = require('mongoose');
const SchemaMigration = require('../models/schemaMigrationModel');

const MIGRATION_KEY = 'v1_naira_to_kobo';

function toKobo(val) {
  if (val === null || val === undefined || typeof val !== 'number' || !Number.isFinite(val)) return val;
  return Math.round(val * 100);
}

async function migrateNairaToKobo({ dryRun = true } = {}) {
  const alreadyApplied = await SchemaMigration.findOne({ key: MIGRATION_KEY }).lean();
  if (alreadyApplied) {
    return {
      status: 'skipped_already_applied',
      appliedAt: alreadyApplied.appliedAt,
      stats: alreadyApplied.stats,
    };
  }

  const db = mongoose.connection.db;
  const stats = {};

  const collections = {
    products: ['price', 'compareAtPrice', 'costPrice', 'totalRevenue', 'flatShippingRate'],
    sales: ['originalPrice', 'discountPrice'],
    wallets: ['totalRevenue', 'pendingBalance', 'availableBalance', 'totalWithdrawn', 'refundClawbacks', 'totalCommissionDeducted'],
    wallettransactions: ['amount', 'fee', 'netAmount', 'balanceAfter'],
    withdrawalrequests: ['amount', 'fee', 'netAmount'],
    customerwallets: ['balance', 'pendingBalance', 'totalCredited', 'totalDebited'],
    disputes: ['claimAmount'],
    productboosts: ['pricePaid'],
    subscriptionplans: ['monthlyPrice', 'yearlyPrice'],
    subscriptionpayments: ['amount'],
    vendorpayments: ['amount'],
  };

  for (const [colName, fields] of Object.entries(collections)) {
    const col = db.collection(colName);
    const docs = await col.find({}).toArray();
    let updated = 0;

    for (const doc of docs) {
      const $set = {};
      for (const f of fields) {
        if (typeof doc[f] === 'number') {
          $set[f] = toKobo(doc[f]);
        }
      }

      if (colName === 'products' && Array.isArray(doc.variants)) {
        $set.variants = doc.variants.map((v) =>
          typeof v.amount === 'number' ? { ...v, amount: toKobo(v.amount) } : v
        );
      }
      if (colName === 'sales' && Array.isArray(doc.variants)) {
        $set.variants = doc.variants.map((v) =>
          typeof v.amount === 'number' ? { ...v, amount: toKobo(v.amount) } : v
        );
      }
      if (colName === 'disputes' && doc.adminDecision && typeof doc.adminDecision.refundAmount === 'number') {
        $set['adminDecision.refundAmount'] = toKobo(doc.adminDecision.refundAmount);
      }
      if (colName === 'customerwallets' && Array.isArray(doc.transactions)) {
        $set.transactions = doc.transactions.map((tx) => ({
          ...tx,
          ...(typeof tx.amount === 'number' ? { amount: toKobo(tx.amount) } : {}),
          ...(typeof tx.balance === 'number' ? { balance: toKobo(tx.balance) } : {}),
        }));
      }

      if (Object.keys($set).length > 0) {
        updated++;
        if (!dryRun) {
          await col.updateOne({ _id: doc._id }, { $set });
        }
      }
    }
    stats[colName] = { scanned: docs.length, updated };
  }

  // Orders: nested items, subOrders, paymentInfo, commission
  const ordersCol = db.collection('orders');
  const orderDocs = await ordersCol.find({}).toArray();
  let ordersUpdated = 0;
  for (const ord of orderDocs) {
    const $set = {};
    for (const f of ['shippingCost', 'handlingFee', 'subtotal', 'taxAmount', 'discountAmount', 'couponDiscount', 'totalPrice', 'refundAmount']) {
      if (typeof ord[f] === 'number') $set[f] = toKobo(ord[f]);
    }
    if (Array.isArray(ord.items)) {
      $set.items = ord.items.map((it) => ({
        ...it,
        ...(typeof it.price === 'number' ? { price: toKobo(it.price) } : {}),
        ...(typeof it.total === 'number' ? { total: toKobo(it.total) } : {}),
      }));
    }
    if (Array.isArray(ord.subOrders)) {
      $set.subOrders = ord.subOrders.map((sub) => ({
        ...sub,
        ...(typeof sub.subtotal === 'number' ? { subtotal: toKobo(sub.subtotal) } : {}),
        ...(typeof sub.commissionAmount === 'number' ? { commissionAmount: toKobo(sub.commissionAmount) } : {}),
        ...(typeof sub.vendorEarnedAmount === 'number' ? { vendorEarnedAmount: toKobo(sub.vendorEarnedAmount) } : {}),
        ...(Array.isArray(sub.items)
          ? {
              items: sub.items.map((it) => ({
                ...it,
                ...(typeof it.price === 'number' ? { price: toKobo(it.price) } : {}),
                ...(typeof it.total === 'number' ? { total: toKobo(it.total) } : {}),
              })),
            }
          : {}),
      }));
    }
    if (ord.paymentInfo && typeof ord.paymentInfo.paidAmount === 'number') {
      $set['paymentInfo.paidAmount'] = toKobo(ord.paymentInfo.paidAmount);
    }
    if (ord.commission) {
      for (const cf of ['marketplaceFee', 'commissionAmount', 'vendorEarnedAmount', 'vendorPayout']) {
        if (typeof ord.commission[cf] === 'number') {
          $set[`commission.${cf}`] = toKobo(ord.commission[cf]);
        }
      }
    }
    if (Object.keys($set).length > 0) {
      ordersUpdated++;
      if (!dryRun) {
        await ordersCol.updateOne({ _id: ord._id }, { $set });
      }
    }
  }
  stats.orders = { scanned: orderDocs.length, updated: ordersUpdated };

  // SiteSettings & VendorApplications
  const settingsCol = db.collection('sitesettings');
  const settingsDocs = await settingsCol.find({}).toArray();
  let settingsUpdated = 0;
  for (const s of settingsDocs) {
    const $set = {};
    if (s.deliveryFees) {
      for (const f of ['campusDeliveryFee', 'externalDeliveryFee', 'freeShippingThreshold', 'pickupDiscount']) {
        if (typeof s.deliveryFees[f] === 'number') $set[`deliveryFees.${f}`] = toKobo(s.deliveryFees[f]);
      }
    }
    if (s.boostTiers) {
      for (const tier of ['basic', 'standard', 'premium']) {
        if (typeof s.boostTiers[tier]?.price === 'number') {
          $set[`boostTiers.${tier}.price`] = toKobo(s.boostTiers[tier].price);
        }
      }
    }
    if (s.walletSettings) {
      for (const f of ['minWithdrawalAmount', 'maxWithdrawalAmount']) {
        if (typeof s.walletSettings[f] === 'number') $set[`walletSettings.${f}`] = toKobo(s.walletSettings[f]);
      }
    }
    if (s.vendorRegistration) {
      for (const f of ['studentFee', 'externalFee']) {
        if (typeof s.vendorRegistration[f] === 'number') $set[`vendorRegistration.${f}`] = toKobo(s.vendorRegistration[f]);
      }
    }
    if (Object.keys($set).length > 0) {
      settingsUpdated++;
      if (!dryRun) await settingsCol.updateOne({ _id: s._id }, { $set });
    }
  }
  stats.sitesettings = { scanned: settingsDocs.length, updated: settingsUpdated };

  const appsCol = db.collection('vendorapplications');
  const appDocs = await appsCol.find({}).toArray();
  let appsUpdated = 0;
  for (const a of appDocs) {
    if (a.registrationFee && typeof a.registrationFee.amount === 'number' && a.registrationFee.amount > 0) {
      appsUpdated++;
      if (!dryRun) {
        await appsCol.updateOne(
          { _id: a._id },
          { $set: { 'registrationFee.amount': toKobo(a.registrationFee.amount) } }
        );
      }
    }
  }
  stats.vendorapplications = { scanned: appDocs.length, updated: appsUpdated };

  if (!dryRun) {
    await SchemaMigration.create({
      key: MIGRATION_KEY,
      description: 'Converted legacy Naira fields across Marketplace, Wallet, Boost, Subscription, Dispute, and Settings models to integer kobo (1 NGN = 100 kobo).',
      stats,
    });
  }

  return {
    status: dryRun ? 'dry_run_complete' : 'applied',
    stats,
  };
}

if (require.main === module) {
  (async () => {
    const hasConfirmFlag = process.argv.includes('--confirm');
    const hasEnvConfirm = process.env.SEED_CONFIRM === 'yes';
    const dryRun = !(hasConfirmFlag && hasEnvConfirm);

    if (!process.env.MONGO_URI && !process.env.MONGODB_URI) {
      console.error('MONGO_URI / MONGODB_URI missing');
      process.exit(1);
    }

    await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
    const result = await migrateNairaToKobo({ dryRun });
    console.log(JSON.stringify(result, null, 2));
    if (dryRun) {
      console.log('\n[DRY RUN] No changes written. Re-run with `--confirm` and `SEED_CONFIRM=yes` to apply.');
    }
    await mongoose.disconnect();
    process.exit(0);
  })().catch((err) => {
    console.error('Migration failed:', err);
    process.exit(1);
  });
}

module.exports = { migrateNairaToKobo, MIGRATION_KEY };
