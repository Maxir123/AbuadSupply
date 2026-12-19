const adminRoutes = require('../../routes/adminRoutes');
const adminFinanceRoutes = require('../../routes/adminFinanceRoutes');
const superAdminRoutes = require('../../routes/superAdminRoutes');
const reportRoutes = require('../../routes/reportRoutes');
const { createProductLimiter } = require('../../utils/security');

module.exports = {
  DOMAIN: 'admin',
  registerRoutes(app) {
    app.use('/api/admin/products', createProductLimiter);
    app.use('/api/admin/finance', adminFinanceRoutes);
    app.use('/api/admin', adminRoutes);
    app.use('/api/superadmin', superAdminRoutes);
    app.use('/api/reports', reportRoutes);
  },
};
