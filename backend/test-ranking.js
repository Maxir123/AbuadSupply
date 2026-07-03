require('dotenv').config();
require('colors');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const RankingEngine = require('./services/rankingEngine');

async function runTests() {
  await connectDB();
  
  console.log("Running ranking tests...");

  // Mock product
  const mockProduct = {
    isOfficialProduct: false,
    isAdminProduct: false,
    isSponsored: true,
    sponsorshipPackage: 'platinum',
    badges: ['best_seller', 'trending'],
    totalSales: 10,
    conversionRate: 0.05,
    rating: 4.5,
    numReviews: 20,
    viewCount: 100,
    wishlistCount: 5,
    engagementScore: 10,
    createdAt: new Date(),
  };

  const scoreFree = RankingEngine.computeScore(mockProduct, false, 'free');
  const scorePremium = RankingEngine.computeScore(mockProduct, false, 'premium');

  console.log("Score for FREE vendor:", scoreFree);
  console.log("Score for PREMIUM vendor:", scorePremium);

  if (scorePremium > scoreFree) {
    console.log("✅ SUCCESS: Premium vendor scored higher than Free vendor.");
  } else {
    console.log("❌ FAILED: Premium vendor did not score higher.");
  }

  process.exit();
}

runTests();
