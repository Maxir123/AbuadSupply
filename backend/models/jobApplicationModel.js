const mongoose = require('mongoose');

const jobApplicationSchema = new mongoose.Schema({
  jobId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Job',
    required: true
  },
  applicantName: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true,
    lowercase: true,
    trim: true
  },
  phone: {
    type: String,
    required: true
  },
  shortAnswer: {
    type: String,
    required: true
  },
  resumeUrl: {
    type: String, // Optional URL to Cloudinary or similar
    default: null
  },
  status: {
    type: String,
    enum: ['Under Review', 'Accepted', 'Rejected'],
    default: 'Under Review'
  }
}, { timestamps: true });

// Enforce unique application per email per job
jobApplicationSchema.index({ jobId: 1, email: 1 }, { unique: true });

module.exports = mongoose.model('JobApplication', jobApplicationSchema);
