require('colors');
require('dotenv').config();
const http = require('http');
const connectDB = require('./config/db');
const SubscriptionPlan = require('./models/subscriptionPlanModel');
const { initSystemVendors } = require('./utils/systemVendorInit');
const { initArcjet } = require('./config/arcjet');
const { createApp } = require('./app');
const { initSocket, onlineUsers } = require('./core/socket');

process.on('uncaughtException', (err) => {
  console.error('UNCAUGHT EXCEPTION! Shutting down gracefully...'.red);
  console.error(err.name, err.message, err.stack);
});

const requiredEnv = ['PORT', 'MONGO_URI', 'PAYSTACK_SECRET_KEY', 'CLERK_SECRET_KEY'];
const missing = requiredEnv.filter((env) => !process.env[env]);
if (missing.length) {
  console.error(`Missing required environment variables: ${missing.join(', ')}`.red);
  process.exit(1);
}

const { app, allowedOrigins } = createApp();
const server = http.createServer(app);
initSocket(server, allowedOrigins);

module.exports = { app, server, onlineUsers };

connectDB().then(async () => {
  try {
    const existingPlansCount = await SubscriptionPlan.countDocuments();
    if (existingPlansCount === 0) {
      const plans = SubscriptionPlan.getDefaultPlans();
      await SubscriptionPlan.insertMany(plans);
      console.log('Default subscription plans seeded successfully'.green);
    }
  } catch (error) {
    console.error('Failed to seed subscription plans:'.red, error.message);
  }

  try {
    if (typeof initSystemVendors === 'function') {
      await initSystemVendors();
    }
  } catch (error) {
    console.error('Failed to init system vendors:'.red, error.message);
  }
});

// Start background jobs
const startSubscriptionCron = require('./utils/subscriptionCron');
startSubscriptionCron();

const startPayoutJobs = require('./cron/payoutJobs');
startPayoutJobs();

require('./cron/orderCron');
require('./cron/paystackReconciliation');

const PORT = process.env.PORT || 8000;

process.on('unhandledRejection', (err) => {
  console.error('UNHANDLED REJECTION!'.red);
  console.error(err.name, err.message);
});

(async () => {
  try {
    await initArcjet();
    console.log('Arcjet security initialized'.green);
  } catch (err) {
    console.warn(('Arcjet init failed, running without enforcement: ' + err.message).yellow);
  }

  server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`.cyan.bold);
  });
})();
