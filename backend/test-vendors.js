const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

mongoose.connect(process.env.MONGO_URI).then(async () => {
  const { getAllVendors } = require('./controllers/adminController.js');
  const req = {};
  const res = {
    status: function(code) {
      this.statusCode = code;
      return this;
    },
    json: function(data) {
      console.log('Status:', this.statusCode);
      console.log('Data:', data);
      process.exit(0);
    }
  };
  try {
    await getAllVendors(req, res);
  } catch (err) {
    console.error('Unhandled Error:', err);
    process.exit(1);
  }
}).catch(err => {
  console.error('DB connect error:', err);
  process.exit(1);
});
