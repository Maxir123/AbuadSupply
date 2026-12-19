/**
 * Compatibility re-export wrapper preserving existing import paths (`../middleware/authMiddleware`).
 * Core RBAC implementation lives in `../core/permissions.js`.
 */
module.exports = require('../core/permissions');
