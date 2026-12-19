const expressAsyncHandler = require('express-async-handler');
const mongoose = require('mongoose');
const SocialProfile = require('../models/socialProfileModel');
const { HANDLE_REGEX } = require('../models/socialProfileModel');
const SocialPost = require('../models/socialPostModel');
const SocialFollow = require('../models/socialFollowModel');
const SocialSave = require('../models/socialSaveModel');
const SocialBlock = require('../models/socialBlockModel');
const User = require('../models/userModel');
const { createUserNotification } = require('./userNotificationController');
const uploadImages = require('../utils/uploadImages');
const { isAllowedCloudinaryUrl } = require('../services/socialMediaService');
const {
  encodeCursor,
  decodeCursor,
  getBlockedUserIdSet,
  enrichPostsForViewer,
} = require('../services/feedService');

async function resolveProfile(handleOrId) {
  const raw = String(handleOrId || '').trim();
  if (!raw) return null;

  if (mongoose.isValidObjectId(raw)) {
    let profile = await SocialProfile.findOne({ $or: [{ _id: raw }, { user: raw }] });
    if (profile) return profile;
    const userDoc = await User.findOne({ _id: raw, isDeleted: { $ne: true } });
    if (userDoc) {
      return SocialProfile.ensureForUser(userDoc);
    }
    return null;
  }

  return SocialProfile.findOne({ handle: raw.replace(/^@/, '').toLowerCase() });
}

// GET /api/social/profiles/me
const getMyProfile = expressAsyncHandler(async (req, res) => {
  const profile = await SocialProfile.ensureForUser(req.user);
  res.status(200).json({ success: true, profile });
});

// PUT /api/social/profiles/me
const updateMyProfile = expressAsyncHandler(async (req, res) => {
  const profile = await SocialProfile.ensureForUser(req.user);
  const { displayName, handle, bio, city, state, interests, avatarUrl, coverUrl } = req.body;

  if (handle !== undefined) {
    const cleanHandle = String(handle).replace(/^@/, '').toLowerCase().trim();
    if (!HANDLE_REGEX.test(cleanHandle)) {
      return res.status(400).json({
        success: false,
        message: 'Handle must be 3-30 lowercase letters, numbers, or underscores.',
      });
    }
    if (cleanHandle !== profile.handle) {
      const taken = await SocialProfile.exists({ handle: cleanHandle, _id: { $ne: profile._id } });
      if (taken) {
        return res.status(409).json({ success: false, message: 'That @handle is already taken.' });
      }
      profile.handle = cleanHandle;
    }
  }

  if (displayName !== undefined) {
    const trimmed = String(displayName).trim();
    if (trimmed.length < 2 || trimmed.length > 60) {
      return res.status(400).json({ success: false, message: 'Display name must be 2-60 characters.' });
    }
    profile.displayName = trimmed;
  }

  if (bio !== undefined) {
    profile.bio = String(bio).trim().slice(0, 280);
  }

  if (city !== undefined || state !== undefined) {
    profile.location = {
      city: city !== undefined ? String(city).trim().slice(0, 60) : profile.location?.city || '',
      state: state !== undefined ? String(state).trim().slice(0, 60) : profile.location?.state || '',
    };
  }

  if (interests !== undefined) {
    const rawList = Array.isArray(interests)
      ? interests
      : typeof interests === 'string'
        ? interests.split(',')
        : [];
    profile.interests = [...new Set(rawList.map((s) => String(s).trim().toLowerCase()).filter(Boolean))].slice(0, 10);
  }

  if (req.files?.avatar?.[0]) {
    const uploaded = await uploadImages([req.files.avatar[0]]);
    if (uploaded[0]?.url) profile.avatarUrl = uploaded[0].url;
  } else if (avatarUrl && isAllowedCloudinaryUrl(avatarUrl)) {
    profile.avatarUrl = avatarUrl;
  }

  if (req.files?.cover?.[0]) {
    const uploaded = await uploadImages([req.files.cover[0]]);
    if (uploaded[0]?.url) profile.coverUrl = uploaded[0].url;
  } else if (coverUrl && isAllowedCloudinaryUrl(coverUrl)) {
    profile.coverUrl = coverUrl;
  }

  await profile.save();
  res.status(200).json({ success: true, profile });
});

