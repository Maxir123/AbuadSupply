const mongoose = require('mongoose');
require('dotenv').config();

const productSchema = new mongoose.Schema({}, { strict: false });
const Product = mongoose.model('Product', productSchema, 'products');

async function run() {
  await mongoose.connect(process.env.MONGO_URI);
  const products = await Product.find({ 'reviews.0': { $exists: true } });
  let totalReviews = 0;
  let duplicates = 0;
  let duplicateDetails = [];

  for (const product of products) {
    if (product.get('reviews') && Array.isArray(product.get('reviews'))) {
      const userReviewMap = {};
      for (const review of product.get('reviews')) {
        totalReviews++;
        const userId = review.user?.toString() || review.userId?.toString();
        if (!userId) continue;
        
        if (userReviewMap[userId]) {
          duplicates++;
          duplicateDetails.push({ productId: product._id, userId });
        } else {
          userReviewMap[userId] = true;
        }
      }
    }
  }

  console.log(`Total Reviews: ${totalReviews}`);
  console.log(`Total Duplicates: ${duplicates}`);
  console.log('Duplicate Details:', duplicateDetails);
  process.exit(0);
}

run();
