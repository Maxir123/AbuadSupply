require("dotenv").config();
const mongoose = require("mongoose");
const Sale = require("./models/saleModel");

async function check() {
  await mongoose.connect(process.env.MONGODB_URI);
  const sales = await Sale.find().lean();
  console.log("Found", sales.length, "sales");
  if (sales.length > 0) {
    console.log("Sample sale mainCategory:", sales[0].mainCategory);
    console.log("Sample sale mainCategory type:", typeof sales[0].mainCategory);
  }
  process.exit();
}
check();
