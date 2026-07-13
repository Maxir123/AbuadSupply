const mongoose = require('mongoose');

const jobApplicationSchema = new mongoose.Schema(
  {
    jobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: true,
    },
    // Reference to registered user (login required to apply)
    applicantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    // Snapshot of user info at time of application (for admin readability)
    applicantName: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      default: '',
    },
    // Cloudinary URL for the uploaded CV/Resume
    resumeUrl: {
      type: String,
      default: null,
    },
    // Optional cover note / short answer
    coverNote: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['submitted', 'reviewing', 'shortlisted', 'rejected'],
      default: 'submitted',
    },
  },
  { timestamps: true }
);

// Prevent duplicate applications: one user per job
jobApplicationSchema.index({ jobId: 1, applicantId: 1 }, { unique: true });

module.exports = mongoose.model('JobApplication', jobApplicationSchema);
