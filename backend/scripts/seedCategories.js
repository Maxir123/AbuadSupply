// ─── 1. THIS MUST BE ON LINE 1 ──────────────────────────────────────────────
// Fixes Windows SRV DNS resolution errors before Mongoose loads into memory
const dns = require("node:dns");
if (process.platform === "win32" && process.env.NODE_ENV !== "production") {
  try {
    dns.setServers(["8.8.8.8", "1.1.1.1"]);
  } catch (e) {
    console.log("⚠️ Could not set custom DNS servers, continuing...");
  }
}

// ─── 2. Safe Imports ────────────────────────────────────────────────────────
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const path = require("path");

// Force dotenv to look one folder up in the main 'backend' directory
dotenv.config({ path: path.join(__dirname, "../.env") });

// ⚠️ IMPORTING YOUR EXACT MODEL FILES (matching your project):
const MainCategory = require("../models/mainCategory");
const SubCategory = require("../models/subCategory");

// Safely try to load SubSubCategory in case the file casing varies
let SubSubCategory = null;
try {
  SubSubCategory = require("../models/subSubCategory");
} catch (e) {
  try {
    SubSubCategory = require("../models/subsubcategory");
  } catch (err) {
    console.log("ℹ️ Notice: No SubSubCategory model found, skipping Level 3 children.");
  }
}

// ─── 3. Your Category JSON Data ─────────────────────────────────────────────
const categoriesData = [
  {
    name: "Electronics",
    slug: "electronics",
    image: "https://img.icons8.com/color/96/laptop.png",
    subCategories: [
      {
        name: "Computers",
        slug: "computers",
        image: "https://img.icons8.com/color/96/computer.png",
        children: [
          { name: "Laptops", slug: "laptops", image: "https://img.icons8.com/color/96/laptop.png" },
          { name: "Desktop PCs", slug: "desktop-pcs", image: "https://img.icons8.com/color/96/monitor.png" },
          { name: "Gaming PCs", slug: "gaming-pcs", image: "https://img.icons8.com/color/96/controller.png" }
        ]
      },
      {
        name: "Phones",
        slug: "phones",
        image: "https://img.icons8.com/color/96/smartphone.png",
        children: [
          { name: "Android Phones", slug: "android-phones", image: "https://img.icons8.com/color/96/android-os.png" },
          { name: "iPhones", slug: "iphones", image: "https://img.icons8.com/color/96/mac-os.png" },
          { name: "Accessories", slug: "phone-accessories", image: "https://img.icons8.com/color/96/charger.png" }
        ]
      }
    ]
  },
  {
    name: "Fashion",
    slug: "fashion",
    image: "https://img.icons8.com/color/96/t-shirt.png",
    subCategories: [
      {
        name: "Men",
        slug: "men",
        image: "https://img.icons8.com/color/96/suit.png",
        children: [
          { name: "Shirts", slug: "men-shirts", image: "https://img.icons8.com/color/96/shirt.png" },
          { name: "Shoes", slug: "men-shoes", image: "https://img.icons8.com/color/96/trainers.png" },
          { name: "Watches", slug: "men-watches", image: "https://img.icons8.com/color/96/watch.png" }
        ]
      },
      {
        name: "Women",
        slug: "women",
        image: "https://img.icons8.com/color/96/dress-front-view.png",
        children: [
          { name: "Dresses", slug: "women-dresses", image: "https://img.icons8.com/color/96/dress-front-view.png" },
          { name: "Heels", slug: "heels", image: "https://img.icons8.com/color/96/high-heel.png" },
          { name: "Handbags", slug: "handbags", image: "https://img.icons8.com/color/96/handbag.png" }
        ]
      }
    ]
  },
  {
    name: "Groceries",
    slug: "groceries",
    image: "https://img.icons8.com/color/96/shopping-basket.png",
    subCategories: [
      {
        name: "Food",
        slug: "food",
        image: "https://img.icons8.com/color/96/meal.png",
        children: [
          { name: "Rice", slug: "rice", image: "https://img.icons8.com/color/96/rice-bowl.png" },
          { name: "Beans", slug: "beans", image: "https://img.icons8.com/color/96/beans.png" },
          { name: "Pasta", slug: "pasta", image: "https://img.icons8.com/color/96/spaghetti.png" }
        ]
      },
      {
        name: "Drinks",
        slug: "drinks",
        image: "https://img.icons8.com/color/96/cocktail.png",
        children: [
          { name: "Soft Drinks", slug: "soft-drinks", image: "https://img.icons8.com/color/96/soda.png" },
          { name: "Water", slug: "water", image: "https://img.icons8.com/color/96/water-bottle.png" },
          { name: "Juice", slug: "juice", image: "https://img.icons8.com/color/96/orange-juice.png" }
        ]
      }
    ]
  }
];

// ─── 4. Seeding Logic ───────────────────────────────────────────────────────
const seedCategories = async () => {
  try {
    const dbUri =
      process.env.MONGO_URI ||
      process.env.MONGODB_URI ||
      process.env.DATABASE_URL ||
      "mongodb://localhost:27017/abuadsupply";

    console.log("⏳ Attempting to connect to MongoDB...");
    await mongoose.connect(dbUri);
    console.log("📦 Connected successfully to MongoDB!");

    // Clear old collections
    await MainCategory.deleteMany({});
    await SubCategory.deleteMany({});
    if (SubSubCategory) await SubSubCategory.deleteMany({});
    console.log("🧹 Cleared old category data...");

    // Loop through Main Categories
    for (const catData of categoriesData) {
      const createdMain = await MainCategory.create({
        name: catData.name,
        slug: catData.slug,
        imageUrl: catData.image,
        subcategories: [],
      });

      const subCategoryIds = [];

      // Loop through SubCategories
      if (catData.subCategories && catData.subCategories.length > 0) {
        for (const subCatData of catData.subCategories) {
          
          // ⚠️ THIS IS THE CRITICAL LINK:
          // We explicitly pass mainCategory: createdMain._id so MongoDB links them
          const createdSub = await SubCategory.create({
            name: subCatData.name,
            slug: subCatData.slug,
            imageUrl: subCatData.image,
            mainCategory: createdMain._id, 
            subsubcategories: [],
          });

          const subSubCategoryIds = [];

          // Loop through Children (SubSubCategories) if the model exists
          if (subCatData.children && subCatData.children.length > 0 && SubSubCategory) {
            for (const childData of subCatData.children) {
              const createdChild = await SubSubCategory.create({
                name: childData.name,
                slug: childData.slug,
                image: childData.image,
                imageUrl: childData.image,
                subCategory: createdSub._id,
              });

              subSubCategoryIds.push(createdChild._id);
            }
          }

          createdSub.subsubcategories = subSubCategoryIds;
          await createdSub.save();

          subCategoryIds.push(createdSub._id);
        }
      }

      createdMain.subcategories = subCategoryIds;
      await createdMain.save();

      console.log(`✅ Linked & Seeded: ${createdMain.name}`);
    }

    console.log("\n🎉 All relationships saved correctly!");
    process.exit(0);
  } catch (error) {
    console.error("\n❌ Error seeding categories:", error.message || error);
    process.exit(1);
  }
};

seedCategories();