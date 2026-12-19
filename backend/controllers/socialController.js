const expressAsyncHandler = require('express-async-handler');
const mongoose = require('mongoose');
const SocialPost = require('../models/socialPostModel');
const SocialProfile = require('../models/socialProfileModel');
const SocialComment = require('../models/socialCommentModel');
const SocialLike = require('../models/socialLikeModel');
const SocialCommentLike = require('../models/socialCommentLikeModel');
const SocialSave = require('../models/socialSaveModel');
const SocialFollow = require('../models/socialFollowModel');
const SocialBlock = require('../models/socialBlockModel');
const { escapeRegex } = require('../core/validate');
const { createUserNotification } = require('./userNotificationController');
const uploadImages = require('../utils/uploadImages');
const {
  generateSignedUploadParams,
  validateSocialMediaArray,
} = require('../services/socialMediaService');
const {
  getFeed,
  getTrendingHashtags,
  getRecommendedCreators,
  getBlockedUserIdSet,
  enrichPostsForViewer,
} = require('../services/feedService');

function extractHashtags(text = '') {
  const matches = String(text).match(/#([a-zA-Z0-9_]{2,40})/g) || [];
  return [...new Set(matches.map((m) => m.slice(1).toLowerCase()))].slice(0, 15);
}

async function resolveMentions(text = '', excludeUserId = null) {
  const matches = String(text).match(/@([a-zA-Z0-9_]{3,30})/g) || [];
  const handles = [...new Set(matches.map((m) => m.slice(1).toLowerCase()))].slice(0, 10);
  if (handles.length === 0) return [];
  const profiles = await SocialProfile.find({ handle: { $in: handles }, status: 'active' })
    .select('user')
    .lean();
  const excluded = excludeUserId ? String(excludeUserId) : null;
  return profiles
    .map((p) => p.user)
    .filter((uid) => !excluded || String(uid) !== excluded);
}

// POST /api/social/media/signature
const getMediaUploadSignature = expressAsyncHandler(async (req, res) => {
  const resourceType = req.body?.resourceType || req.query?.resourceType || 'image';
  const payload = generateSignedUploadParams({
    userId: String(req.user._id),
    resourceType,
  });
  res.status(200).json({ success: true, ...payload });
});

// POST /api/social/media/upload (server-assisted fallback for multi-image upload)
const uploadPostMediaFallback = expressAsyncHandler(async (req, res) => {
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ success: false, message: 'At least one image file is required' });
  }
  const uploaded = await uploadImages(req.files);
  res.status(200).json({
    success: true,
    media: uploaded.map((img) => ({
      type: 'image',
      url: img.url,
      publicId: img.public_id,
    })),
  });
});

// GET /api/social/feed
const getSocialFeed = expressAsyncHandler(async (req, res) => {
  const { tab = 'for_you', hashtag = '', cursor = null, limit = 15 } = req.query;
  const result = await getFeed({
    viewerId: req.user?._id || null,
    tab: tab === 'following' ? 'following' : 'for_you',
    hashtag,
    cursor,
    limit,
  });
  res.status(200).json({ success: true, ...result });
});

// GET /api/social/discovery
const getDiscoveryWidgets = expressAsyncHandler(async (req, res) => {
  const [trendingHashtags, recommendedCreators] = await Promise.all([
    getTrendingHashtags({ limit: 10 }),
    getRecommendedCreators({ viewerId: req.user?._id || null, limit: 6 }),
  ]);
  res.status(200).json({ success: true, trendingHashtags, recommendedCreators });
});

