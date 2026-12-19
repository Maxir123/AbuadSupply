const boostRoutes = require('../../routes/boostRoutes');

// Phase 7 expands this domain with promoted social posts and sponsored ad campaigns.
module.exports = {
  DOMAIN: 'advertising',
  registerRoutes(app) {
    app.use('/api/boosts', boostRoutes);
  },
};
