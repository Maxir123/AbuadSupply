const mongoose = require("mongoose");
require("dotenv").config({ path: "./.env" });

const adminSchema = new mongoose.Schema(
  {
    clerkUserId: String,
    name: String,
    email: String,
    password: { type: String, required: false },
    phoneNumber: String,
    role: { type: String, default: "admin" },
    avatar: {
      public_id: String,
      url: String,
    },
  },
  { timestamps: true }
);

const Admin = mongoose.models.Admin || mongoose.model("Admin", adminSchema);

async function createAdmin() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB");

    const email = "maxiroegbulam@gmail.com";
    let admin = await Admin.findOne({ email });

    if (!admin) {
      admin = await Admin.create({
        name: "Max",
        email: email,
        role: "admin",
      });
      console.log("✅ Created new admin account for:", email);
    } else {
      console.log("ℹ️ Admin account already exists for:", email);
      
      // Make sure the clerkUserId is blanked out so they can log in via Clerk to bind it fresh, 
      // just in case they're testing.
      admin.clerkUserId = undefined;
      await admin.save();
      console.log("✅ Reset clerkUserId for existing admin to allow fresh Clerk binding.");
    }

    await mongoose.disconnect();
    console.log("Disconnected from MongoDB");
  } catch (error) {
    console.error("Error:", error);
    await mongoose.disconnect();
  }
}

createAdmin();
