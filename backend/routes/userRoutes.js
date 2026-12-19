const express = require('express');
const router = express.Router();
const { getArcjet, getArcjetModule, arcjetMiddleware } = require('../config/arcjet');

const protectSync = arcjetMiddleware(() => {
  const mode = process.env.ARCJET_KEY ? 'LIVE' : 'DRY_RUN';
  const { slidingWindow } = getArcjetModule();
  return getArcjet().withRule(
    slidingWindow({ mode, interval: 60, max: 20 })
  );
});
const {
  updateUserProfile,
  updateUserAvatar,
  addUserAddress,
  deleteUserAddress,
  getUser,
  addPaymentMethod,
  deletePaymentMethod,
  toggleWishlist,
  syncUser,
  getCurrentUser,
  followVendor,
  unfollowVendor,
} = require('../controllers/userController');
const { isAuthenticated } = require('../middleware/authMiddleware');

const multer = require('multer');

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

const { getReviewStatus } = require('../controllers/orderController');

// ─── Clerk-synced endpoints ───────────────────────────────────────────────────
router.get('/me', isAuthenticated, getCurrentUser);
router.post('/sync', isAuthenticated, protectSync, syncUser);

// ─── User routes ──────────────────────────────────────────────────────────────
router.get('/get-user-info/:id', isAuthenticated, getUser);
router.get('/reviews-status', isAuthenticated, getReviewStatus);
router.post('/add-address', isAuthenticated, addUserAddress);
router.delete('/delete-user-address/:id', isAuthenticated, deleteUserAddress);
router.put('/update-user-info', isAuthenticated, updateUserProfile);
router.put('/update-avatar/:id', isAuthenticated, upload.single("avatar"), updateUserAvatar);
router.post("/add-payment-method", isAuthenticated, addPaymentMethod);
router.delete("/delete-payment-method", isAuthenticated, deletePaymentMethod);
router.post('/wishlist', isAuthenticated, toggleWishlist);

router.put('/follow/:vendorId', isAuthenticated, followVendor);
router.put('/unfollow/:vendorId', isAuthenticated, unfollowVendor);

module.exports = router;
