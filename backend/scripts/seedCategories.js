// ─── 1. THIS MUST BE ON LINE 1 ──────────────────────────────────────────────
const dns = require("node:dns");
if (process.platform === "win32") {
  try {
    dns.setServers(["8.8.8.8", "1.1.1.1"]);
    
    // Override dns.lookup to force MongoDB driver to use our custom DNS servers
    // instead of the failing Windows system DNS (getaddrinfo).
    const originalLookup = dns.lookup;
    dns.lookup = function(hostname, options, callback) {
      if (typeof options === 'function') {
        callback = options;
        options = {};
      }
      dns.resolve4(hostname, (err, addresses) => {
        if (err || !addresses || addresses.length === 0) {
          return originalLookup(hostname, options, callback);
        }
        callback(null, addresses[0], 4);
      });
    };
  } catch (e) {
    console.log("⚠️ Could not set custom DNS servers, continuing...");
  }
}

// ─── 2. Imports ─────────────────────────────────────────────────────────────
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const path = require("path");
const readline = require("readline");

dotenv.config({ path: path.join(__dirname, "../.env") });

const MainCategory = require("../models/mainCategory");
const SubCategory = require("../models/subCategory");
const SubSubCategory = require("../models/subSubCategory");

// ─── 3. Helpers ──────────────────────────────────────────────────────────────
function slugify(str) {
  return str
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/'/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// Free Icons8 hotlink — path-based, no API key required.
// Multi-word names must be hyphenated. Style=color, size=96.
const ICON = (name) => `https://img.icons8.com/color/96/${name}.png`;

// ─── 4. Taxonomy: ABUAD Supply, 9 one-word top-level categories ────────────
const categoriesData = [
  {
    name: "Fashion",
    image: ICON("t-shirt"),
    subCategories: [
      { name: "Men",      image: ICON("men-shirt"),  children: ["Vintage Shirts", "Graphic T-Shirts", "Denim & Cargo Pants", "Joggers & Sweatpants", "Native/Traditional Wear", "Corporate Shirts"] },
      { name: "Women",    image: ICON("dress"),       children: ["Tops & Bodysuits", "Gowns & Dresses", "Two-Piece Sets", "Skirts & Trousers", "Corporate Wear", "Activewear"] },
      { name: "Footwear", image: ICON("sneakers"),    children: ["Sneakers", "Crocs & Clogs", "Slides/Palms", "Corporate Shoes", "Heels", "Boots"] },
      { name: "Bags",     image: ICON("hand-bag"),    children: ["Backpacks", "Tote Bags", "Crossbody/Messenger Bags", "Belts", "Face Caps & Beanies", "Sunglasses"] },
    ],
  },
  {
    name: "Beauty",
    image: ICON("cosmetics"),
    subCategories: [
      { name: "Skincare",   image: ICON("cream"),        children: ["Cleansers", "Face Serums", "Sunscreen", "Body Lotions", "Exfoliators"] },
      { name: "Makeup",     image: ICON("lipstick"),      children: ["Foundations & Concealers", "Lip Gloss & Tints", "Eyelashes", "Makeup Brushes", "Powders"] },
      { name: "Fragrance",  image: ICON("perfume"),       children: ["Designer Perfumes", "Perfume Oils", "Body Mists", "Roll-on Deodorants"] },
      { name: "Haircare",   image: ICON("hair-dryer"),    children: ["Wigs & Hair Extensions", "Edge Control", "Hair Creams", "Shaving Sticks", "Clippers"] },
    ],
  },
  {
    name: "Jewelry",
    image: ICON("necklace"),
    subCategories: [
      { name: "Men",     image: ICON("bracelet"),    children: ["Cuban Link Chains", "Signet Rings", "Beaded Bracelets", "Stud Earrings"] },
      { name: "Women",   image: ICON("necklace"),    children: ["Necklaces & Pendants", "Hoop & Drop Earrings", "Anklets", "Ring Sets"] },
      { name: "Watches", image: ICON("wristwatch"),  children: ["Analog Wristwatches", "Digital Watches", "Smartwatches"] },
    ],
  },
  {
    name: "Food",
    image: ICON("restaurant"),
    subCategories: [
      { name: "Meals",     image: ICON("meal"),          children: ["Rice & Pasta Dishes", "Soups & Swallows", "Shawarma", "Burgers", "Pastries & Meatpies"] },
      { name: "Groceries", image: ICON("grocery-bag"),   children: ["Noodles", "Milk & Beverages", "Cereals", "Garri", "Sugar", "Groundnut", "Raw Foodstuff"] },
      { name: "Snacks",    image: ICON("snack"),          children: ["Carbonated Drinks", "Yoghurt", "Bottled Water", "Plantain Chips", "Biscuits", "Chocolates"] },
    ],
  },
  {
    name: "Home & Living",
    image: ICON("home"),
    subCategories: [
      { name: "Bedding",      image: ICON("bedding"),         children: ["Bed Sheets & Pillowcases", "Duvets", "Towels", "Blankets"] },
      { name: "Decor",        image: ICON("home"),            children: ["LED Strip Lights", "Wall Art & Posters", "Aesthetic Mirrors", "Rugs", "Throw Pillows"] },
      { name: "Appliances",   image: ICON("kettle"),          children: ["Electric Kettles", "Pressing Irons", "Rechargeable Fans", "Blenders & Kitchen Appliances"] },
      { name: "Organization", image: ICON("storage-box"),     children: ["Shoe Racks", "Laundry Baskets", "Cloth Hangers", "Storage Boxes"] },
    ],
  },
  {
    name: "Electronics",
    image: ICON("electronics"),
    subCategories: [
      { name: "Phones",    image: ICON("smartphone-tablet"), children: ["iOS Devices", "Android Devices", "iPads"] },
      { name: "Computers", image: ICON("laptop"),            children: ["MacBooks", "Windows Laptops", "External Hard Drives", "Flash Drives"] },
      { name: "Power",     image: ICON("power-bank"),        children: ["Power Banks", "Fast Chargers & Adapters", "Extension Boards", "USB Cables"] },
      { name: "Audio",     image: ICON("headphones"),        children: ["AirPods", "Earbuds", "Bluetooth Speakers", "Over-ear Headphones"] },
    ],
  },
  {
    name: "Gaming",
    image: ICON("game-controller"),
    subCategories: [
      { name: "Consoles",    image: ICON("game-console"),   children: ["PlayStation (PS4, PS5)", "Xbox"] },
      { name: "Games",       image: ICON("video-game"),      children: ["Sports (EA Sports FC 24)", "Action/Adventure (Grand Theft Auto V, God of War)", "Shooters"] },
      { name: "Accessories", image: ICON("gaming-headset"), children: ["Console Controllers", "Gaming Headsets", "Console Skins", "Controller Grips"] },
    ],
  },
  {
    name: "Books",
    image: ICON("book"),
    subCategories: [
      { name: "Textbooks",  image: ICON("books"),   children: ["Engineering & Tech Books", "Medical & Law Books", "Business & Self-Help", "Literature & Fiction"] },
      { name: "Stationery", image: ICON("pencil"),  children: ["Notebooks & Jotters", "Pens & Pencils", "Scientific Calculators", "Sticky Notes"] },
      { name: "Work & Lab", image: ICON("flask"),   children: ["Lab Coats & Safety Gear", "Drawing Boards", "Office Supplies", "Tool Kits"] },
    ],
  },
  {
    name: "Entertainment",
    image: ICON("ticket"),
    subCategories: [
      { name: "Tickets", image: ICON("ticket"),   children: ["Concerts & Shows", "Events & Galas", "Seminars & Conferences"] },
      { name: "Fitness", image: ICON("dumbbell"), children: ["Gym Wear", "Dumbbells", "Football Boots", "Yoga Mats"] },
    ],
  },
];

// ─── 5. Confirm before running against a non-local DB ──────────────────────
async function confirmProductionRun(dbUri) {
  const looksLocal = /localhost|127\.0\.0\.1/.test(dbUri);
  if (looksLocal || process.env.SEED_CONFIRM === "yes") return true;

  console.log(`\n⚠️  Target DB does not look local: ${dbUri}`);
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const answer = await new Promise((resolve) =>
    rl.question('Type "yes" to continue seeding this database: ', resolve)
  );
  rl.close();
  return answer.trim().toLowerCase() === "yes";
}

// ─── 6. Idempotent upserts ───────────────────────────────────────────────────
async function upsertMain(catData, counts) {
  let doc = await MainCategory.findOne({ name: catData.name });
  if (doc) {
    counts.categories.skipped++;
  } else {
    doc = await MainCategory.create({
      name: catData.name,
      slug: slugify(catData.name),
      imageUrl: catData.image,
      subcategories: [],
    });
    counts.categories.created++;
  }
  return doc;
}

async function upsertSub(subData, mainDoc, counts) {
  let doc = await SubCategory.findOne({ name: subData.name, mainCategory: mainDoc._id });
  if (doc) {
    counts.subcategories.skipped++;
  } else {
    // Prefix with main category name to ensure unique slugs
    const uniqueSlug = slugify(mainDoc.name + "-" + subData.name);
    doc = await SubCategory.create({
      name: subData.name,
      slug: uniqueSlug,
      imageUrl: subData.image,
      mainCategory: mainDoc._id,
      subsubcategories: [],
    });
    counts.subcategories.created++;
  }
  await MainCategory.updateOne({ _id: mainDoc._id }, { $addToSet: { subcategories: doc._id } });
  return doc;
}

async function upsertChild(name, subDoc, counts) {
  let doc = await SubSubCategory.findOne({ name, subCategory: subDoc._id });
  if (doc) {
    counts.subsubcategories.skipped++;
  } else {
    const uniqueSlug = slugify(subDoc.name + "-" + name);
    doc = await SubSubCategory.create({ name, slug: uniqueSlug, subCategory: subDoc._id });
    counts.subsubcategories.created++;
  }
  await SubCategory.updateOne({ _id: subDoc._id }, { $addToSet: { subsubcategories: doc._id } });
  return doc;
}

// ─── 7. Main ────────────────────────────────────────────────────────────────
const seedCategories = async () => {
  const counts = {
    categories: { created: 0, skipped: 0 },
    subcategories: { created: 0, skipped: 0 },
    subsubcategories: { created: 0, skipped: 0 },
  };

  try {
    const dbUri =
      process.env.MONGO_URI ||
      process.env.MONGODB_URI ||
      process.env.DATABASE_URL ||
      "mongodb://localhost:27017/abuadsupply";

    if (!(await confirmProductionRun(dbUri))) {
      console.log("Aborted — no changes made.");
      process.exit(0);
    }

    console.log("⏳ Connecting to MongoDB...");
    await mongoose.connect(dbUri, { family: 4 });
    console.log("📦 Connected.");

    for (const catData of categoriesData) {
      const mainDoc = await upsertMain(catData, counts);

      for (const subData of catData.subCategories) {
        const subDoc = await upsertSub(subData, mainDoc, counts);

        for (const childName of subData.children) {
          await upsertChild(childName, subDoc, counts);
        }
      }
      console.log(`✅ Processed: ${mainDoc.name}`);
    }

    console.log("\n🎉 Seed complete.");
    console.log(`Categories        — created: ${counts.categories.created}, skipped: ${counts.categories.skipped}`);
    console.log(`Subcategories     — created: ${counts.subcategories.created}, skipped: ${counts.subcategories.skipped}`);
    console.log(`Sub-subcategories — created: ${counts.subsubcategories.created}, skipped: ${counts.subsubcategories.skipped}`);
    process.exit(0);
  } catch (error) {
    console.error("\n❌ Error seeding categories:", error.message || error);
    process.exit(1);
  }
};

seedCategories();