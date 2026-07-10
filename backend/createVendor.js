require('dotenv').config();
const { MongoClient } = require("mongodb");
const bcrypt = require("bcryptjs");
const dns = require('node:dns');

// TEMPORARY WORKAROUND for Node DNS issue on Windows
if (process.platform === 'win32' && process.env.NODE_ENV !== 'production') {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
}

const uri = process.env.MONGO_URI || "mongodb://localhost:27017/abuadsupply";
const dbName = uri.split('/').pop().split('?')[0] || "abuadsupply";
const collectionName = "vendors";

const vendorData = {
  name: "Test Vendor",
  email: "vendor@abuadsupply.com",
  password: "VendorPassword123!",
  phoneNumber: "+2347000000000",
  address: "123 Test Street",
  matricNumber: "12/SMS00/000",
  department: "Computer Science",
  status: "approved",
  isVerified: true,
  registrationFeePaid: true
};

(async () => {
  const client = new MongoClient(uri);

  try {
    await client.connect();
    const db = client.db(dbName);
    const vendors = db.collection(collectionName);

    // Hash the password
    const hashedPassword = await bcrypt.hash(vendorData.password, 10);

    // Use upsert
    const result = await vendors.updateOne(
      { email: vendorData.email }, // filter
      {
        $set: {
          password: hashedPassword,
          status: vendorData.status,
          isVerified: vendorData.isVerified,
          registrationFeePaid: vendorData.registrationFeePaid,
          updatedAt: new Date(),
        },
        $setOnInsert: {
          name: vendorData.name,
          email: vendorData.email,
          phoneNumber: vendorData.phoneNumber,
          address: vendorData.address,
          matricNumber: vendorData.matricNumber,
          department: vendorData.department,
          role: "Vendor",
          createdAt: new Date(),
        },
      },
      { upsert: true }
    );

    console.log("Vendor created or updated successfully.");
  } catch (err) {
    console.error("Error creating vendor:", err);
  } finally {
    await client.close();
  }
})();
