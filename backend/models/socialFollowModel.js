const mongoose = require('mongoose');

const socialFollowSchema = new mongoose.Schema(
  {
    follower: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    following: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

// Prevent duplicate follows and speed up Following/Followers queries
socialFollowSchema.index({ follower: 1, following: 1 }, { unique: true });
socialFollowSchema.index({ following: 1, createdAt: -1 });
socialFollowSchema.index({ follower: 1, createdAt: -1 });

module.exports = mongoose.model('SocialFollow', socialFollowSchema);
