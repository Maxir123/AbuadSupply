const expressAsyncHandler = require('express-async-handler');
const Report = require('../models/reportModel');

// ── POST /api/reports ─────────────────────────────────────────────────────────
const submitReport = expressAsyncHandler(async (req, res) => {
  const { targetType, targetId, reason, description } = req.body;

  if (!targetType || !targetId || !reason) {
    return res.status(400).json({ message: 'targetType, targetId, and reason are required.' });
  }

  // Prevent duplicate pending reports from the same user
  const existing = await Report.findOne({
    reporterId: req.user._id,
    targetId,
    status: 'pending',
  });
  if (existing) {
    return res.status(409).json({ message: 'You already have a pending report for this item.' });
  }

  const report = await Report.create({
    reporterId: req.user._id,
    targetType,
    targetId,
    reason,
    description,
  });

  res.status(201).json({ success: true, report });
});

// ── GET /api/reports/my ───────────────────────────────────────────────────────
const getUserReports = expressAsyncHandler(async (req, res) => {
  const reports = await Report.find({ reporterId: req.user._id }).sort({ createdAt: -1 });
  res.status(200).json({ success: true, reports });
});

// ── GET /api/admin/reports ────────────────────────────────────────────────────
const adminGetAllReports = expressAsyncHandler(async (req, res) => {
  const { status, targetType, page = 1, limit = 20 } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (targetType) filter.targetType = targetType;

  const skip = (Number(page) - 1) * Number(limit);
  const [reports, total] = await Promise.all([
    Report.find(filter)
      .populate('reporterId', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit)),
    Report.countDocuments(filter),
  ]);

  res.status(200).json({ success: true, reports, total, page: Number(page), limit: Number(limit) });
});

// ── GET /api/admin/reports/:id ────────────────────────────────────────────────
const adminGetReportById = expressAsyncHandler(async (req, res) => {
  const report = await Report.findById(req.params.id).populate('reporterId', 'name email');
  if (!report) return res.status(404).json({ message: 'Report not found' });
  res.status(200).json({ success: true, report });
});

// ── PUT /api/admin/reports/:id ────────────────────────────────────────────────
const adminReviewReport = expressAsyncHandler(async (req, res) => {
  const { status, adminNote, actionTaken } = req.body;
  const allowedStatuses = ['reviewed', 'actioned', 'dismissed'];

  if (!status || !allowedStatuses.includes(status)) {
    return res.status(400).json({ message: `status must be one of: ${allowedStatuses.join(', ')}` });
  }

  const report = await Report.findByIdAndUpdate(
    req.params.id,
    {
      status,
      adminNote,
      actionTaken,
      reviewedBy: req.admin._id,
      reviewedAt: new Date(),
    },
    { new: true }
  );

  if (!report) return res.status(404).json({ message: 'Report not found' });
  res.status(200).json({ success: true, report });
});

module.exports = {
  submitReport,
  getUserReports,
  adminGetAllReports,
  adminGetReportById,
  adminReviewReport,
};
