require('dotenv').config();
const { MongoClient } = require("mongodb");
const bcrypt = require("bcryptjs");
const dns = require('node:dns');

if (process.platform === 'win32' && process.env.NODE_ENV !== 'production') {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
}

const uri = process.env.MONGO_URI || "mongodb://localhost:27017/abuadsupply";
const dbName = uri.split('/').pop().split('?')[0] || "abuadsupply";
const collectionName = "vendors";

(async () => {
  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db(dbName);
    const vendors = db.collection(collectionName);

    const email = "supply@abuad.edu.ng";
    const newPassword = "AbuadSupply123!";
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    const result = await vendors.updateOne(
      { email: email },
      { $set: { password: hashedPassword } }
    );

    if (result.matchedCount > 0) {
      console.log(`Password reset successfully for ${email}. New password: ${newPassword}`);
    } else {
      console.log(`User ${email} not found.`);
    }
  } catch (err) {
    console.error("Error updating password:", err);
  } finally {
    await client.close();
  }
})();
