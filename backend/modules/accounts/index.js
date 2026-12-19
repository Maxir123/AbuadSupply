const userRoutes = require('../../routes/userRoutes');
const vendorRoutes = require('../../routes/vendorRoutes');
const vendorAnalyticsRoutes = require('../../routes/vendorAnalyticsRoutes');
const userNotificationRoutes = require('../../routes/userNotificationRoutes');

module.exports = {
  DOMAIN: 'accounts',
  registerRoutes(app) {
    app.use('/api/users', userRoutes);
    app.use('/api/vendors', vendorAnalyticsRoutes);
    app.use('/api/vendors', vendorRoutes);
    app.use('/api/notifications', userNotificationRoutes);
  },
};
