const mongoose = require('mongoose');
const VendorApplication = require('./models/vendorApplicationModel');
const Vendor = require('./models/vendorModel');
const uri = 'mongodb://maxiroegbulam_db_user:VknHHX3sxuNvxzfz@ac-lqejkiu-shard-00-00.nmlbyfj.mongodb.net:27017,ac-lqejkiu-shard-00-01.nmlbyfj.mongodb.net:27017,ac-lqejkiu-shard-00-02.nmlbyfj.mongodb.net:27017/abuadsupply?ssl=true&replicaSet=atlas-vjx5pv-shard-0&authSource=admin&retryWrites=true&w=majority';
mongoose.connect(uri)
  .then(async () => {
    await VendorApplication.updateOne({ email: 'maxiroegbulam@gmail.com' }, { $set: { status: 'under_review' } });
    await Vendor.deleteMany({ email: 'maxiroegbulam@gmail.com' });
    console.log('Reset application status and deleted vendor');
    process.exit(0);
  });
