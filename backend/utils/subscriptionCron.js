const cron = require("node-cron");
const Vendor = require("../models/vendorModel");

const startSubscriptionCron = () => {
  cron.schedule(
    "0 0 * * *",
    async () => {
      try {
        await Vendor.updateMany(
          {
            "subscription.expiresAt": { $lt: new Date() },
            "subscription.status": "active",
          },
          {
            $set: {
              "subscription.status": "expired",
            },
          }
        );

        console.log("Subscription expiry check done");
      } catch (error) {
        console.error("Subscription cron error:", error.message);
      }
    },
    {
      timezone: "Africa/Lagos",
    }
  );
};

module.exports = startSubscriptionCron;