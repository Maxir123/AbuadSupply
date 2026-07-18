/**
 * migrate-superadmin.js
 *
 * One-shot, idempotent migration: promotes the primary admin account to superadmin.
 * Safe to run multiple times — repeated runs are no-ops if the role is already set.
 *
 * Usage: node backend/scripts/migrate-superadmin.js
 *
 * The target email is read from the SUPERADMIN_EMAIL env var. If not set, it falls
 * back to the email used in create_admin.js / createAdmin.js.
 */

// Windows DNS workaround — same fix used in createAdmin.js
const dns = require("dns");
if (process.platform === "win32") {
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
}

require("dotenv").config({ path: require("path").resolve(__dirname, "../.env") });
const mongoose = require("mongoose");

const TARGET_EMAIL = process.env.SUPERADMIN_EMAIL || "maxiroegbulam@gmail.com";

async function migrate() {
  if (!process.env.MONGO_URI) {
    console.error("❌  MONGO_URI is not set. Ensure backend/.env is present and loaded.");
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log("✅  Connected to MongoDB");

  // We use the raw model from adminModel to pick up the updated schema
  const Admin = require("../models/adminModel");

  const admin = await Admin.findOne({ email: TARGET_EMAIL });

  if (!admin) {
    await mongoose.disconnect();
    console.error(
      `❌  No admin record found with email: ${TARGET_EMAIL}\n` +
      `    Run create_admin.js (or createAdmin.js) first to create the initial admin,\n` +
      `    then re-run this migration.`
    );
    process.exit(1); // Explicit non-zero exit — not a silent no-op
  }

  if (admin.role === "superadmin") {
    console.log(`ℹ️   ${TARGET_EMAIL} is already a superadmin — no change made.`);
    await mongoose.disconnect();
    return;
  }

  admin.role = "superadmin";
  // Ensure isActive is true for the primary superadmin
  admin.isActive = true;
  await admin.save();

  console.log(`✅  ${TARGET_EMAIL} has been promoted to superadmin.`);
  await mongoose.disconnect();
}

migrate().catch((err) => {
  console.error("❌  Migration failed:", err.message);
  mongoose.disconnect().finally(() => process.exit(1));
});
