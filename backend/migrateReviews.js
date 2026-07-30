const mongoose = require('mongoose');
require('dotenv').config();

const reviewSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
  name: { type: String },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, default: "" },
  title: { type: String },
  images: [
    {
      url: { type: String, required: true },
      public_id: { type: String },
    },
  ],
  videos: [{ url: String }],
  isVerifiedPurchase: { type: Boolean, default: false },
  isFeatured: { type: Boolean, default: false },
  helpfulCount: { type: Number, default: 0 },
  helpfulUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  status: { type: String, enum: ["pending", "approved", "rejected", "flagged"], default: "pending" },
  moderationNote: String,
  createdAt: { type: Date, default: Date.now },
});
reviewSchema.index({ user: 1, product: 1 }, { unique: true });
const Review = mongoose.model('Review', reviewSchema, 'reviews');

const productSchema = new mongoose.Schema({}, { strict: false });
const Product = mongoose.model('Product', productSchema, 'products');
const dns = require('node:dns');

if (process.platform === 'win32' && process.env.NODE_ENV !== 'production') {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
}

async function migrateReviews() {
  try {
    await mongoose.connect(process.env.MONGO_URI, { family: 4 });
    console.log("Connected to MongoDB.");

    const products = await Product.find({ 'reviews.0': { $exists: true } });
    console.log(`Found ${products.length} products with reviews.`);

    let migratedCount = 0;
    let duplicateSkips = 0;

    for (const product of products) {
      const reviews = product.get('reviews');
      if (!reviews || !Array.isArray(reviews)) continue;

      // Keep track of users who already reviewed this product to handle existing duplicates
      const seenUsers = new Set();
      
      // Sort reviews descending by createdAt to keep the most recent review in case of duplicates
      const sortedReviews = [...reviews].sort((a, b) => {
        const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return dateB - dateA; 
      });

      for (const review of sortedReviews) {
        const userId = review.user?.toString() || review.userId?.toString();
        if (!userId) {
            console.log(`Skipping review on product ${product._id} because it lacks a user ID`);
            continue;
        }

        if (seenUsers.has(userId)) {
          duplicateSkips++;
          continue;
        }
        seenUsers.add(userId);

        const newReview = new Review({
          user: userId,
          product: product._id,
          name: review.name,
          rating: review.rating,
          comment: review.comment,
          title: review.title,
          images: review.images,
          videos: review.videos,
          isVerifiedPurchase: review.isVerifiedPurchase,
          isFeatured: review.isFeatured,
          helpfulCount: review.helpfulCount,
          helpfulUsers: review.helpfulUsers,
          status: review.status || "approved", // Migrated reviews assume approved if missing
          moderationNote: review.moderationNote,
          createdAt: review.createdAt || Date.now()
        });

        await newReview.save();
        migratedCount++;
      }
    }

    console.log(`Migration completed successfully.`);
    console.log(`Total Reviews Migrated: ${migratedCount}`);
    console.log(`Duplicate Reviews Skipped: ${duplicateSkips}`);
    
    // Note: This script intentionally DOES NOT delete the reviews array from the products.
    // Run this, verify the 'reviews' collection looks correct in the DB, 
    // and then the reviews array can be dropped from the Product schema/DB in a later cleanup.
    
    process.exit(0);
  } catch (error) {
    console.error("Migration failed:", error);
    process.exit(1);
  }
}

migrateReviews();