// GET /api/social/profiles/:handleOrId
const getProfileByHandleOrId = expressAsyncHandler(async (req, res) => {
  const profile = await resolveProfile(req.params.handleOrId);
  if (!profile) {
    return res.status(404).json({ success: false, message: 'Creator profile not found' });
  }

  const viewerId = req.user?._id ? String(req.user._id) : null;
  const targetUserId = String(profile.user);
  const isOwnProfile = viewerId === targetUserId;

  let isFollowing = false;
  let isBlocked = false;

  if (viewerId && !isOwnProfile) {
    const [followDoc, blockDoc] = await Promise.all([
      SocialFollow.exists({ follower: viewerId, following: targetUserId }),
      SocialBlock.findOne({
        $or: [
          { blocker: viewerId, blocked: targetUserId },
          { blocker: targetUserId, blocked: viewerId },
        ],
      }).lean(),
    ]);
    isFollowing = Boolean(followDoc);
    if (blockDoc) {
      isBlocked = true;
      if (String(blockDoc.blocker) === targetUserId) {
        return res.status(404).json({ success: false, message: 'Creator profile unavailable' });
      }
    }
  }

  res.status(200).json({
    success: true,
    profile,
    viewerState: { isOwnProfile, isFollowing, isBlocked },
  });
});

// GET /api/social/profiles/:handleOrId/posts
const getProfilePosts = expressAsyncHandler(async (req, res) => {
  const profile = await resolveProfile(req.params.handleOrId);
  if (!profile) {
    return res.status(404).json({ success: false, message: 'Creator profile not found' });
  }

  const viewerId = req.user?._id || null;
  const blockedSet = await getBlockedUserIdSet(viewerId);
  if (blockedSet.has(String(profile.user))) {
    return res.status(200).json({ success: true, posts: [], nextCursor: null, hasMore: false });
  }

  const { filter = 'all', cursor = null, limit = 15 } = req.query;
  const safeLimit = Math.min(30, Math.max(1, parseInt(limit, 10) || 15));

  const query = {
    author: profile.user,
    isDeleted: false,
    moderationStatus: 'approved',
  };

  if (String(viewerId) !== String(profile.user)) {
    const followsOwner = viewerId
      ? await SocialFollow.exists({ follower: viewerId, following: profile.user })
      : false;
    if (!followsOwner) query.visibility = 'public';
  }

  if (filter === 'videos') {
    query['media.type'] = 'video';
  } else if (filter === 'media') {
    query['media.0'] = { $exists: true };
  }

  const parsedCursor = decodeCursor(cursor);
  if (parsedCursor?.t && parsedCursor?.id) {
    const cDate = new Date(parsedCursor.t);
    const cId = new mongoose.Types.ObjectId(parsedCursor.id);
    query.$or = [
      { createdAt: { $lt: cDate } },
      { createdAt: cDate, _id: { $lt: cId } },
    ];
  }

  const raw = await SocialPost.find(query)
    .sort({ createdAt: -1, _id: -1 })
    .limit(safeLimit + 1)
    .populate('authorProfile', 'user handle displayName avatarUrl isVerified verificationTier')
    .populate({
      path: 'repostOf',
      select: 'author authorProfile postType caption media hashtags createdAt isDeleted moderationStatus',
      populate: { path: 'authorProfile', select: 'user handle displayName avatarUrl isVerified' },
    })
    .lean();

  const hasMore = raw.length > safeLimit;
  const pagePosts = hasMore ? raw.slice(0, safeLimit) : raw;
  const posts = await enrichPostsForViewer(pagePosts, viewerId);
  const last = pagePosts[pagePosts.length - 1];

  res.status(200).json({
    success: true,
    posts,
    hasMore,
    nextCursor: hasMore && last ? encodeCursor({ t: last.createdAt, id: String(last._id) }) : null,
  });
});

