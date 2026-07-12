const { Webhook } = require("svix");
const User = require("../models/userModel");
const Vendor = require("../models/vendorModel");
const Admin = require("../models/adminModel");

// Handler for Clerk Webhooks
const clerkWebhookHandler = async (req, res) => {
  try {
    const payloadString = req.body.toString();
    const svixHeaders = req.headers;

    const wh = new Webhook(process.env.CLERK_WEBHOOK_SECRET);
    const evt = wh.verify(payloadString, svixHeaders);

    const { id, email_addresses, first_name, last_name, image_url } = evt.data;
    const email = email_addresses && email_addresses.length > 0 ? email_addresses[0].email_address : null;
    const name = `${first_name || ""} ${last_name || ""}`.trim() || "User";

    if (evt.type === "user.created") {
      if (!email) {
        return res.status(400).json({ success: false, message: "No email provided" });
      }

      // Check if email already exists in User, Vendor, or Admin collections
      let existingUser = await User.findOne({ email });
      let existingVendor = await Vendor.findOne({ email });
      let existingAdmin = await Admin.findOne({ email });

      let linked = false;

      // Link to existing User
      if (existingUser) {
        existingUser.clerkUserId = id;
        await existingUser.save();
        linked = true;
      }

      // Link to existing Vendor
      if (existingVendor) {
        existingVendor.clerkUserId = id;
        await existingVendor.save();
        linked = true;
      }

      // Link to existing Admin
      if (existingAdmin) {
        existingAdmin.clerkUserId = id;
        await existingAdmin.save();
        linked = true;
      }

      // If no existing accounts found, create a new User (Customer)
      if (!linked) {
        await User.create({
          clerkUserId: id,
          name: name,
          email: email,
          avatar: {
            public_id: "clerk_default",
            url: image_url || "https://res.cloudinary.com/dmwdfkksn/image/upload/v1727907572/default-avatar.png"
          }
        });
      }

      return res.status(200).json({ success: true, message: "Webhook processed - user.created" });
    }

    if (evt.type === "user.updated") {
      if (!email) return res.status(400).json({ success: false, message: "No email provided" });

      // Sync data
      const updateData = {
        name: name,
        email: email,
      };

      if (image_url) {
        updateData["avatar.url"] = image_url;
      }

      await User.updateMany({ clerkUserId: id }, { $set: updateData });
      await Vendor.updateMany({ clerkUserId: id }, { $set: updateData });
      await Admin.updateMany({ clerkUserId: id }, { $set: updateData });

      return res.status(200).json({ success: true, message: "Webhook processed - user.updated" });
    }

    if (evt.type === "user.deleted") {
      // Handle deletion.
      await User.updateMany({ clerkUserId: id }, { $unset: { clerkUserId: 1 } });
      await Vendor.updateMany({ clerkUserId: id }, { $unset: { clerkUserId: 1 } });
      await Admin.updateMany({ clerkUserId: id }, { $unset: { clerkUserId: 1 } });
      
      return res.status(200).json({ success: true, message: "Webhook processed - user.deleted" });
    }

    return res.status(200).json({ success: true, message: "Webhook received but unhandled type" });
  } catch (err) {
    console.error("Clerk Webhook Error:", err.message);
    return res.status(400).json({ success: false, message: err.message });
  }
};

module.exports = { clerkWebhookHandler };