// GET /api/social/search
const searchSocial = expressAsyncHandler(async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) {
    return res.status(200).json({ success: true, profiles: [], posts: [] });
  }

  const viewerId = req.user?._id || null;
  const blockedSet = await getBlockedUserIdSet(viewerId);
  const blockedIds = Array.from(blockedSet).map((id) => new mongoose.Types.ObjectId(id));
  const safePattern = new RegExp(escapeRegex(q), 'i');

  const profileQuery = {
    status: 'active',
    $or: [{ handle: safePattern }, { displayName: safePattern }, { bio: safePattern }],
  };
  if (blockedIds.length > 0) profileQuery.user = { $nin: blockedIds };

  const postQuery = {
    isDeleted: false,
    moderationStatus: 'approved',
    visibility: 'public',
    $or: [{ caption: safePattern }, { hashtags: safePattern }],
  };
  if (blockedIds.length > 0) postQuery.author = { $nin: blockedIds };

  const [profiles, postsRaw] = await Promise.all([
    SocialProfile.find(profileQuery)
      .sort({ followersCount: -1 })
      .limit(10)
      .select('user handle displayName avatarUrl bio isVerified verificationTier followersCount')
      .lean(),
    SocialPost.find(postQuery)
      .sort({ engagementScore: -1, createdAt: -1 })
      .limit(15)
      .populate('authorProfile', 'user handle displayName avatarUrl isVerified verificationTier')
      .lean(),
  ]);

  const posts = await enrichPostsForViewer(postsRaw, viewerId);
  res.status(200).json({ success: true, profiles, posts });
});

// POST /api/social/posts (Phase 3 supports standard ordinary posts & reposts; Phase 4/5 handle direct_sale/affiliate)
const createPost = expressAsyncHandler(async (req, res) => {
  const { caption = '', media = [], visibility = 'public', repostOf = null } = req.body;
  const postType = req.body.postType || 'standard';

  if (postType !== 'standard') {
    return res.status(400).json({
      success: false,
      message: `Post type "${postType}" is not enabled in the standard social publishing endpoint.`,
    });
  }

  const cleanCaption = String(caption || '').trim();
  if (cleanCaption.length > 2200) {
    return res.status(400).json({ success: false, message: 'Caption cannot exceed 2200 characters' });
  }

  const validatedMedia = validateSocialMediaArray(media);

  if (!cleanCaption && validatedMedia.length === 0 && !repostOf) {
    return res.status(400).json({
      success: false,
      message: 'Post must contain caption text, media, or a repost reference',
    });
  }

  let repostDoc = null;
  if (repostOf) {
    if (!mongoose.isValidObjectId(repostOf)) {
      return res.status(400).json({ success: false, message: 'Invalid repostOf post ID' });
    }
    repostDoc = await SocialPost.findOne({
      _id: repostOf,
      isDeleted: false,
      moderationStatus: 'approved',
    });
    if (!repostDoc) {
      return res.status(404).json({ success: false, message: 'Referenced post not found' });
    }
    const blocked = await SocialBlock.exists({
      $or: [
        { blocker: req.user._id, blocked: repostDoc.author },
        { blocker: repostDoc.author, blocked: req.user._id },
      ],
    });
    if (blocked) {
      return res.status(403).json({ success: false, message: 'Cannot repost content from blocked user' });
    }
  }

  const profile = await SocialProfile.ensureForUser(req.user);
  if (profile.status === 'suspended') {
    return res.status(403).json({ success: false, message: 'Your social account is suspended.' });
  }

  const hashtags = extractHashtags(cleanCaption);
  const mentionUserIds = await resolveMentions(cleanCaption, req.user._id);

  const post = await SocialPost.create({
    author: req.user._id,
    authorProfile: profile._id,
    postType: 'standard',
    caption: cleanCaption,
    hashtags,
    mentions: mentionUserIds,
    media: validatedMedia,
    repostOf: repostDoc ? repostDoc._id : null,
    visibility: visibility === 'followers' ? 'followers' : 'public',
    moderationStatus: 'approved',
  });

  const updates = [SocialProfile.updateOne({ _id: profile._id }, { $inc: { postsCount: 1 } })];
  if (repostDoc) {
    updates.push(
      SocialPost.updateOne(
        { _id: repostDoc._id },
        { $inc: { repostsCount: 1, engagementScore: 5 } }
      )
    );
    if (String(repostDoc.author) !== String(req.user._id)) {
      updates.push(
        createUserNotification(
          repostDoc.author,
          'social_repost',
          `${profile.displayName} (@${profile.handle}) reposted your post.`,
          post._id,
          'post'
        )
      );
    }
  }

  for (const mentionedUid of mentionUserIds) {
    updates.push(
      createUserNotification(
        mentionedUid,
        'social_mention',
        `${profile.displayName} (@${profile.handle}) mentioned you in a post.`,
        post._id,
        'post'
      )
    );
  }

  await Promise.all(updates);

  const populated = await SocialPost.findById(post._id)
    .populate('authorProfile', 'user handle displayName avatarUrl isVerified verificationTier')
    .populate({
      path: 'repostOf',
      select: 'author authorProfile postType caption media hashtags createdAt isDeleted moderationStatus',
      populate: { path: 'authorProfile', select: 'user handle displayName avatarUrl isVerified' },
    })
    .lean();

  res.status(201).json({
    success: true,
    post: {
      ...populated,
      viewerState: { liked: false, saved: false, isFollowing: false },
    },
  });
});

