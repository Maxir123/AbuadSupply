require('dotenv').config();
const { MongoClient } = require("mongodb");
const bcrypt = require("bcryptjs");
const dns = require('node:dns');

if (process.platform === 'win32' && process.env.NODE_ENV !== 'production') {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
}

const uri = process.env.MONGO_URI || "mongodb://localhost:27017/abuadsupply";
const dbName = "test";

(async () => {
  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db(dbName);
    const admin = await db.collection("admins").findOne({ email: "admin@abuadsupply.com" });
    if (!admin) {
      console.log("Admin not found in DB!");
      return;
    }
    console.log("Admin found:", { id: admin._id, email: admin.email, role: admin.role, hasPassword: !!admin.password });
    
    const isMatch = await bcrypt.compare("SecureAdminPass2026!", admin.password);
    console.log("Password match:", isMatch);
  } catch (err) {
    console.error("DB Error:", err);
  } finally {
    await client.close();
  }
})();
