const express = require('express');
const router = express.Router();

// Phase 5 will register Model C creator affiliate profiles, links, tracking, and commissions here.
module.exports = {
  DOMAIN: 'affiliates',
  router,
  registerRoutes(app) {
    app.use('/api/affiliates', router);
  },
};