// GET /api/social/posts/:id
const getPostById = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ success: false, message: 'Invalid post ID' });
  }

  const post = await SocialPost.findOne({ _id: id, isDeleted: false, moderationStatus: 'approved' })
    .populate('authorProfile', 'user handle displayName avatarUrl bio isVerified verificationTier')
    .populate({
      path: 'repostOf',
      select: 'author authorProfile postType caption media hashtags createdAt isDeleted moderationStatus',
      populate: { path: 'authorProfile', select: 'user handle displayName avatarUrl isVerified' },
    })
    .lean();

  if (!post) {
    return res.status(404).json({ success: false, message: 'Post not found' });
  }

  const viewerId = req.user?._id || null;
  const blockedSet = await getBlockedUserIdSet(viewerId);
  if (blockedSet.has(String(post.author))) {
    return res.status(404).json({ success: false, message: 'Post not found' });
  }

  if (post.visibility === 'followers' && String(viewerId) !== String(post.author)) {
    const follows = viewerId
      ? await SocialFollow.exists({ follower: viewerId, following: post.author })
      : false;
    if (!follows) {
      return res.status(403).json({ success: false, message: 'This post is visible to followers only.' });
    }
  }

  SocialPost.updateOne({ _id: post._id }, { $inc: { viewsCount: 1 } }).catch(() => {});
  const [enriched] = await enrichPostsForViewer([post], viewerId);

  res.status(200).json({ success: true, post: enriched });
});

// PATCH /api/social/posts/:id
const updatePost = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ success: false, message: 'Invalid post ID' });
  }

  const post = await SocialPost.findOne({ _id: id, isDeleted: false });
  if (!post) return res.status(404).json({ success: false, message: 'Post not found' });
  if (String(post.author) !== String(req.user._id)) {
    return res.status(403).json({ success: false, message: 'Forbidden: you can only edit your own post' });
  }

  if (req.body.caption !== undefined) {
    const cleanCaption = String(req.body.caption).trim();
    if (cleanCaption.length > 2200) {
      return res.status(400).json({ success: false, message: 'Caption cannot exceed 2200 characters' });
    }
    if (!cleanCaption && (!post.media || post.media.length === 0) && !post.repostOf) {
      return res.status(400).json({ success: false, message: 'Post cannot be completely empty' });
    }
    post.caption = cleanCaption;
    post.hashtags = extractHashtags(cleanCaption);
    post.mentions = await resolveMentions(cleanCaption, req.user._id);
  }
  if (req.body.visibility && ['public', 'followers'].includes(req.body.visibility)) {
    post.visibility = req.body.visibility;
  }

  await post.save();
  res.status(200).json({ success: true, post });
});

// DELETE /api/social/posts/:id
const deletePost = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ success: false, message: 'Invalid post ID' });
  }

  const post = await SocialPost.findOne({ _id: id, isDeleted: false });
  if (!post) return res.status(404).json({ success: false, message: 'Post not found' });
  if (String(post.author) !== String(req.user._id)) {
    return res.status(403).json({ success: false, message: 'Forbidden: you can only delete your own post' });
  }

  post.isDeleted = true;
  await post.save();

  await SocialProfile.updateOne(
    { _id: post.authorProfile, postsCount: { $gt: 0 } },
    { $inc: { postsCount: -1 } }
  );

  res.status(200).json({ success: true, message: 'Post deleted' });
});

