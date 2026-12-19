const mongoose = require('mongoose');

const socialMediaItemSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['image', 'video'], required: true },
    url: { type: String, required: true },
    publicId: { type: String, default: '' },
    posterUrl: { type: String, default: '' },
    width: { type: Number },
    height: { type: Number },
    durationSeconds: { type: Number },
    bytes: { type: Number },
    format: { type: String },
  },
  { _id: false }
);

const socialPostSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    authorProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SocialProfile',
      required: true,
      index: true,
    },
    // Spec §14 discriminator: independent direct-sale & affiliate details live in
    // dedicated subdocuments/collections in Phases 4 & 5 so standard posts never require a product.
    postType: {
      type: String,
      enum: ['standard', 'review', 'direct_sale', 'affiliate', 'sponsored_ref'],
      default: 'standard',
      index: true,
    },
    caption: {
      type: String,
      default: '',
      trim: true,
      maxlength: 2200,
    },
    hashtags: [{ type: String, lowercase: true, trim: true }],
    mentions: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    media: {
      type: [socialMediaItemSchema],
      default: [],
      validate: {
        validator(arr) {
          return Array.isArray(arr) && arr.length <= 10;
        },
        message: 'A post can contain at most 10 media attachments',
      },
    },
    repostOf: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SocialPost',
      default: null,
      index: true,
    },
    visibility: {
      type: String,
      enum: ['public', 'followers'],
      default: 'public',
    },
    moderationStatus: {
      type: String,
      enum: ['approved', 'pending_review', 'flagged', 'removed'],
      default: 'approved',
      index: true,
    },
    moderationNote: { type: String, default: '' },
    likesCount: { type: Number, default: 0, min: 0 },
    commentsCount: { type: Number, default: 0, min: 0 },
    repostsCount: { type: Number, default: 0, min: 0 },
    savesCount: { type: Number, default: 0, min: 0 },
    sharesCount: { type: Number, default: 0, min: 0 },
    viewsCount: { type: Number, default: 0, min: 0 },
    engagementScore: { type: Number, default: 0 },
    isDeleted: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

socialPostSchema.index({ moderationStatus: 1, isDeleted: 1, visibility: 1, createdAt: -1 });
socialPostSchema.index({ moderationStatus: 1, isDeleted: 1, visibility: 1, engagementScore: -1, createdAt: -1 });
socialPostSchema.index({ author: 1, isDeleted: 1, createdAt: -1 });
socialPostSchema.index({ hashtags: 1, moderationStatus: 1, isDeleted: 1, createdAt: -1 });
socialPostSchema.index({ caption: 'text', hashtags: 'text' });

module.exports = mongoose.model('SocialPost', socialPostSchema);
