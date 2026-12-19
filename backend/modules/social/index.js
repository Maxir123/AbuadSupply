const express = require('express');
const multer = require('multer');
const path = require('path');
const { isAuthenticated, optionalAuth } = require('../../middleware/authMiddleware');
const {
  getMyProfile,
  updateMyProfile,
  getProfileByHandleOrId,
  getProfilePosts,
  getMySavedPosts,
  getFollowers,
  getFollowing,
  followUser,
  unfollowUser,
  blockUser,
  unblockUser,
  getBlockedUsers,
} = require('../../controllers/socialProfileController');
const {
  getMediaUploadSignature,
  uploadPostMediaFallback,
  getSocialFeed,
  getDiscoveryWidgets,
  searchSocial,
  createPost,
  getPostById,
  updatePost,
  deletePost,
  toggleLikePost,
  toggleSavePost,
  sharePost,
  getComments,
  addComment,
  deleteComment,
  toggleLikeComment,
} = require('../../controllers/socialController');

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 5 },
  fileFilter(_req, file, cb) {
    const allowed = /jpeg|jpg|png|webp|gif/;
    const ext = allowed.test(path.extname(file.originalname || '').toLowerCase());
    const mime = allowed.test(file.mimetype || '');
    if (ext || mime) return cb(null, true);
    return cb(new Error('Only JPG, PNG, WEBP, or GIF images are allowed'));
  },
});

// Media upload & Cloudinary signatures
router.post('/media/signature', isAuthenticated, getMediaUploadSignature);
router.post('/media/upload', isAuthenticated, upload.array('images', 5), uploadPostMediaFallback);

// Discovery & Feeds
router.get('/feed', optionalAuth, getSocialFeed);
router.get('/discovery', optionalAuth, getDiscoveryWidgets);
router.get('/search', optionalAuth, searchSocial);

// Profiles & Social Graph (keep /profiles/me* above /profiles/:handleOrId)
router.get('/profiles/me', isAuthenticated, getMyProfile);
router.put(
  '/profiles/me',
  isAuthenticated,
  upload.fields([{ name: 'avatar', maxCount: 1 }, { name: 'cover', maxCount: 1 }]),
  updateMyProfile
);
router.get('/profiles/me/saved', isAuthenticated, getMySavedPosts);
router.get('/profiles/:handleOrId', optionalAuth, getProfileByHandleOrId);
router.get('/profiles/:handleOrId/posts', optionalAuth, getProfilePosts);
router.get('/profiles/:handleOrId/followers', optionalAuth, getFollowers);
router.get('/profiles/:handleOrId/following', optionalAuth, getFollowing);

router.post('/follows/:userId', isAuthenticated, followUser);
router.delete('/follows/:userId', isAuthenticated, unfollowUser);

router.get('/blocks', isAuthenticated, getBlockedUsers);
router.post('/blocks/:userId', isAuthenticated, blockUser);
router.delete('/blocks/:userId', isAuthenticated, unblockUser);

// Posts & Interactions
router.post('/posts', isAuthenticated, createPost);
router.get('/posts/:id', optionalAuth, getPostById);
router.patch('/posts/:id', isAuthenticated, updatePost);
router.delete('/posts/:id', isAuthenticated, deletePost);

router.post('/posts/:id/like', isAuthenticated, toggleLikePost);
router.post('/posts/:id/save', isAuthenticated, toggleSavePost);
router.post('/posts/:id/share', optionalAuth, sharePost);

router.get('/posts/:id/comments', optionalAuth, getComments);
router.post('/posts/:id/comments', isAuthenticated, addComment);
router.delete('/comments/:commentId', isAuthenticated, deleteComment);
router.post('/comments/:commentId/like', isAuthenticated, toggleLikeComment);

module.exports = {
  DOMAIN: 'social',
  router,
  registerRoutes(app) {
    app.use('/api/social', router);
  },
};
