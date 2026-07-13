/**
 * seed-admin.js
 * Run from inside the backend/ folder: node seed-admin.js
 *
 * Creates a pre-existing admin record in MongoDB so the email
 * is recognised when the user signs in through Clerk.
 * Clerk's isAdmin middleware will auto-bind the clerkUserId on first login.
 */
require("dotenv").config();
const mongoose = require("mongoose");
const Admin = require("./models/adminModel");

const ADMIN_EMAIL = "maxiroegbulam@gmail.com";
const ADMIN_NAME  = "Max";

(async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("✅ Connected to MongoDB");

    const existing = await Admin.findOne({ email: ADMIN_EMAIL });

    if (existing) {
      console.log(`ℹ️  Admin already exists (id: ${existing._id}). No changes made.`);
    } else {
      const admin = await Admin.create({
        name: ADMIN_NAME,
        email: ADMIN_EMAIL,
        role: "admin",
        // no password — Clerk handles auth
      });
      console.log(`✅ Admin created! id: ${admin._id}`);
    }
  } catch (err) {
    console.error("❌ Error:", err.message);
  } finally {
    await mongoose.disconnect();
    console.log("Disconnected from MongoDB.");
  }
})();
