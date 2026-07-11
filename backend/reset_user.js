const mongoose = require('mongoose');
const User = require('./models/userModel');
const bcrypt = require('bcryptjs');

require('dotenv').config();
const uri = process.env.DB_URI || process.env.MONGO_URI || "mongodb://127.0.0.1:27017/abuadsupply"; 

mongoose.connect(uri)
  .then(async () => {
    const email = "bengaminning@gmail.com";
    let user = await User.findOne({ email });
    
    if (user) {
      console.log(`User found: ${user.name} (${user.role})`);
      user.password = "password"; 
      await user.save();
      console.log("Password reset to 'password'");
    } else {
      console.log("User not found, creating new user...");
      user = new User({
        name: "Benjamin",
        email: email,
        password: "password",
        role: "user"
      });
      await user.save();
      console.log("User created with password 'password'");
    }
    
    mongoose.disconnect();
  })
  .catch(err => {
    console.error(err);
    mongoose.disconnect();
  });