// POST /api/social/posts/:id/like (idempotent toggle backed by unique SocialLike index)
const toggleLikePost = expressAsyncHandler(async (req, res) => {
  const postId = req.params.id;
  if (!mongoose.isValidObjectId(postId)) {
    return res.status(400).json({ success: false, message: 'Invalid post ID' });
  }

  const post = await SocialPost.findOne({ _id: postId, isDeleted: false, moderationStatus: 'approved' })
    .select('author authorProfile likesCount')
    .lean();
  if (!post) return res.status(404).json({ success: false, message: 'Post not found' });

  const existing = await SocialLike.findOneAndDelete({ user: req.user._id, post: postId });
  let liked = false;

  if (existing) {
    await Promise.all([
      SocialPost.updateOne(
        { _id: postId, likesCount: { $gt: 0 } },
        { $inc: { likesCount: -1, engagementScore: -2 } }
      ),
      SocialProfile.updateOne(
        { _id: post.authorProfile, likesReceivedCount: { $gt: 0 } },
        { $inc: { likesReceivedCount: -1 } }
      ),
    ]);
  } else {
    try {
      await SocialLike.create({ user: req.user._id, post: postId });
      liked = true;
      await Promise.all([
        SocialPost.updateOne(
          { _id: postId },
          { $inc: { likesCount: 1, engagementScore: 2 } }
        ),
        SocialProfile.updateOne(
          { _id: post.authorProfile },
          { $inc: { likesReceivedCount: 1 } }
        ),
      ]);

      if (String(post.author) !== String(req.user._id)) {
        const actorProfile = await SocialProfile.ensureForUser(req.user);
        await createUserNotification(
          post.author,
          'social_like',
          `${actorProfile.displayName} (@${actorProfile.handle}) liked your post.`,
          postId,
          'post'
        );
      }
    } catch (err) {
      if (err.code !== 11000) throw err;
      liked = true;
    }
  }

  const updated = await SocialPost.findById(postId).select('likesCount').lean();
  res.status(200).json({ success: true, liked, likesCount: updated?.likesCount ?? 0 });
});

// POST /api/social/posts/:id/save (idempotent toggle backed by unique SocialSave index)
const toggleSavePost = expressAsyncHandler(async (req, res) => {
  const postId = req.params.id;
  if (!mongoose.isValidObjectId(postId)) {
    return res.status(400).json({ success: false, message: 'Invalid post ID' });
  }

  const post = await SocialPost.findOne({ _id: postId, isDeleted: false, moderationStatus: 'approved' })
    .select('_id')
    .lean();
  if (!post) return res.status(404).json({ success: false, message: 'Post not found' });

  const existing = await SocialSave.findOneAndDelete({ user: req.user._id, post: postId });
  let saved = false;

  if (existing) {
    await SocialPost.updateOne(
      { _id: postId, savesCount: { $gt: 0 } },
      { $inc: { savesCount: -1, engagementScore: -3 } }
    );
  } else {
    try {
      await SocialSave.create({ user: req.user._id, post: postId });
      saved = true;
      await SocialPost.updateOne({ _id: postId }, { $inc: { savesCount: 1, engagementScore: 3 } });
    } catch (err) {
      if (err.code !== 11000) throw err;
      saved = true;
    }
  }

  const updated = await SocialPost.findById(postId).select('savesCount').lean();
  res.status(200).json({ success: true, saved, savesCount: updated?.savesCount ?? 0 });
});

// POST /api/social/posts/:id/share
const sharePost = expressAsyncHandler(async (req, res) => {
  const postId = req.params.id;
  if (!mongoose.isValidObjectId(postId)) {
    return res.status(400).json({ success: false, message: 'Invalid post ID' });
  }
  const updated = await SocialPost.findOneAndUpdate(
    { _id: postId, isDeleted: false, moderationStatus: 'approved' },
    { $inc: { sharesCount: 1, engagementScore: 2 } },
    { new: true }
  ).select('sharesCount');
  if (!updated) return res.status(404).json({ success: false, message: 'Post not found' });

  res.status(200).json({ success: true, sharesCount: updated.sharesCount });
});

