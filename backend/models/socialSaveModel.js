const mongoose = require('mongoose');

const socialSaveSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    post: { type: mongoose.Schema.Types.ObjectId, ref: 'SocialPost', required: true, index: true },
  },
  { timestamps: true }
);

// Prevent duplicate post saves; optimize Saved Posts profile tab pagination
socialSaveSchema.index({ user: 1, post: 1 }, { unique: true });
socialSaveSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('SocialSave', socialSaveSchema);
