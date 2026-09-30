const mongoose = require("mongoose");
const dotenv = require("dotenv");
const path = require("path");
const dns = require("node:dns");

if (process.platform === "win32") {
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
}

dotenv.config({ path: path.join(__dirname, "../.env") });

const MainCategory = require("../models/mainCategory");
const SubCategory = require("../models/subCategory");
const SubSubCategory = require("../models/subSubCategory");

const clearData = async () => {
  try {
    const dbUri = process.env.MONGO_URI || "mongodb://localhost:27017/abuadsupply";
    console.log("⏳ Connecting to MongoDB...");
    await mongoose.connect(dbUri, { family: 4 });
    console.log("📦 Connected.");

    console.log("🗑️  Deleting SubSubCategories...");
    await SubSubCategory.deleteMany({});
    
    console.log("🗑️  Deleting SubCategories...");
    await SubCategory.deleteMany({});
    
    console.log("🗑️  Deleting MainCategories...");
    await MainCategory.deleteMany({});

    console.log("✅ All category data cleared.");
    process.exit(0);
  } catch (error) {
    console.error("❌ Error clearing data:", error);
    process.exit(1);
  }
};

clearData();
