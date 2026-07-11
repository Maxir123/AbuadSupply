const mongoose = require('mongoose');

mongoose.connect('mongodb+srv://maxiroegbulam_db_user:VknHHX3sxuNvxzfz@cluster0.nmlbyfj.mongodb.net/abuadsupply?retryWrites=true&w=majority&appName=Cluster0')
  .then(async () => {
    const VendorApp = mongoose.model('VendorApplication', new mongoose.Schema({}, { strict: false }));
    const apps = await VendorApp.find({});
    console.log('VendorApps length:', apps.length);
    console.log(JSON.stringify(apps, null, 2));

    const Vendor = mongoose.model('Vendor', new mongoose.Schema({}, { strict: false }));
    const vendors = await Vendor.find({});
    console.log('Vendors length:', vendors.length);
    
    process.exit(0);
  });
