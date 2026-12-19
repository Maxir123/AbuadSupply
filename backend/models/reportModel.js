const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema({
  reporterId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  targetType: {
    type: String,
    enum: ['product', 'vendor', 'user', 'post', 'comment', 'ad'],
    required: true,
  },
  targetId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
  reason: {
    type: String,
    required: true,
    enum: ['counterfeit', 'inappropriate', 'spam', 'scam', 'offensive', 'wrong_info', 'poor_quality', 'other'],
  },
  description: { type: String, trim: true },
  status: {
    type: String,
    enum: ['pending', 'reviewed', 'actioned', 'dismissed'],
    default: 'pending',
    index: true,
  },
  adminNote: { type: String },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
  reviewedAt: { type: Date },
  actionTaken: { type: String },
}, { timestamps: true });

reportSchema.index({ reporterId: 1, targetId: 1 });
reportSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('Report', reportSchema);
