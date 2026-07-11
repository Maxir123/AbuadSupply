const mongoose = require('mongoose');
mongoose.connect('mongodb+srv://user200:Zoe123@cluster0.z2g155c.mongodb.net/abuadsupply?retryWrites=true&w=majority').then(async () => {
  const app = await mongoose.connection.collection('vendorapplications').findOne({});
  console.log(app);
  process.exit(0);
});
