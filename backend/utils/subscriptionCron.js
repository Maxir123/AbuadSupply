const cron = require("node-cron");
const VendorSubscription = require("../models/vendorSubscriptionModel");
const subscriptionService = require("../services/subscriptionService");

const startSubscriptionCron = () => {
  // Every hour — check expiry and grace periods
  cron.schedule(
    "0 * * * *",
    async () => {
      console.log("🔁 [SubscriptionCron] Running hourly check...");
      const now = new Date();

      try {
        // 1. Mark EXPIRED subscriptions (past expiry + not in grace period)
        const expired = await VendorSubscription.find({
          status: "active",
          planSlug: { $ne: "free" }, // free never expires
          expiresAt: { $lt: now },
          $or: [
            { gracePeriodEndsAt: null },
            { gracePeriodEndsAt: { $lt: now } },
          ],
        });

        for (const sub of expired) {
          console.log(`  → Expiring sub ${sub._id} (vendor ${sub.vendor}) - ${sub.planSlug}`);
          try {
            await subscriptionService.handleExpiry(sub);
          } catch (err) {
            console.error(`  ❌ Error handling expiry for ${sub._id}:`, err.message);
          }
        }

        // 2. Handle GRACE PERIOD ended
        const graceEnded = await VendorSubscription.find({
          status: "grace_period",
          gracePeriodEndsAt: { $lt: now },
        });

        for (const sub of graceEnded) {
          console.log(`  → Grace period ended for sub ${sub._id} (vendor ${sub.vendor})`);
          try {
            await subscriptionService.handleGracePeriodEnd(sub);
          } catch (err) {
            console.error(`  ❌ Error handling grace period for ${sub._id}:`, err.message);
          }
        }

        // 3. Apply SCHEDULED DOWNGRADES
        const scheduledDowngrades = await VendorSubscription.find({
          status: "active",
          "downgradeScheduled.atDate": { $lte: now },
          "downgradeScheduled.toPlan": { $ne: null },
        });

        for (const sub of scheduledDowngrades) {
          console.log(`  → Applying scheduled downgrade for sub ${sub._id} to ${sub.downgradeScheduled.toPlan}`);
          try {
            await subscriptionService.applyDowngrade(sub);
          } catch (err) {
            console.error(`  ❌ Error applying downgrade for ${sub._id}:`, err.message);
          }
        }

        // 4. Send EXPIRY WARNINGS (7 days before)
        const expiringSoon = await VendorSubscription.find({
          status: { $in: ["active", "grace_period"] },
          planSlug: { $ne: "free" },
          expiresAt: {
            $gte: now,
            $lte: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
          },
        });

        for (const sub of expiringSoon) {
          const daysLeft = Math.ceil((sub.expiresAt - now) / (1000 * 60 * 60 * 24));
          console.log(`  ⚠️ Subscription ${sub._id} expires in ${daysLeft} days (vendor ${sub.vendor})`);
          // VendorNotification is created by the controller on payment page load
          // (We could add notification creation here in the future)
        }

        console.log("✅ [SubscriptionCron] Hourly check complete");
      } catch (error) {
        console.error("🔥 [SubscriptionCron] Fatal error:", error.message);
      }
    },
    {
      timezone: "Africa/Lagos",
    }
  );

  // Also keep the daily midnight run for the original cron behavior
  cron.schedule(
    "0 0 * * *",
    async () => {
      console.log("🔁 [SubscriptionCron] Running daily cleanup...");
      try {
        // Set expired subscriptions status to 'expired' as a failsafe
        const now = new Date();
        const result = await VendorSubscription.updateMany(
          {
            status: { $in: ["active", "grace_period"] },
            planSlug: { $ne: "free" },
            expiresAt: { $lt: now },
            $or: [
              { gracePeriodEndsAt: null },
              { gracePeriodEndsAt: { $lt: now } },
            ],
          },
          { $set: { status: "expired" } }
        );
        if (result.modifiedCount > 0) {
          console.log(`  → Failsafe: marked ${result.modifiedCount} subscriptions as expired`);
        }
      } catch (error) {
        console.error("🔥 [SubscriptionCron] Daily cleanup error:", error.message);
      }
    },
    {
      timezone: "Africa/Lagos",
    }
  );

  console.log("⏰ Subscription cron jobs started (hourly + daily)");

  // Phase 2: Nightly badge refresh at 2AM Lagos time
  // Computes trending, best_seller, top_rated, flash_sale, new, limited badges for all products.
  const badgeService = require("../services/badgeService");
  cron.schedule(
    "0 2 * * *",
    async () => {
      try {
        console.log("[BadgeService] Starting nightly badge refresh...");
        const stats = await badgeService.refreshAllBadges();
        console.log(`[BadgeService] Nightly refresh done — updated: ${stats.updated}, skipped: ${stats.skipped}`);
      } catch (error) {
        console.error("[BadgeService] Nightly refresh error:", error.message);
      }
    },
    { timezone: "Africa/Lagos" }
  );

  console.log("⏰ Badge refresh cron scheduled (nightly 2AM Lagos)");
};

module.exports = startSubscriptionCron;
