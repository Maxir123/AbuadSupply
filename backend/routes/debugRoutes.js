const express = require('express');
const router = express.Router();
const VendorApplication = require('../models/vendorApplicationModel');
const Vendor = require('../models/vendorModel');

router.get('/', async (req, res) => {
  try {
    const apps = await VendorApplication.find().populate('user', 'name email');
    const vendors = await Vendor.find();
    
    // Simulate what adminGetApplications does exactly:
    const adminApps = await VendorApplication.find({})
      .populate("user", "name email avatar")
      .sort({ createdAt: -1 })
      .select("-studentIdCard.publicId");
      
    res.json({ appsCount: apps.length, vendorsCount: vendors.length, adminApps });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
module.exports = router;
