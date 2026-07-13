const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const multer = require('multer');
const {
  createJob,
  updateJob,
  deleteJob,
  getJobs,
  getJobById,
  applyForJob,
  getJobApplications,
  updateApplicationStatus,
} = require('../controllers/jobController');
const { isAuthenticated, isAdmin } = require('../middleware/authMiddleware');

// In-memory storage for resume uploads (passed to Cloudinary in the controller)
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } }); // 10 MB max

// Rate limiter: max 5 applications per IP per hour
const applyLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  message: { success: false, message: 'Too many applications from this IP, please try again after an hour' },
});

// ── Public routes ─────────────────────────────────────────────────────────────
router.get('/', getJobs);
router.get('/:id', getJobById);

// ── Admin-only routes (must come before /:id to avoid collision) ──────────────
router.get('/admin/applications', isAdmin, getJobApplications);
router.put('/admin/applications/:id', isAdmin, updateApplicationStatus);
router.post('/', isAdmin, createJob);
router.put('/:id', isAdmin, updateJob);
router.delete('/:id', isAdmin, deleteJob);

// ── Authenticated user routes ─────────────────────────────────────────────────
// Supports both file upload (multipart) and JSON body with resumeUrl
router.post('/:id/apply', applyLimiter, isAuthenticated, upload.single('resume'), applyForJob);

module.exports = router;
