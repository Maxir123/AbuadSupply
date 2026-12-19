const express = require('express');
const router = express.Router();

// Phase 4 will register independent social selling (Model B enquiry-only) routes here.
// Strictly isolated from Marketplace inventory/checkout and Affiliate links.
module.exports = {
  DOMAIN: 'direct-selling',
  router,
  registerRoutes(app) {
    app.use('/api/direct-sales', router);
  },
};
