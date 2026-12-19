const express = require('express');
const router = express.Router();
const { isAdmin } = require('../core/permissions');
const {
    createSubCategory, 
    getSubCategories, 
    getSubCategoryBySlug, 
    updateSubCategory, 
    deleteSubCategory
} = require('../controllers/subCategoryController');

// Define routes
router.get('/', getSubCategories); 
router.get('/:slug', getSubCategoryBySlug);
router.put('/:slug', isAdmin, updateSubCategory); 
router.delete('/:slug', isAdmin, deleteSubCategory); 
router.post('/create-subcategory', isAdmin, createSubCategory);

module.exports = router;
