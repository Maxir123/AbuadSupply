require("dotenv").config({ path: require("path").join(__dirname, "../.env") });
if (!process.env.CLOUD_NAME && process.env.CLOUDINARY_CLOUD_NAME) {
    process.env.CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME;
}

const { clerkClient } = require("@clerk/clerk-sdk-node");
const cloudinary = require("../utils/cloudinary");
const colors = require("colors");

// The Clerk IDs of the two admin accounts to preserve
const ADMIN_CLERK_IDS = [
  "user_3HEOsrZ7faIWH2DjpmNb7xsxSqr", // abuadsupply@gmail.com
  "user_3GVMXis7anoW60YG2eEyt88WGrt"  // maxchibugom@gmail.com
];

async function wipeExternalServices() {
  console.log("🧹 Starting External Services Wipe...".magenta.bold);

  // --- 1. WIPE CLERK USERS ---
  console.log("\n[1/2] Wiping non-admin Clerk Users...".cyan.bold);
  try {
    const users = await clerkClient.users.getUserList({ limit: 500 });
    let deletedClerkCount = 0;

    for (const user of users) {
      const email = user.emailAddresses[0]?.emailAddress || "no-email";
      if (!ADMIN_CLERK_IDS.includes(user.id)) {
        await clerkClient.users.deleteUser(user.id);
        console.log(`  ✓ Deleted Clerk user: ${email} (${user.id})`.green);
        deletedClerkCount++;
      } else {
        console.log(`  🔒 Preserved Admin: ${email} (${user.id})`.blue);
      }
    }
    console.log(`Total non-admin Clerk users deleted: ${deletedClerkCount}`.cyan);
  } catch (error) {
    console.error("❌ Error wiping Clerk users:".red, error.message);
  }

  // --- 2. WIPE CLOUDINARY IMAGES ---
  console.log("\n[2/2] Wiping Cloudinary Images...".cyan.bold);
  try {
    let deletedCloudinaryCount = 0;
    // We fetch and delete in batches because delete_all_resources() 
    // might not be enabled or might time out, so we delete explicitly by public_id
    
    const maxRetries = 10;
    let retries = 0;
    let nextCursor = null;
    
    do {
        const options = { max_results: 100 };
        if (nextCursor) options.next_cursor = nextCursor;
        
        const result = await cloudinary.api.resources(options);
        
        if (result.resources && result.resources.length > 0) {
            const publicIds = result.resources.map(r => r.public_id);
            const deleteResult = await cloudinary.api.delete_resources(publicIds);
            const batchDeleted = Object.values(deleteResult.deleted).filter(status => status === 'deleted').length;
            
            deletedCloudinaryCount += batchDeleted;
            console.log(`  ✓ Deleted ${batchDeleted} images from Cloudinary`.green);
        }
        
        nextCursor = result.next_cursor;
        retries++;
        
    } while (nextCursor && retries < maxRetries);

    console.log(`Total Cloudinary images deleted: ${deletedCloudinaryCount}`.cyan);
  } catch (error) {
    console.error("❌ Error wiping Cloudinary:".red, error.message);
  }

  console.log("\n🎉 External services wipe complete!".magenta.bold);
  process.exit(0);
}

wipeExternalServices();
