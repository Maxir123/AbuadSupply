const express = require('express');
const router = express.Router();
const { isAuthenticated, isAdmin } = require('../middleware/authMiddleware');
const { submitReport, getUserReports, adminGetAllReports, adminGetReportById, adminReviewReport } = require('../controllers/reportController');

router.post('/', isAuthenticated, submitReport);
router.get('/my', isAuthenticated, getUserReports);

module.exports = router;
