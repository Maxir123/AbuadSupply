require('dotenv').config({ path: './backend/.env' });
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const axios = require('axios');

async function test() {
  await mongoose.connect(process.env.MONGO_URI);
  const Admin = require('./backend/models/adminModel');
  const admin = await Admin.findOne();
  if (!admin) return console.log("No admin found");

  const token = jwt.sign({ id: admin._id }, process.env.JWT_SECRET, { expiresIn: '1d' });

  try {
    const res = await axios.get('http://localhost:8000/api/vendors/admin/applications', {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log("APPLICATIONS RESPONSE:");
    console.log(JSON.stringify(res.data, null, 2));

    const res2 = await axios.get('http://localhost:8000/api/admin/vendors', {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log("VENDORS RESPONSE:");
    console.log(JSON.stringify(res2.data, null, 2));
  } catch (err) {
    console.error(err.response?.data || err.message);
  }
  process.exit(0);
}
test();
