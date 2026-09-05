require('dotenv').config({ path: './backend/.env' });
const mongoose = require('mongoose');
const Product = require('./backend/models/productModel');
const Vendor = require('./backend/models/vendorModel');

async function fixCampusAvailability() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    const products = await Product.find({ 
      $or: [
        { campusAvailability: { $exists: false } },
        { campusAvailability: null },
        { campusAvailability: "" }
      ]
    }).populate('vendorId', 'vendorType');
    
    console.log(`Found ${products.length} products missing campusAvailability`);

    let fixedCount = 0;
    for (const product of products) {
      const vendorType = product.vendorId?.vendorType || 'student';
      // Derived from productModel logic: student/faculty → on_campus, else → off_campus
      const availability = ['student', 'faculty'].includes(vendorType) ? 'on_campus' : 'off_campus';
      
      await Product.updateOne(
        { _id: product._id },
        { $set: { campusAvailability: availability } }
      );
      fixedCount++;
    }

    console.log(`Successfully fixed ${fixedCount} products.`);
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

fixCampusAvailability();
