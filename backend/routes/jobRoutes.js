const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const {
  createJob,
  updateJob,
  getJobs,
  getJobById,
  applyForJob,
  getJobApplications,
  updateApplicationStatus
} = require('../controllers/jobController');
const { protect, protectAdmin } = require('../middlewares/authMiddleware');

// Rate limit for job applications (e.g., max 5 applications per hour per IP)
const applyLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5,
  message: { success: false, message: "Too many applications sent from this IP, please try again after an hour" }
});

// Public routes
router.get('/', getJobs);
router.get('/:id', getJobById);
router.post('/:id/apply', applyLimiter, applyForJob);

// Admin routes
router.get('/admin/applications', protect, protectAdmin, getJobApplications); // Must be before /:id to avoid matching :id = admin
router.put('/admin/applications/:id', protect, protectAdmin, updateApplicationStatus);
router.post('/', protect, protectAdmin, createJob);
router.put('/:id', protect, protectAdmin, updateJob);

module.exports = router;
