const mongoose = require('mongoose');

const socialLikeSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    post: { type: mongoose.Schema.Types.ObjectId, ref: 'SocialPost', required: true, index: true },
  },
  { timestamps: true }
);

// Prevent duplicate likes on the same post by the same user
socialLikeSchema.index({ user: 1, post: 1 }, { unique: true });

module.exports = mongoose.model('SocialLike', socialLikeSchema);
