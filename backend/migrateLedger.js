require('dotenv').config();
const mongoose = require('mongoose');

// Connect to MongoDB
mongoose.connect('mongodb://127.0.0.1:27017/abuadsupply', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('DB connected for migration'))
.catch((err) => {
  console.error('DB connection error:', err);
  process.exit(1);
});

// Minimal Schema definitions just for the migration
const pointsLedgerSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, required: true },
  referredUserId: { type: mongoose.Schema.Types.ObjectId, default: null },
  pointsEarned: { type: Number, required: true },
  reason: { type: String, required: true },
  source: { type: String, default: 'vendor_referral' },
  createdAt: { type: Date },
});
const PointsLedger = mongoose.model('PointsLedger', pointsLedgerSchema);

const loyaltyTransactionSchema = new mongoose.Schema({
  type: { type: String },
  points: { type: Number },
  reason: { type: String },
  source: { type: String },
  referredUserId: { type: mongoose.Schema.Types.ObjectId },
  balance: { type: Number },
  createdAt: { type: Date },
});

const loyaltySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, required: true },
  totalPoints: { type: Number, default: 0 },
  availablePoints: { type: Number, default: 0 },
  vipLevel: { type: String, default: 'standard' },
  vipThresholds: {
    silver: { type: Number, default: 500 },
    gold: { type: Number, default: 2000 },
    diamond: { type: Number, default: 5000 },
  },
  transactions: [loyaltyTransactionSchema],
});

loyaltySchema.methods.recalculateVip = function () {
  const p = this.totalPoints;
  if (p >= this.vipThresholds.diamond) this.vipLevel = 'diamond';
  else if (p >= this.vipThresholds.gold) this.vipLevel = 'gold';
  else if (p >= this.vipThresholds.silver) this.vipLevel = 'silver';
  else this.vipLevel = 'standard';
};

const Loyalty = mongoose.model('Loyalty', loyaltySchema);

async function migrate() {
  try {
    console.log('Starting migration of PointsLedger to Loyalty...');
    
    // Fetch all old ledger entries
    const entries = await PointsLedger.find().sort({ createdAt: 1 });
    console.log(`Found ${entries.length} PointsLedger entries.`);

    let migratedCount = 0;

    for (const entry of entries) {
      let loyalty = await Loyalty.findOne({ userId: entry.userId });
      if (!loyalty) {
        loyalty = await Loyalty.create({ userId: entry.userId });
      }

      // Check if this transaction was already migrated (to avoid double execution)
      const alreadyMigrated = loyalty.transactions.find(t => 
        t.points === entry.pointsEarned &&
        t.reason === entry.reason &&
        new Date(t.createdAt).getTime() === new Date(entry.createdAt).getTime()
      );

      if (!alreadyMigrated) {
        loyalty.totalPoints += entry.pointsEarned;
        loyalty.availablePoints += entry.pointsEarned;
        
        loyalty.transactions.push({
          type: 'earn',
          points: entry.pointsEarned,
          reason: entry.reason,
          source: entry.source,
          referredUserId: entry.referredUserId,
          balance: loyalty.availablePoints,
          createdAt: entry.createdAt, // Preserve original timestamp
        });

        loyalty.recalculateVip();
        await loyalty.save();
        migratedCount++;
      }
    }

    console.log(`Migration complete. Successfully migrated ${migratedCount} new entries.`);
    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

migrate();
