const express = require('express');
const router = express.Router();
const { isAdmin } = require('../core/permissions');
const {
    createCategory, 
    getCategories, 
    getCategoryById, 
    updateCategory, 
    deleteCategory
} = require('../controllers/mainCategoryController')

router.post('/create-category', isAdmin, createCategory);
router.get('/', getCategories);
router.get('/:id', getCategoryById);
router.put('/:id', isAdmin, updateCategory);
router.delete('/:id', isAdmin, deleteCategory);

module.exports = router;
