const mongoose = require('mongoose');

const HANDLE_REGEX = /^[a-z0-9_]{3,30}$/;

const socialProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    handle: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [HANDLE_REGEX, 'Handle must be 3-30 lowercase alphanumeric or underscore characters'],
    },
    displayName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },
    bio: {
      type: String,
      default: '',
      trim: true,
      maxlength: 280,
    },
    avatarUrl: {
      type: String,
      default: '',
    },
    coverUrl: {
      type: String,
      default: '',
    },
    location: {
      city: { type: String, trim: true, maxlength: 60, default: '' },
      state: { type: String, trim: true, maxlength: 60, default: '' },
    },
    interests: [{ type: String, trim: true, lowercase: true, maxlength: 32 }],
    isVerified: { type: Boolean, default: false },
    verificationTier: {
      type: String,
      enum: ['none', 'creator', 'official', 'merchant'],
      default: 'none',
    },
    followersCount: { type: Number, default: 0, min: 0 },
    followingCount: { type: Number, default: 0, min: 0 },
    postsCount: { type: Number, default: 0, min: 0 },
    likesReceivedCount: { type: Number, default: 0, min: 0 },
    status: {
      type: String,
      enum: ['active', 'restricted', 'suspended'],
      default: 'active',
      index: true,
    },
  },
  { timestamps: true }
);

socialProfileSchema.index({ handle: 'text', displayName: 'text', bio: 'text' });
socialProfileSchema.index({ status: 1, followersCount: -1, postsCount: -1 });

function buildCandidateHandle(userDoc, attempt = 0) {
  const emailLocal = String(userDoc?.email || '').split('@')[0];
  const raw = String(userDoc?.name || emailLocal || 'member')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');

  const base = (raw.length >= 3 ? raw : `user_${raw || 'member'}`).slice(0, 22);
  if (attempt === 0) return base;
  const suffix = String(userDoc?._id || Date.now()).slice(-4) + (attempt > 1 ? String(attempt) : '');
  return `${base.slice(0, Math.max(3, 29 - suffix.length))}_${suffix}`;
}

/**
 * Lazily provisions or retrieves the unique SocialProfile for a User.
 * Safe against concurrent creation races.
 */
socialProfileSchema.statics.ensureForUser = async function ensureForUser(userDoc) {
  if (!userDoc || !userDoc._id) {
    throw new Error('Valid User document is required for SocialProfile');
  }

  let profile = await this.findOne({ user: userDoc._id });
  if (profile) return profile;

  const displayName =
    String(userDoc.name || String(userDoc.email || '').split('@')[0] || 'AbuadSupply Member')
      .trim()
      .slice(0, 60) || 'Member';
  const avatarUrl = userDoc.avatar?.url || '';

  for (let attempt = 0; attempt < 5; attempt++) {
    const handle = buildCandidateHandle(userDoc, attempt);
    try {
      profile = await this.create({
        user: userDoc._id,
        handle,
        displayName,
        avatarUrl,
      });
      return profile;
    } catch (err) {
      if (err.code === 11000) {
        const existingByUser = await this.findOne({ user: userDoc._id });
        if (existingByUser) return existingByUser;
        continue;
      }
      throw err;
    }
  }

  throw new Error('Failed to allocate unique social handle');
};

module.exports = mongoose.model('SocialProfile', socialProfileSchema);
module.exports.HANDLE_REGEX = HANDLE_REGEX;
