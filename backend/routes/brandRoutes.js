const express = require('express');
const {
  getAllBrands,
  createBrand,
  getBrandById,
  updateBrand,
  deleteBrand,
} = require('../controllers/brandController');

const { isAdmin } = require('../core/permissions');

const router = express.Router();

router.route('/')
  .get(getAllBrands)
  .post(isAdmin, createBrand);

router.route('/:id')
  .get(getBrandById)
  .put(isAdmin, updateBrand)
  .delete(isAdmin, deleteBrand);

module.exports = router;
