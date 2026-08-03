require("dotenv").config();
const { sendVendorApprovedEmail } = require("./utils/vendorEmailHelper");

const run = async () => {
  console.log("Calling sendVendorApprovedEmail...");
  try {
    await sendVendorApprovedEmail("test@example.com", "Test Vendor");
    console.log("Successfully ran sendVendorApprovedEmail");
  } catch (e) {
    console.error("Error:", e);
  }
};
run();
