require('dotenv').config();
const mongoose = require('mongoose');

mongoose.connect(process.env.MONGO_URI)
  .then(async () => {
    const VendorApp = mongoose.model('VendorApplication', new mongoose.Schema({}, { strict: false }));
    const apps = await VendorApp.find({});
    console.log('VendorApps:', apps);
    process.exit(0);
  });
