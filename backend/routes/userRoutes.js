const express = require('express');
const router = express.Router();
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

const upload = multer({ storage: storage, limits: { fieldSize: 25 * 1024 * 1024 } });

const { getReviewStatus } = require('../controllers/orderController');

// ─── Clerk-synced endpoints ───────────────────────────────────────────────────
router.get('/me', isAuthenticated, getCurrentUser);
router.post('/sync', isAuthenticated, syncUser);

// ─── Existing routes ──────────────────────────────────────────────────────────
router.get('/get-user-info/:id', getUser);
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
