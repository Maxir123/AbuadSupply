const cron = require("node-cron");
const VendorSubscription = require("../models/vendorSubscriptionModel");
const subscriptionService = require("../services/subscriptionService");
const sendEmail = require("./sendEmail");
const { buildEmailTemplate } = require("./emailTemplate");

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
        }).populate("vendor", "name email storeName");

        for (const sub of expiringSoon) {
          const daysLeft = Math.ceil((sub.expiresAt - now) / (1000 * 60 * 60 * 24));
          console.log(`  ⚠️ Subscription ${sub._id} expires in ${daysLeft} days (vendor ${sub.vendor?._id})`);
          
          if (sub.vendor && sub.vendor.email) {
            const vendorName = sub.vendor.storeName || sub.vendor.name || 'Vendor';
            const bodyHtml = `
              <p style="margin:0 0 16px;color:#374151;font-size:16px;">Hi <strong>${vendorName}</strong>,</p>
              <p style="margin:0 0 24px;color:#6b7280;font-size:14px;">Your <strong>${sub.planSlug}</strong> subscription will expire in <strong>${daysLeft} days</strong>.</p>
              <div style="background:#fffbeb;border-radius:12px;padding:16px 20px;margin-bottom:24px;">
                <p style="margin:0;color:#b45309;font-size:14px;">Please renew your subscription to avoid any disruption to your store and product listings.</p>
              </div>
              <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/vendor/subscription" style="display:inline-block;background:#10b981;color:#ffffff;font-weight:600;padding:12px 24px;border-radius:8px;text-decoration:none;font-size:14px;">Renew Subscription →</a>
            `;
            sendEmail({
              to: sub.vendor.email,
              subject: `Subscription Expiring Soon — ${daysLeft} Days Left!`,
              html: buildEmailTemplate({ 
                title: 'Subscription Expiring', 
                body: bodyHtml, 
                preheader: `Your subscription expires in ${daysLeft} days. Renew now to avoid disruption.` 
              })
            }).catch(err => console.error(`Failed to send expiry warning to ${sub.vendor.email}`, err));
          }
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
      console.log("🔁 [SubscriptionCron] Running daily cleanup + digest...");
      try {
        const now = new Date();

        // ── Failsafe: mark overdue subscriptions as expired ──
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

        // ── Email digest: expiring in next 3 days + expired in last 24h ──
        const threeDaysFromNow = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
        const yesterday        = new Date(now.getTime() - 24 * 60 * 60 * 1000);

        const [expiringSoon, recentlyExpired] = await Promise.all([
          VendorSubscription.find({
            status: { $in: ["active", "grace_period"] },
            planSlug: { $ne: "free" },
            expiresAt: { $gte: now, $lte: threeDaysFromNow },
          }).populate("vendor", "name email storeName").lean(),

          VendorSubscription.find({
            status: "expired",
            updatedAt: { $gte: yesterday },
          }).populate("vendor", "name email storeName").lean(),
        ]);

        if (expiringSoon.length > 0 || recentlyExpired.length > 0) {
          const fmtDate = (d) => new Date(d).toLocaleDateString("en-NG", { day: "2-digit", month: "short", year: "numeric" });

          const buildRows = (subs) =>
            subs.map((s) => {
              const v = s.vendor || {};
              return `<tr>
                <td style="padding:8px 6px;color:#111827;font-size:14px;">${v.storeName || v.name || "Unknown"}</td>
                <td style="padding:8px 6px;color:#6b7280;font-size:14px;">${v.email || "—"}</td>
                <td style="padding:8px 6px;color:#111827;font-size:14px;">${s.planSlug}</td>
                <td style="padding:8px 6px;font-size:14px;">${fmtDate(s.expiresAt)}</td>
              </tr>`;
            }).join("");

          const tableHeader = `
            <thead>
              <tr>
                <th style="padding:8px 6px;text-align:left;font-size:13px;color:#6b7280;border-bottom:2px solid #e5e7eb;">Store</th>
                <th style="padding:8px 6px;text-align:left;font-size:13px;color:#6b7280;border-bottom:2px solid #e5e7eb;">Email</th>
                <th style="padding:8px 6px;text-align:left;font-size:13px;color:#6b7280;border-bottom:2px solid #e5e7eb;">Plan</th>
                <th style="padding:8px 6px;text-align:left;font-size:13px;color:#6b7280;border-bottom:2px solid #e5e7eb;">Expiry Date</th>
              </tr>
            </thead>`;

          let digestBodyHtml = `<p style="margin:0 0 20px;color:#374151;">Daily subscription status digest for <strong>${now.toDateString()}</strong>.</p>`;

          if (expiringSoon.length > 0) {
            digestBodyHtml += `
              <p style="margin:0 0 8px;font-weight:700;color:#b45309;">⚠️ Expiring in the next 3 days (${expiringSoon.length})</p>
              <table style="width:100%;border-collapse:collapse;margin-bottom:24px;background:#fffbeb;border-radius:8px;overflow:hidden;">
                ${tableHeader}
                <tbody>${buildRows(expiringSoon)}</tbody>
              </table>`;
          }

          if (recentlyExpired.length > 0) {
            digestBodyHtml += `
              <p style="margin:0 0 8px;font-weight:700;color:#dc2626;">🔴 Expired in the last 24 hours (${recentlyExpired.length})</p>
              <table style="width:100%;border-collapse:collapse;margin-bottom:24px;background:#fef2f2;border-radius:8px;overflow:hidden;">
                ${tableHeader}
                <tbody>${buildRows(recentlyExpired)}</tbody>
              </table>`;
          }

          const adminUrl = process.env.ADMIN_FRONTEND_URL || "http://localhost:3001";
          digestBodyHtml += `<a href="${adminUrl}/subscriptions" style="display:inline-block;background:#10b981;color:#ffffff;font-weight:600;padding:12px 24px;border-radius:8px;text-decoration:none;font-size:14px;">Manage Subscriptions →</a>`;

          sendEmail({
            to: process.env.ADMIN_EMAIL,
            subject: `Subscription Digest: ${expiringSoon.length} expiring soon, ${recentlyExpired.length} just expired`,
            html: buildEmailTemplate({ title: "Daily Subscription Digest", body: digestBodyHtml, preheader: `${expiringSoon.length} subscription(s) expiring soon, ${recentlyExpired.length} expired today.` }),
          }).catch(err => console.error('[subscriptionCron] Admin digest email error:', err));
          console.log(`  📧 Subscription digest email queued (${expiringSoon.length} expiring, ${recentlyExpired.length} expired)`);
        } else {
          console.log("  ✅ No subscriptions to digest today");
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
