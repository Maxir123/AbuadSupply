const express = require('express');
const router = express.Router();

// Phase 9 will register Manufacturer discovery directory routes here.
module.exports = {
  DOMAIN: 'manufacturers',
  router,
  registerRoutes(app) {
    app.use('/api/manufacturers', router);
  },
};
