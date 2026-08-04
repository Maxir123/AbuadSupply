require('dotenv').config();
const { sendVendorApprovedEmail } = require('./utils/vendorEmailHelper');
const { sendWelcomeEmail } = require('./utils/userEmailHelper');

// We simulate a Vercel serverless environment by temporarily sabotaging the React Email compiler.
// This forces the system to use the Cloud/Vercel HTML fallback we just wrote.
const renderEmail = require('./utils/renderEmail');
const originalGetRenderer = renderEmail.getRenderer;
renderEmail.getRenderer = () => { throw new Error("Simulated Vercel FileSystem Error: Cannot find module '@react-email/render'"); };

async function runTest() {
  console.log("===========================================");
  console.log("🚀 INITIATING CLOUD SIMULATION TEST");
  console.log("===========================================\n");

  console.log("[Test 1] Simulating Vendor Approval on Vercel...");
  // Test Vendor Approval (should fallback to raw HTML and route to ADMIN_EMAIL due to sandbox)
  await sendVendorApprovedEmail("vendor@example.com", "Test Vendor");

  console.log("\n[Test 2] Simulating New User Registration on Vercel...");
  // Test Welcome Email (already raw HTML, should route to ADMIN_EMAIL due to sandbox)
  await sendWelcomeEmail("newuser@example.com", "Test User");

  console.log("\n✅ ALL CLOUD TESTS COMPLETED.");
}

runTest().then(() => {
  // Restore
  renderEmail.getRenderer = originalGetRenderer;
  process.exit(0);
});
