const mongoose = require('mongoose');

const socialCommentLikeSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    comment: { type: mongoose.Schema.Types.ObjectId, ref: 'SocialComment', required: true, index: true },
  },
  { timestamps: true }
);

socialCommentLikeSchema.index({ user: 1, comment: 1 }, { unique: true });

module.exports = mongoose.model('SocialCommentLike', socialCommentLikeSchema);