// GET /api/social/posts/:id/comments
const getComments = expressAsyncHandler(async (req, res) => {
  const postId = req.params.id;
  if (!mongoose.isValidObjectId(postId)) {
    return res.status(400).json({ success: false, message: 'Invalid post ID' });
  }

  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const viewerId = req.user?._id || null;
  const blockedSet = await getBlockedUserIdSet(viewerId);
  const blockedIds = Array.from(blockedSet).map((id) => new mongoose.Types.ObjectId(id));

  const baseFilter = { post: postId, parentComment: null, isDeleted: false };
  if (blockedIds.length > 0) baseFilter.author = { $nin: blockedIds };

  const topComments = await SocialComment.find(baseFilter)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit + 1)
    .populate('authorProfile', 'user handle displayName avatarUrl isVerified')
    .lean();

  const hasMore = topComments.length > limit;
  const pageItems = hasMore ? topComments.slice(0, limit) : topComments;
  const topIds = pageItems.map((c) => c._id);

  const replyFilter = { post: postId, parentComment: { $in: topIds }, isDeleted: false };
  if (blockedIds.length > 0) replyFilter.author = { $nin: blockedIds };

  const replies = await SocialComment.find(replyFilter)
    .sort({ createdAt: 1 })
    .populate('authorProfile', 'user handle displayName avatarUrl isVerified')
    .lean();

  let likedIds = new Set();
  if (viewerId) {
    const allIds = [...topIds, ...replies.map((r) => r._id)];
    const likeRows = await SocialCommentLike.find({
      user: viewerId,
      comment: { $in: allIds },
    })
      .select('comment')
      .lean();
    likedIds = new Set(likeRows.map((r) => String(r.comment)));
  }

  const repliesByParent = new Map();
  for (const r of replies) {
    const pKey = String(r.parentComment);
    if (!repliesByParent.has(pKey)) repliesByParent.set(pKey, []);
    repliesByParent.get(pKey).push({ ...r, liked: likedIds.has(String(r._id)) });
  }

  const comments = pageItems.map((c) => ({
    ...c,
    liked: likedIds.has(String(c._id)),
    replies: repliesByParent.get(String(c._id)) || [],
  }));

  res.status(200).json({ success: true, comments, hasMore, page });
});

// POST /api/social/posts/:id/comments
const addComment = expressAsyncHandler(async (req, res) => {
  const postId = req.params.id;
  if (!mongoose.isValidObjectId(postId)) {
    return res.status(400).json({ success: false, message: 'Invalid post ID' });
  }

  const text = String(req.body.text || '').trim();
  if (!text || text.length > 1000) {
    return res.status(400).json({ success: false, message: 'Comment text must be 1-1000 characters' });
  }

  const post = await SocialPost.findOne({ _id: postId, isDeleted: false, moderationStatus: 'approved' });
  if (!post) return res.status(404).json({ success: false, message: 'Post not found' });

  const blocked = await SocialBlock.exists({
    $or: [
      { blocker: req.user._id, blocked: post.author },
      { blocker: post.author, blocked: req.user._id },
    ],
  });
  if (blocked) {
    return res.status(403).json({ success: false, message: 'Cannot comment on this post' });
  }

  let parentDoc = null;
  if (req.body.parentComment) {
    if (!mongoose.isValidObjectId(req.body.parentComment)) {
      return res.status(400).json({ success: false, message: 'Invalid parentComment ID' });
    }
    parentDoc = await SocialComment.findOne({
      _id: req.body.parentComment,
      post: postId,
      isDeleted: false,
    });
    if (!parentDoc) {
      return res.status(404).json({ success: false, message: 'Parent comment not found' });
    }
  }

  const profile = await SocialProfile.ensureForUser(req.user);
  const mentions = await resolveMentions(text, req.user._id);

  const comment = await SocialComment.create({
    post: postId,
    author: req.user._id,
    authorProfile: profile._id,
    parentComment: parentDoc ? parentDoc._id : null,
    text,
    mentions,
  });

  const tasks = [
    SocialPost.updateOne({ _id: postId }, { $inc: { commentsCount: 1, engagementScore: 4 } }),
  ];

  if (parentDoc) {
    tasks.push(SocialComment.updateOne({ _id: parentDoc._id }, { $inc: { repliesCount: 1 } }));
    if (String(parentDoc.author) !== String(req.user._id)) {
      tasks.push(
        createUserNotification(
          parentDoc.author,
          'social_reply',
          `${profile.displayName} (@${profile.handle}) replied to your comment.`,
          postId,
          'post'
        )
      );
    }
  } else if (String(post.author) !== String(req.user._id)) {
    tasks.push(
      createUserNotification(
        post.author,
        'social_comment',
        `${profile.displayName} (@${profile.handle}) commented on your post.`,
        postId,
        'post'
      )
    );
  }

  await Promise.all(tasks);

  const populated = await SocialComment.findById(comment._id)
    .populate('authorProfile', 'user handle displayName avatarUrl isVerified')
    .lean();

  res.status(201).json({
    success: true,
    comment: { ...populated, liked: false, replies: [] },
  });
});

