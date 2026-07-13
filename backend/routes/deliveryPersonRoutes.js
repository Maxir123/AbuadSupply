const express = require('express');
const router = express.Router();
const {
  getDeliveryPersonnel,
  createDeliveryPerson,
  updateDeliveryPerson,
  deleteDeliveryPerson,
} = require('../controllers/deliveryPersonController');
const { isAuthenticated: protect, isAdmin: admin } = require('../middleware/authMiddleware');

router.route('/')
  .get(protect, admin, getDeliveryPersonnel)
  .post(protect, admin, createDeliveryPerson);

router.route('/:id')
  .put(protect, admin, updateDeliveryPerson)
  .delete(protect, admin, deleteDeliveryPerson);

module.exports = router;
