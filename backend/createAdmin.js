require('dotenv').config();
const { MongoClient } = require("mongodb");
const bcrypt = require("bcryptjs");
const dns = require('node:dns');

// TEMPORARY WORKAROUND for Node DNS issue on Windows
if (process.platform === 'win32' && process.env.NODE_ENV !== 'production') {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
}

const uri = process.env.MONGO_URI || "mongodb://localhost:27017/abuadsupply";
// Extract dbName from uri if possible, otherwise fallback
const dbName = uri.split('/').pop().split('?')[0] || "abuadsupply";
const collectionName = "admins";

const adminData = {
  name: "Super Admin",
  email: "admin@abuadsupply.com",
  password: "SecureAdminPass2026!",
  role: "admin",
};

(async () => {
  const client = new MongoClient(uri);

  try {
    await client.connect();
    const db = client.db(dbName);
    const admins = db.collection(collectionName);

    // Hash the password
    const hashedPassword = await bcrypt.hash(adminData.password, 10);

    // Use upsert to avoid duplicate key error
    const result = await admins.updateOne(
      { email: adminData.email }, // filter
      {
        $set: {
          password: hashedPassword,
          updatedAt: new Date(),
        },
        $setOnInsert: {
          name: adminData.name,
          email: adminData.email,
          role: adminData.role,
          createdAt: new Date(),
        },
      },
      { upsert: true } // insert if not exists
    );

    if (result.upsertedCount > 0) {
      console.log("Admin created successfully with ID:", result.upsertedId._id);
    } else {
      console.log("Admin already exists, no changes made.");
    }
  } catch (err) {
    console.error("Error creating admin:", err);
  } finally {
    await client.close();
  }
})();