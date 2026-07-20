const mongoose = require('mongoose');
const ProductBoost = require('./models/productBoostModel');
const Sale = require('./models/saleModel');
require('dotenv').config({ path: './.env' });

async function check() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    
    // Find all boosts
    const boosts = await ProductBoost.find({ status: 'active' }).sort({ createdAt: -1 });
    console.log(`Found ${boosts.length} active boosts.`);
    
    // Check if any belong to a Sale but the Sale isn't updated
    for (let b of boosts) {
      const sale = await Sale.findById(b.productId);
      if (sale) {
        console.log(`Sale ${sale.name} has a boost log. ActiveBoost status in Sale: ${sale.activeBoost?.status}`);
        if (sale.activeBoost?.status !== 'active') {
          console.log(`Fixing Sale ${sale.name}...`);
          sale.activeBoost = {
            tier: b.tier,
            label: b.label || (b.tier === 'basic' ? 'Boosted' : 'Featured'),
            rankingBonus: b.rankingBonus,
            expiresAt: b.expiresAt,
            status: 'active'
          };
          await sale.save();
        }
      }
    }

    mongoose.disconnect();
  } catch(e) {
    console.error(e);
  }
}

check();
