const express = require('express');
const router = express.Router();
const {
  getActiveServices,
  getServiceById,
} = require('../controllers/publicServiceController');

router.get('/', getActiveServices);
router.get('/:id', getServiceById);

module.exports = router;