// GET /api/social/profiles/me/saved
const getMySavedPosts = expressAsyncHandler(async (req, res) => {
  const { page = 1, limit = 15 } = req.query;
  const safeLimit = Math.min(30, Math.max(1, parseInt(limit, 10) || 15));
  const safePage = Math.max(1, parseInt(page, 10) || 1);

  const saves = await SocialSave.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .skip((safePage - 1) * safeLimit)
    .limit(safeLimit + 1)
    .select('post')
    .lean();

  const hasMore = saves.length > safeLimit;
  const slice = hasMore ? saves.slice(0, safeLimit) : saves;
  const postIds = slice.map((s) => s.post);

  const blockedSet = await getBlockedUserIdSet(req.user._id);
  const postsRaw = await SocialPost.find({
    _id: { $in: postIds },
    isDeleted: false,
    moderationStatus: 'approved',
  })
    .populate('authorProfile', 'user handle displayName avatarUrl isVerified verificationTier')
    .lean();

  const byId = new Map(
    postsRaw
      .filter((p) => !blockedSet.has(String(p.author)))
      .map((p) => [String(p._id), p])
  );
  const ordered = postIds.map((id) => byId.get(String(id))).filter(Boolean);
  const posts = await enrichPostsForViewer(ordered, req.user._id);

  res.status(200).json({ success: true, posts, hasMore, page: safePage });
});

// GET /api/social/profiles/:handleOrId/followers
const getFollowers = expressAsyncHandler(async (req, res) => {
  const profile = await resolveProfile(req.params.handleOrId);
  if (!profile) return res.status(404).json({ success: false, message: 'Creator profile not found' });

  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);

  const rows = await SocialFollow.find({ following: profile.user })
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .select('follower')
    .lean();

  const userIds = rows.map((r) => r.follower);
  const profiles = await SocialProfile.find({ user: { $in: userIds }, status: 'active' })
    .select('user handle displayName avatarUrl bio isVerified verificationTier followersCount')
    .lean();

  res.status(200).json({ success: true, users: profiles, page });
});

// GET /api/social/profiles/:handleOrId/following
const getFollowing = expressAsyncHandler(async (req, res) => {
  const profile = await resolveProfile(req.params.handleOrId);
  if (!profile) return res.status(404).json({ success: false, message: 'Creator profile not found' });

  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);

  const rows = await SocialFollow.find({ follower: profile.user })
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .select('following')
    .lean();

  const userIds = rows.map((r) => r.following);
  const profiles = await SocialProfile.find({ user: { $in: userIds }, status: 'active' })
    .select('user handle displayName avatarUrl bio isVerified verificationTier followersCount')
    .lean();

  res.status(200).json({ success: true, users: profiles, page });
});

// POST /api/social/follows/:userId (idempotent follow; prevents self-follow and duplicates)
const followUser = expressAsyncHandler(async (req, res) => {
  const targetUserId = req.params.userId;
  const followerId = req.user._id;

  if (!mongoose.isValidObjectId(targetUserId)) {
    return res.status(400).json({ success: false, message: 'Invalid user ID' });
  }
  if (String(targetUserId) === String(followerId)) {
    return res.status(400).json({ success: false, message: 'You cannot follow yourself' });
  }

  const [targetUser, blocked] = await Promise.all([
    User.findOne({ _id: targetUserId, isBlocked: { $ne: true }, isDeleted: { $ne: true } }),
    SocialBlock.exists({
      $or: [
        { blocker: followerId, blocked: targetUserId },
        { blocker: targetUserId, blocked: followerId },
      ],
    }),
  ]);

  if (!targetUser) {
    return res.status(404).json({ success: false, message: 'User not found' });
  }
  if (blocked) {
    return res.status(403).json({ success: false, message: 'Unable to follow this account due to block settings' });
  }

  const [myProfile, targetProfile] = await Promise.all([
    SocialProfile.ensureForUser(req.user),
    SocialProfile.ensureForUser(targetUser),
  ]);

  let newlyFollowed = false;
  try {
    await SocialFollow.create({ follower: followerId, following: targetUserId });
    newlyFollowed = true;
  } catch (err) {
    if (err.code !== 11000) throw err;
  }

  if (newlyFollowed) {
    await Promise.all([
      SocialProfile.updateOne({ user: followerId }, { $inc: { followingCount: 1 } }),
      SocialProfile.updateOne({ user: targetUserId }, { $inc: { followersCount: 1 } }),
    ]);

    await createUserNotification(
      targetUserId,
      'social_follow',
      `${myProfile.displayName} (@${myProfile.handle}) started following you.`,
      followerId,
      'user'
    );
  }

  const updatedTarget = await SocialProfile.findOne({ user: targetUserId })
    .select('followersCount')
    .lean();

  res.status(200).json({
    success: true,
    following: true,
    followersCount: updatedTarget?.followersCount ?? targetProfile.followersCount + (newlyFollowed ? 1 : 0),
  });
});

