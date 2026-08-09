require("dotenv").config({ path: "../.env" });
const mongoose = require("mongoose");
const Sale = require("../models/saleModel");

async function cleanupSales() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("Connected to MongoDB.");

    const sales = await Sale.find().lean();
    console.log(`Found ${sales.length} sales.`);

    let deletedCount = 0;
    for (const sale of sales) {
      let invalid = false;
      
      // Check if mainCategory is a valid ObjectId
      if (sale.mainCategory) {
        if (!mongoose.Types.ObjectId.isValid(sale.mainCategory.toString())) {
          invalid = true;
        }
      }
      
      // Check vendorId
      if (sale.vendorId) {
         if (!mongoose.Types.ObjectId.isValid(sale.vendorId.toString())) {
           invalid = true;
         }
      }

      if (invalid) {
        await Sale.findByIdAndDelete(sale._id);
        deletedCount++;
        console.log(`Deleted invalid sale: ${sale._id} (name: ${sale.name})`);
      }
    }

    console.log(`Cleanup complete. Deleted ${deletedCount} invalid sales.`);
    process.exit(0);
  } catch (error) {
    console.error("Error cleaning up sales:", error);
    process.exit(1);
  }
}

cleanupSales();
