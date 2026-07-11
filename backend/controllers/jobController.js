const asyncHandler = require("express-async-handler");
const Job = require("../models/jobModel");
const JobApplication = require("../models/jobApplicationModel");

// Note: Rate limiting will be applied at the router level for applyForJob

/**
 * Admin: Create a new job
 * Route: POST /api/jobs
 * Access: Private (Admin)
 */
const createJob = asyncHandler(async (req, res) => {
  const { title, description, requirements, campusLocation, jobType, category, status } = req.body;

  const job = await Job.create({
    title,
    description,
    requirements,
    campusLocation,
    jobType,
    category,
    status,
    createdBy: req.admin?._id
  });

  res.status(201).json({ success: true, job });
});

/**
 * Admin: Update a job
 * Route: PUT /api/jobs/:id
 * Access: Private (Admin)
 */
const updateJob = asyncHandler(async (req, res) => {
  const job = await Job.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  
  if (!job) {
    res.status(404);
    throw new Error("Job not found");
  }

  res.status(200).json({ success: true, job });
});

/**
 * Public & Admin: Get all jobs
 * Route: GET /api/jobs
 * Access: Public
 */
const getJobs = asyncHandler(async (req, res) => {
  // If public request, only show open jobs. If admin, show all.
  const filter = req.query.admin === 'true' ? {} : { status: 'Open' };
  
  const jobs = await Job.find(filter).sort("-createdAt");
  res.status(200).json({ success: true, jobs });
});

/**
 * Public: Get a single job
 * Route: GET /api/jobs/:id
 * Access: Public
 */
const getJobById = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) {
    res.status(404);
    throw new Error("Job not found");
  }
  res.status(200).json({ success: true, job });
});

/**
 * Public: Apply for a job
 * Route: POST /api/jobs/:id/apply
 * Access: Public
 */
const applyForJob = asyncHandler(async (req, res) => {
  const { applicantName, email, phone, shortAnswer, resumeUrl } = req.body;
  const jobId = req.params.id;

  const job = await Job.findOne({ _id: jobId, status: 'Open' });
  if (!job) {
    res.status(404);
    throw new Error("Job not found or is closed");
  }

  // Enforce unique application by email per job
  const existingApp = await JobApplication.findOne({ jobId, email: email.toLowerCase() });
  if (existingApp) {
    res.status(400);
    throw new Error("You have already applied for this position with this email address.");
  }

  const application = await JobApplication.create({
    jobId,
    applicantName,
    email,
    phone,
    shortAnswer,
    resumeUrl
  });

  res.status(201).json({ success: true, message: "Application submitted successfully", application });
});

/**
 * Admin: Get all applications for a job (or across all jobs)
 * Route: GET /api/jobs/applications
 * Access: Private (Admin)
 */
const getJobApplications = asyncHandler(async (req, res) => {
  const filter = req.query.jobId ? { jobId: req.query.jobId } : {};
  const applications = await JobApplication.find(filter).populate('jobId', 'title').sort("-createdAt");
  
  res.status(200).json({ success: true, applications });
});

/**
 * Admin: Update application status
 * Route: PUT /api/jobs/applications/:id
 * Access: Private (Admin)
 */
const updateApplicationStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const application = await JobApplication.findById(req.params.id).populate('jobId', 'title');
  
  if (!application) {
    res.status(404);
    throw new Error("Application not found");
  }

  application.status = status;
  await application.save();

  // Send email notification to applicant (placeholder for actual email service)
  // await sendEmail({ to: application.email, subject: `Update on your application for ${application.jobId.title}`, text: `Your status is now ${status}` });

  res.status(200).json({ success: true, application });
});

module.exports = {
  createJob,
  updateJob,
  getJobs,
  getJobById,
  applyForJob,
  getJobApplications,
  updateApplicationStatus
};