// DELETE /api/social/follows/:userId (idempotent unfollow)
const unfollowUser = expressAsyncHandler(async (req, res) => {
  const targetUserId = req.params.userId;
  const followerId = req.user._id;

  if (!mongoose.isValidObjectId(targetUserId)) {
    return res.status(400).json({ success: false, message: 'Invalid user ID' });
  }

  const deleted = await SocialFollow.findOneAndDelete({
    follower: followerId,
    following: targetUserId,
  });

  if (deleted) {
    await Promise.all([
      SocialProfile.updateOne({ user: followerId, followingCount: { $gt: 0 } }, { $inc: { followingCount: -1 } }),
      SocialProfile.updateOne({ user: targetUserId, followersCount: { $gt: 0 } }, { $inc: { followersCount: -1 } }),
    ]);
  }

  const updatedTarget = await SocialProfile.findOne({ user: targetUserId })
    .select('followersCount')
    .lean();

  res.status(200).json({
    success: true,
    following: false,
    followersCount: updatedTarget?.followersCount ?? 0,
  });
});

// POST /api/social/blocks/:userId
const blockUser = expressAsyncHandler(async (req, res) => {
  const targetUserId = req.params.userId;
  const blockerId = req.user._id;

  if (!mongoose.isValidObjectId(targetUserId)) {
    return res.status(400).json({ success: false, message: 'Invalid user ID' });
  }
  if (String(targetUserId) === String(blockerId)) {
    return res.status(400).json({ success: false, message: 'You cannot block yourself' });
  }

  try {
    await SocialBlock.create({ blocker: blockerId, blocked: targetUserId });
  } catch (err) {
    if (err.code !== 11000) throw err;
  }

  // Sever follows cleanly in both directions without risking negative counters
  const [abFollow, baFollow] = await Promise.all([
    SocialFollow.findOneAndDelete({ follower: blockerId, following: targetUserId }),
    SocialFollow.findOneAndDelete({ follower: targetUserId, following: blockerId }),
  ]);

  if (abFollow) {
    await Promise.all([
      SocialProfile.updateOne({ user: blockerId, followingCount: { $gt: 0 } }, { $inc: { followingCount: -1 } }),
      SocialProfile.updateOne({ user: targetUserId, followersCount: { $gt: 0 } }, { $inc: { followersCount: -1 } }),
    ]);
  }
  if (baFollow) {
    await Promise.all([
      SocialProfile.updateOne({ user: targetUserId, followingCount: { $gt: 0 } }, { $inc: { followingCount: -1 } }),
      SocialProfile.updateOne({ user: blockerId, followersCount: { $gt: 0 } }, { $inc: { followersCount: -1 } }),
    ]);
  }

  res.status(200).json({ success: true, blocked: true });
});

// DELETE /api/social/blocks/:userId
const unblockUser = expressAsyncHandler(async (req, res) => {
  const targetUserId = req.params.userId;
  if (!mongoose.isValidObjectId(targetUserId)) {
    return res.status(400).json({ success: false, message: 'Invalid user ID' });
  }
  await SocialBlock.findOneAndDelete({ blocker: req.user._id, blocked: targetUserId });
  res.status(200).json({ success: true, blocked: false });
});

// GET /api/social/blocks
const getBlockedUsers = expressAsyncHandler(async (req, res) => {
  const rows = await SocialBlock.find({ blocker: req.user._id }).select('blocked').lean();
  const ids = rows.map((r) => r.blocked);
  const profiles = await SocialProfile.find({ user: { $in: ids } })
    .select('user handle displayName avatarUrl')
    .lean();
  res.status(200).json({ success: true, blockedUsers: profiles });
});

module.exports = {
  getMyProfile,
  updateMyProfile,
  getProfileByHandleOrId,
  getProfilePosts,
  getMySavedPosts,
  getFollowers,
  getFollowing,
  followUser,
  unfollowUser,
  blockUser,
  unblockUser,
  getBlockedUsers,
};
