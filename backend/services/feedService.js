const mongoose = require('mongoose');
const SocialPost = require('../models/socialPostModel');
const SocialProfile = require('../models/socialProfileModel');
const SocialFollow = require('../models/socialFollowModel');
const SocialLike = require('../models/socialLikeModel');
const SocialSave = require('../models/socialSaveModel');
const SocialBlock = require('../models/socialBlockModel');

function encodeCursor(obj) {
  return Buffer.from(JSON.stringify(obj), 'utf8').toString('base64url');
}

function decodeCursor(raw) {
  if (!raw || typeof raw !== 'string') return null;
  try {
    return JSON.parse(Buffer.from(raw, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
}

async function getBlockedUserIdSet(viewerId) {
  if (!viewerId) return new Set();
  const blocks = await SocialBlock.find({
    $or: [{ blocker: viewerId }, { blocked: viewerId }],
  })
    .select('blocker blocked')
    .lean();

  const set = new Set();
  const me = String(viewerId);
  for (const b of blocks) {
    const blockerStr = String(b.blocker);
    const blockedStr = String(b.blocked);
    if (blockerStr === me) set.add(blockedStr);
    else if (blockedStr === me) set.add(blockerStr);
  }
  return set;
}

/**
 * Attaches viewer-specific state (`liked`, `saved`, `isFollowing`) in 3 parallel
 * batched queries instead of N+1 per-post DB lookups.
 */
async function enrichPostsForViewer(posts, viewerId) {
  if (!Array.isArray(posts) || posts.length === 0) return [];
  if (!viewerId) {
    return posts.map((p) => ({
      ...p,
      viewerState: { liked: false, saved: false, isFollowing: false },
    }));
  }

  const postIds = posts.map((p) => p._id);
  const authorIds = [...new Set(posts.map((p) => String(p.author?._id || p.author)).filter(Boolean))];

  const [likes, saves, follows] = await Promise.all([
    SocialLike.find({ user: viewerId, post: { $in: postIds } }).select('post').lean(),
    SocialSave.find({ user: viewerId, post: { $in: postIds } }).select('post').lean(),
    SocialFollow.find({ follower: viewerId, following: { $in: authorIds } }).select('following').lean(),
  ]);

  const likedSet = new Set(likes.map((l) => String(l.post)));
  const savedSet = new Set(saves.map((s) => String(s.post)));
  const followSet = new Set(follows.map((f) => String(f.following)));

  return posts.map((p) => ({
    ...p,
    viewerState: {
      liked: likedSet.has(String(p._id)),
      saved: savedSet.has(String(p._id)),
      isFollowing: followSet.has(String(p.author?._id || p.author)),
    },
  }));
}

/**
 * Feed v1: cursor-paginated `for_you`, `following`, or `hashtag` feeds.
 * Strictly separates organic posts & creator profiles without product-coupling.
 */
async function getFeed({ viewerId = null, tab = 'for_you', hashtag = '', cursor = null, limit = 15 } = {}) {
  const safeLimit = Math.min(30, Math.max(1, parseInt(limit, 10) || 15));
  const blockedSet = await getBlockedUserIdSet(viewerId);
  const blockedIds = Array.from(blockedSet).map((id) => new mongoose.Types.ObjectId(id));

  const query = {
    isDeleted: false,
    moderationStatus: 'approved',
  };

  if (hashtag) {
    query.hashtags = String(hashtag).replace(/^#/, '').toLowerCase().trim();
    query.visibility = 'public';
  }

  let followedIds = [];
  if (viewerId) {
    const followRows = await SocialFollow.find({ follower: viewerId }).select('following').lean();
    followedIds = followRows
      .map((f) => String(f.following))
      .filter((id) => !blockedSet.has(id))
      .map((id) => new mongoose.Types.ObjectId(id));
  }

  if (tab === 'following') {
    if (!viewerId) {
      return { posts: [], nextCursor: null, hasMore: false };
    }
    const followingScope = [...followedIds, new mongoose.Types.ObjectId(viewerId)];
    query.author = { $in: followingScope };
  } else {
    query.visibility = 'public';
    if (blockedIds.length > 0) {
      query.author = { $nin: blockedIds };
    }
  }

  const parsedCursor = decodeCursor(cursor);
  let sortSpec = { createdAt: -1, _id: -1 };

  if (tab === 'for_you' && !hashtag) {
    sortSpec = { engagementScore: -1, createdAt: -1, _id: -1 };
    if (parsedCursor && typeof parsedCursor.s === 'number' && parsedCursor.t && parsedCursor.id) {
      const cDate = new Date(parsedCursor.t);
      const cId = new mongoose.Types.ObjectId(parsedCursor.id);
      query.$or = [
        { engagementScore: { $lt: parsedCursor.s } },
        { engagementScore: parsedCursor.s, createdAt: { $lt: cDate } },
        { engagementScore: parsedCursor.s, createdAt: cDate, _id: { $lt: cId } },
      ];
    }
  } else if (parsedCursor && parsedCursor.t && parsedCursor.id) {
    const cDate = new Date(parsedCursor.t);
    const cId = new mongoose.Types.ObjectId(parsedCursor.id);
    query.$or = [
      { createdAt: { $lt: cDate } },
      { createdAt: cDate, _id: { $lt: cId } },
    ];
  }

  const rawPosts = await SocialPost.find(query)
    .sort(sortSpec)
    .limit(safeLimit + 1)
    .populate('authorProfile', 'user handle displayName avatarUrl isVerified verificationTier')
    .populate({
      path: 'repostOf',
      select: 'author authorProfile postType caption media hashtags createdAt isDeleted moderationStatus',
      populate: { path: 'authorProfile', select: 'user handle displayName avatarUrl isVerified' },
    })
    .lean();

  const hasMore = rawPosts.length > safeLimit;
  const pagePosts = hasMore ? rawPosts.slice(0, safeLimit) : rawPosts;
  const enriched = await enrichPostsForViewer(pagePosts, viewerId);

  const last = pagePosts[pagePosts.length - 1];
  const nextCursor =
    hasMore && last
      ? encodeCursor(
          tab === 'for_you' && !hashtag
            ? { s: last.engagementScore || 0, t: last.createdAt, id: String(last._id) }
            : { t: last.createdAt, id: String(last._id) }
        )
      : null;

  return { posts: enriched, nextCursor, hasMore };
}

/**
 * Aggregates active hashtags weighted by recent post volume + engagement.
 */
async function getTrendingHashtags({ limit = 10 } = {}) {
  const safeLimit = Math.min(25, Math.max(1, parseInt(limit, 10) || 10));
  const since = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);

  let rows = await SocialPost.aggregate([
    {
      $match: {
        isDeleted: false,
        moderationStatus: 'approved',
        visibility: 'public',
        createdAt: { $gte: since },
        'hashtags.0': { $exists: true },
      },
    },
    { $unwind: '$hashtags' },
    {
      $group: {
        _id: '$hashtags',
        postsCount: { $sum: 1 },
        totalScore: { $sum: { $add: ['$engagementScore', 1] } },
      },
    },
    { $sort: { totalScore: -1, postsCount: -1 } },
    { $limit: safeLimit },
    { $project: { _id: 0, tag: '$_id', postsCount: 1 } },
  ]);

  if (rows.length === 0) {
    rows = await SocialPost.aggregate([
      {
        $match: {
          isDeleted: false,
          moderationStatus: 'approved',
          visibility: 'public',
          'hashtags.0': { $exists: true },
        },
      },
      { $unwind: '$hashtags' },
      {
        $group: {
          _id: '$hashtags',
          postsCount: { $sum: 1 },
          totalScore: { $sum: { $add: ['$engagementScore', 1] } },
        },
      },
      { $sort: { totalScore: -1, postsCount: -1 } },
      { $limit: safeLimit },
      { $project: { _id: 0, tag: '$_id', postsCount: 1 } },
    ]);
  }

  return rows;
}

/**
 * Discovers active creator profiles for sidebar/discovery surfaces.
 */
async function getRecommendedCreators({ viewerId = null, limit = 6 } = {}) {
  const safeLimit = Math.min(20, Math.max(1, parseInt(limit, 10) || 6));
  const blockedSet = await getBlockedUserIdSet(viewerId);
  const excludeUsers = Array.from(blockedSet).map((id) => new mongoose.Types.ObjectId(id));
  if (viewerId) excludeUsers.push(new mongoose.Types.ObjectId(viewerId));

  const query = { status: 'active' };
  if (excludeUsers.length > 0) {
    query.user = { $nin: excludeUsers };
  }

  const profiles = await SocialProfile.find(query)
    .sort({ followersCount: -1, postsCount: -1, createdAt: -1 })
    .limit(safeLimit)
    .lean();

  if (!viewerId || profiles.length === 0) {
    return profiles.map((p) => ({ ...p, isFollowing: false }));
  }

  const follows = await SocialFollow.find({
    follower: viewerId,
    following: { $in: profiles.map((p) => p.user) },
  })
    .select('following')
    .lean();
  const followSet = new Set(follows.map((f) => String(f.following)));

  return profiles.map((p) => ({
    ...p,
    isFollowing: followSet.has(String(p.user)),
  }));
}

module.exports = {
  encodeCursor,
  decodeCursor,
  getBlockedUserIdSet,
  enrichPostsForViewer,
  getFeed,
  getTrendingHashtags,
  getRecommendedCreators,
};
