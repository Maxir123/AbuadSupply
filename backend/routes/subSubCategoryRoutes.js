const express = require('express');
const router = express.Router();
const { isAdmin } = require('../core/permissions');
const { createSubSubcategory, getAllSubSubcategories, getSubSubcategoryById, deleteSubSubCategory, updateSubSubCategory } = require('../controllers/subSubCategoryCtrl');

router.post('/create-sub-subcategory', isAdmin, createSubSubcategory);
router.get('/', getAllSubSubcategories);
router.get('/:id', getSubSubcategoryById);
router.put('/:id', isAdmin, updateSubSubCategory);
router.delete('/:id', isAdmin, deleteSubSubCategory);

module.exports = router;