// DELETE /api/social/comments/:commentId
const deleteComment = expressAsyncHandler(async (req, res) => {
  const { commentId } = req.params;
  if (!mongoose.isValidObjectId(commentId)) {
    return res.status(400).json({ success: false, message: 'Invalid comment ID' });
  }

  const comment = await SocialComment.findOne({ _id: commentId, isDeleted: false });
  if (!comment) return res.status(404).json({ success: false, message: 'Comment not found' });

  const post = await SocialPost.findById(comment.post).select('author').lean();
  const isOwner = String(comment.author) === String(req.user._id);
  const isPostAuthor = post && String(post.author) === String(req.user._id);

  if (!isOwner && !isPostAuthor) {
    return res.status(403).json({ success: false, message: 'Forbidden: cannot delete this comment' });
  }

  comment.isDeleted = true;
  await comment.save();

  const tasks = [
    SocialPost.updateOne(
      { _id: comment.post, commentsCount: { $gt: 0 } },
      { $inc: { commentsCount: -1, engagementScore: -4 } }
    ),
  ];
  if (comment.parentComment) {
    tasks.push(
      SocialComment.updateOne(
        { _id: comment.parentComment, repliesCount: { $gt: 0 } },
        { $inc: { repliesCount: -1 } }
      )
    );
  }
  await Promise.all(tasks);

  res.status(200).json({ success: true, message: 'Comment deleted' });
});

// POST /api/social/comments/:commentId/like
const toggleLikeComment = expressAsyncHandler(async (req, res) => {
  const { commentId } = req.params;
  if (!mongoose.isValidObjectId(commentId)) {
    return res.status(400).json({ success: false, message: 'Invalid comment ID' });
  }

  const comment = await SocialComment.findOne({ _id: commentId, isDeleted: false }).select('_id').lean();
  if (!comment) return res.status(404).json({ success: false, message: 'Comment not found' });

  const existing = await SocialCommentLike.findOneAndDelete({ user: req.user._id, comment: commentId });
  let liked = false;
  if (existing) {
    await SocialComment.updateOne(
      { _id: commentId, likesCount: { $gt: 0 } },
      { $inc: { likesCount: -1 } }
    );
  } else {
    try {
      await SocialCommentLike.create({ user: req.user._id, comment: commentId });
      liked = true;
      await SocialComment.updateOne({ _id: commentId }, { $inc: { likesCount: 1 } });
    } catch (err) {
      if (err.code !== 11000) throw err;
      liked = true;
    }
  }

  const updated = await SocialComment.findById(commentId).select('likesCount').lean();
  res.status(200).json({ success: true, liked, likesCount: updated?.likesCount ?? 0 });
});

module.exports = {
  getMediaUploadSignature,
  uploadPostMediaFallback,
  getSocialFeed,
  getDiscoveryWidgets,
  searchSocial,
  createPost,
  getPostById,
  updatePost,
  deletePost,
  toggleLikePost,
  toggleSavePost,
  sharePost,
  getComments,
  addComment,
  deleteComment,
  toggleLikeComment,
};
