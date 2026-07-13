const asyncHandler = require('express-async-handler');
const cloudinary = require('../utils/cloudinary');
const Job = require('../models/jobModel');
const JobApplication = require('../models/jobApplicationModel');

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN: Create a new job posting
// POST /api/jobs
// ─────────────────────────────────────────────────────────────────────────────
const createJob = asyncHandler(async (req, res) => {
  const { title, description, requirements, location, type, department, salary, status } = req.body;

  if (!title || !description || !requirements || !location || !type || !department) {
    res.status(400);
    throw new Error('title, description, requirements, location, type, and department are required');
  }

  const job = await Job.create({
    title,
    description,
    requirements,
    location,
    type,
    department,
    salary: salary || '',
    status: status || 'draft',
    createdBy: req.admin?._id,
  });

  res.status(201).json({ success: true, job });
});

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN: Update a job posting
// PUT /api/jobs/:id
// ─────────────────────────────────────────────────────────────────────────────
const updateJob = asyncHandler(async (req, res) => {
  const job = await Job.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });

  if (!job) {
    res.status(404);
    throw new Error('Job not found');
  }

  res.status(200).json({ success: true, job });
});

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN: Delete a job posting
// DELETE /api/jobs/:id
// ─────────────────────────────────────────────────────────────────────────────
const deleteJob = asyncHandler(async (req, res) => {
  const job = await Job.findByIdAndDelete(req.params.id);

  if (!job) {
    res.status(404);
    throw new Error('Job not found');
  }

  res.status(200).json({ success: true, message: 'Job deleted successfully' });
});

// ─────────────────────────────────────────────────────────────────────────────
// PUBLIC: Get all active jobs (users see active only; admins see all)
// GET /api/jobs
// ─────────────────────────────────────────────────────────────────────────────
const getJobs = asyncHandler(async (req, res) => {
  const isAdminRequest = req.query.admin === 'true';
  const filter = isAdminRequest ? {} : { status: 'active' };

  const jobs = await Job.find(filter).sort('-createdAt');

  // If admin, also return application counts per job
  if (isAdminRequest) {
    const jobIds = jobs.map((j) => j._id);
    const counts = await JobApplication.aggregate([
      { $match: { jobId: { $in: jobIds } } },
      { $group: { _id: '$jobId', count: { $sum: 1 } } },
    ]);
    const countMap = {};
    counts.forEach((c) => { countMap[c._id.toString()] = c.count; });

    const jobsWithCounts = jobs.map((j) => ({
      ...j.toObject(),
      applicationCount: countMap[j._id.toString()] || 0,
    }));
    return res.status(200).json({ success: true, jobs: jobsWithCounts });
  }

  res.status(200).json({ success: true, jobs });
});

// ─────────────────────────────────────────────────────────────────────────────
// PUBLIC: Get a single job by ID
// GET /api/jobs/:id
// ─────────────────────────────────────────────────────────────────────────────
const getJobById = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) {
    res.status(404);
    throw new Error('Job not found');
  }
  res.status(200).json({ success: true, job });
});

// ─────────────────────────────────────────────────────────────────────────────
// USER (authenticated): Apply for a job
// POST /api/jobs/:id/apply
// ─────────────────────────────────────────────────────────────────────────────
const applyForJob = asyncHandler(async (req, res) => {
  const jobId = req.params.id;
  const applicantId = req.user._id;

  const job = await Job.findOne({ _id: jobId, status: 'active' });
  if (!job) {
    res.status(404);
    throw new Error('Job not found or is not accepting applications');
  }

  // Duplicate prevention: one application per user per job
  const existing = await JobApplication.findOne({ jobId, applicantId });
  if (existing) {
    res.status(400);
    throw new Error('You have already applied for this position.');
  }

  const { coverNote, phone } = req.body;

  // Handle resume file upload to Cloudinary
  let resumeUrl = null;
  if (req.file) {
    const uploadPromise = new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder: 'resumes', resource_type: 'raw' },
        (error, result) => {
          if (error) reject(error);
          else resolve(result);
        }
      );
      stream.end(req.file.buffer);
    });
    const uploadResult = await uploadPromise;
    resumeUrl = uploadResult.secure_url;
  } else if (req.body.resumeUrl) {
    resumeUrl = req.body.resumeUrl;
  }

  const application = await JobApplication.create({
    jobId,
    applicantId,
    applicantName: req.user.name,
    email: req.user.email,
    phone: phone || req.user.phoneNumber || '',
    resumeUrl,
    coverNote: coverNote || '',
    status: 'submitted',
  });

  res.status(201).json({
    success: true,
    message: 'Application submitted successfully',
    application,
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN: Get applications for a specific job (or all jobs)
// GET /api/jobs/admin/applications?jobId=...
// ─────────────────────────────────────────────────────────────────────────────
const getJobApplications = asyncHandler(async (req, res) => {
  const filter = req.query.jobId ? { jobId: req.query.jobId } : {};

  const applications = await JobApplication.find(filter)
    .populate('jobId', 'title department location type status')
    .populate('applicantId', 'name email avatar')
    .sort('-createdAt');

  res.status(200).json({ success: true, applications });
});

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN: Update application status
// PUT /api/jobs/admin/applications/:id
// ─────────────────────────────────────────────────────────────────────────────
const updateApplicationStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const validStatuses = ['submitted', 'reviewing', 'shortlisted', 'rejected'];

  if (!validStatuses.includes(status)) {
    res.status(400);
    throw new Error(`status must be one of: ${validStatuses.join(', ')}`);
  }

  const application = await JobApplication.findById(req.params.id).populate('jobId', 'title');
  if (!application) {
    res.status(404);
    throw new Error('Application not found');
  }

  application.status = status;
  await application.save();

  res.status(200).json({ success: true, application });
});

module.exports = {
  createJob,
  updateJob,
  deleteJob,
  getJobs,
  getJobById,
  applyForJob,
  getJobApplications,
  updateApplicationStatus,
};
