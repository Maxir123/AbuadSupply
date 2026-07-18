require('dotenv').config();
const dns = require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);
const mongoose = require('mongoose');

async function checkAdmins() {
  await mongoose.connect(process.env.MONGO_URI);
  const Admin = require('./models/adminModel');
  
  const emails = ['maxiroegbulam@gmail.com', 'maxchibugom@gmail.com'];
  
  console.log('--- DB Check for Admins ---');
  for (const email of emails) {
    // Check exact match
    const exactMatch = await Admin.findOne({ email });
    console.log(`\nEmail: "${email}" (Exact match)`);
    if (exactMatch) {
      console.log(`- Found! ID: ${exactMatch._id}, Role: ${exactMatch.role}, isActive: ${exactMatch.isActive}, clerkUserId: ${exactMatch.clerkUserId || 'NULL'}`);
    } else {
      console.log(`- Not found.`);
      // Check case-insensitive
      const caseInsensitiveMatch = await Admin.findOne({ email: new RegExp(`^${email}$`, 'i') });
      if (caseInsensitiveMatch) {
        console.log(`  BUT found with different casing: "${caseInsensitiveMatch.email}"`);
      } else {
        // Check partial match
        const partialMatch = await Admin.findOne({ email: new RegExp(email, 'i') });
        if (partialMatch) {
          console.log(`  BUT found partial match: "${partialMatch.email}"`);
        }
      }
    }
  }
  
  console.log('\n--- ALL ADMINS IN DB ---');
  const allAdmins = await Admin.find({});
  allAdmins.forEach(a => console.log(`- "${a.email}" [Role: ${a.role}, isActive: ${a.isActive}, clerkId: ${a.clerkUserId}]`));
  
  mongoose.disconnect();
}

checkAdmins().catch(console.error);
