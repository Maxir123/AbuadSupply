const mongoose = require('mongoose');

const socialBlockSchema = new mongoose.Schema(
  {
    blocker: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    blocked: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

socialBlockSchema.index({ blocker: 1, blocked: 1 }, { unique: true });
socialBlockSchema.index({ blocked: 1 });

module.exports = mongoose.model('SocialBlock', socialBlockSchema);
