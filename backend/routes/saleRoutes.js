const express = require('express');
const router = express.Router();
const multer = require('multer');
const { createSale, getAllVendorSales, getAllSales, getSingleSale, deleteSale, updateSale, getSingleSaleByVendor } = require('../controllers/saleController');
const { isVendor } = require('../middleware/authMiddleware');

// Multer configuration
const storage = multer.memoryStorage();
const imageFileFilter = (req, file, cb) => {
  const allowed = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp'];
  if (allowed.includes(file.mimetype)) return cb(null, true);
  return cb(new Error('Only JPG, PNG, or WEBP images are allowed'));
};

const upload = multer({
  storage,
  fileFilter: imageFileFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
});


router.post('/create-sale', isVendor, upload.array("images", 5), createSale);
router.get('/vendor/:id', isVendor, getAllVendorSales); 
router.get('/', getAllSales);
router.get('/:id', getSingleSale); 
router.delete('/sale/:id', isVendor, deleteSale); 
router.put('/sale/:id', isVendor, updateSale);
router.get('/vendor-sale/:id', isVendor, getSingleSaleByVendor); 


module.exports = router;
