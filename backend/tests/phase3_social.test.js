process.env.CLERK_SECRET_KEY = process.env.CLERK_SECRET_KEY || 'sk_test_p3';
process.env.CLOUD_NAME = process.env.CLOUD_NAME || 'demo_cloud';
process.env.CLOUDINARY_API_KEY = process.env.CLOUDINARY_API_KEY || 'test_key';
process.env.CLOUDINARY_API_SECRET = process.env.CLOUDINARY_API_SECRET || 'test_secret';

const mockVerifyToken = jest.fn();

jest.mock('@clerk/express', () => ({
  verifyToken: (...args) => mockVerifyToken(...args),
  createClerkClient: jest.fn(() => ({
    users: { getUser: jest.fn() },
  })),
}));

jest.mock('../config/arcjet', () => ({
  initArcjet: jest.fn().mockResolvedValue({}),
  getArcjet: jest.fn(() => ({ withRule: () => ({ protect: jest.fn() }) })),
  getArcjetModule: jest.fn(() => ({
    slidingWindow: jest.fn(() => ({})),
    detectBot: jest.fn(() => ({})),
  })),
  arcjetMiddleware: jest.fn(() => (_req, _res, next) => next()),
}));

jest.mock('../utils/cloudinary', () => ({
  utils: {
    api_sign_request: jest.fn(() => 'mocked_cloudinary_sig_123'),
  },
  uploader: {
    upload: jest.fn().mockResolvedValue({
      secure_url: 'https://res.cloudinary.com/demo_cloud/image/upload/v1/abuadsupply/social/uploaded.jpg',
      public_id: 'abuadsupply/social/uploaded',
      width: 1080,
      height: 1080,
      bytes: 120000,
      format: 'jpg',
    }),
  },
}));

jest.mock('../models/userModel', () => ({
  findOne: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
}));
jest.mock('../models/vendorModel', () => ({ findOne: jest.fn(), find: jest.fn(), findById: jest.fn() }));
jest.mock('../models/adminModel', () => ({ findOne: jest.fn(), findById: jest.fn() }));
jest.mock('../models/notificationModel', () => ({ create: jest.fn().mockResolvedValue({}) }));
jest.mock('../models/auditLogModel', () => ({ create: jest.fn().mockResolvedValue({ _id: 'audit_p3' }) }));

jest.mock('../models/socialProfileModel', () => {
  const fn = jest.fn();
  fn.findOne = jest.fn();
  fn.find = jest.fn();
  fn.findById = jest.fn();
  fn.findOneAndUpdate = jest.fn();
  fn.updateOne = jest.fn().mockResolvedValue({ modifiedCount: 1 });
  fn.ensureForUser = jest.fn();
  return fn;
});

jest.mock('../models/socialPostModel', () => {
  const Ctor = jest.fn(function (data) {
    Object.assign(this, data);
    this._id = data._id || '507f1f77bcf86cd799439301';
    this.likesCount = data.likesCount || 0;
    this.commentsCount = data.commentsCount || 0;
    this.repostsCount = data.repostsCount || 0;
    this.savesCount = data.savesCount || 0;
    this.sharesCount = data.sharesCount || 0;
    this.save = jest.fn().mockResolvedValue(this);
  });
  Ctor.create = jest.fn(async (data) => ({
    ...data,
    _id: data._id || '507f1f77bcf86cd799439301',
    likesCount: 0,
    commentsCount: 0,
    repostsCount: 0,
    savesCount: 0,
    sharesCount: 0,
    createdAt: new Date(),
  }));
  Ctor.findById = jest.fn();
  Ctor.findOne = jest.fn();
  Ctor.find = jest.fn();
  Ctor.updateOne = jest.fn().mockResolvedValue({ modifiedCount: 1 });
  Ctor.aggregate = jest.fn().mockResolvedValue([]);
  return Ctor;
});

jest.mock('../models/socialCommentModel', () => ({
  create: jest.fn(),
  findById: jest.fn(),
  findOne: jest.fn(),
  find: jest.fn(),
  updateOne: jest.fn().mockResolvedValue({ modifiedCount: 1 }),
  updateMany: jest.fn().mockResolvedValue({ modifiedCount: 1 }),
}));

jest.mock('../models/socialLikeModel', () => ({
  findOne: jest.fn(),
  findOneAndDelete: jest.fn(),
  find: jest.fn(),
  create: jest.fn(),
  deleteOne: jest.fn().mockResolvedValue({ deletedCount: 1 }),
}));

jest.mock('../models/socialCommentLikeModel', () => ({
  findOne: jest.fn(),
  findOneAndDelete: jest.fn(),
  find: jest.fn(),
  create: jest.fn(),
  deleteOne: jest.fn().mockResolvedValue({ deletedCount: 1 }),
}));

jest.mock('../models/socialSaveModel', () => ({
  findOne: jest.fn(),
  findOneAndDelete: jest.fn(),
  find: jest.fn(),
  create: jest.fn(),
  deleteOne: jest.fn().mockResolvedValue({ deletedCount: 1 }),
}));

jest.mock('../models/socialFollowModel', () => ({
  findOne: jest.fn(),
  findOneAndDelete: jest.fn(),
  exists: jest.fn(),
  find: jest.fn(),
  create: jest.fn(),
  deleteOne: jest.fn().mockResolvedValue({ deletedCount: 1 }),
  deleteMany: jest.fn().mockResolvedValue({ deletedCount: 0 }),
}));

jest.mock('../models/socialBlockModel', () => ({
  findOne: jest.fn(),
  findOneAndDelete: jest.fn(),
  exists: jest.fn(),
  find: jest.fn(),
  create: jest.fn(),
  deleteOne: jest.fn().mockResolvedValue({ deletedCount: 1 }),
}));

const request = require('supertest');
const mongoose = require('mongoose');
const { createApp } = require('../app');
const User = require('../models/userModel');
const Notification = require('../models/notificationModel');
const SocialProfile = require('../models/socialProfileModel');
const SocialPost = require('../models/socialPostModel');
const SocialComment = require('../models/socialCommentModel');
const SocialLike = require('../models/socialLikeModel');
const SocialCommentLike = require('../models/socialCommentLikeModel');
const SocialSave = require('../models/socialSaveModel');
const SocialFollow = require('../models/socialFollowModel');
const SocialBlock = require('../models/socialBlockModel');
const {
  isAllowedCloudinaryUrl,
  deriveCloudinaryPosterUrl,
  validateSocialMediaArray,
} = require('../services/socialMediaService');

const chainQuery = (resolvedValue) => {
  const obj = {
    populate: jest.fn().mockReturnThis(),
    sort: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    select: jest.fn().mockReturnThis(),
    lean: jest.fn().mockResolvedValue(resolvedValue),
    then: (resolve, reject) => Promise.resolve(resolvedValue).then(resolve, reject),
  };
  return obj;
};

describe('Phase 3 Social Foundation — Media, Profiles, Posts, Feed & Interactions', () => {
  const { app } = createApp({ skipArcjet: true });

  const USER_A_ID = new mongoose.Types.ObjectId().toString();
  const USER_B_ID = new mongoose.Types.ObjectId().toString();
  const USER_C_ID = new mongoose.Types.ObjectId().toString();
  const PROFILE_A_ID = new mongoose.Types.ObjectId().toString();
  const PROFILE_B_ID = new mongoose.Types.ObjectId().toString();
  const POST_1_ID = new mongoose.Types.ObjectId().toString();
  const POST_2_ID = new mongoose.Types.ObjectId().toString();
  const COMMENT_1_ID = new mongoose.Types.ObjectId().toString();

  const authAs = (userId, extra = {}) => {
    mockVerifyToken.mockResolvedValue({ sub: `clerk_${userId}` });
    User.findOne.mockImplementation(() =>
      chainQuery({
        _id: userId,
        clerkUserId: `clerk_${userId}`,
        name: extra.name || 'Creator One',
        email: extra.email || 'creator@abuad.edu.ng',
        role: 'user',
        isActive: true,
        ...extra,
      })
    );
  };

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.CLERK_SECRET_KEY = 'sk_test_p3';
    process.env.CLOUD_NAME = 'demo_cloud';
    process.env.CLOUDINARY_API_KEY = 'test_key';
    process.env.CLOUDINARY_API_SECRET = 'test_secret';

    SocialProfile.ensureForUser.mockResolvedValue({
      _id: PROFILE_A_ID,
      user: USER_A_ID,
      handle: 'creator_a',
      displayName: 'Creator One',
      status: 'active',
    });
    SocialBlock.find.mockImplementation(() => chainQuery([]));
    SocialBlock.findOne.mockImplementation(() => chainQuery(null));
    SocialBlock.exists.mockResolvedValue(null);
    SocialBlock.findOneAndDelete.mockResolvedValue(null);
    SocialFollow.find.mockImplementation(() => chainQuery([]));
    SocialFollow.findOneAndDelete.mockResolvedValue(null);
    SocialFollow.exists.mockResolvedValue(null);
    SocialLike.find.mockImplementation(() => chainQuery([]));
    SocialLike.findOneAndDelete.mockResolvedValue(null);
    SocialSave.find.mockImplementation(() => chainQuery([]));
    SocialSave.findOneAndDelete.mockResolvedValue(null);
  });

  describe('Media Pipeline Validation (socialMediaService + signed upload)', () => {
    test('rejects SSRF / non-Cloudinary URLs and validates cloud-hosted video poster derivation', () => {
      expect(isAllowedCloudinaryUrl('http://127.0.0.1/video.mp4')).toBe(false);
      expect(isAllowedCloudinaryUrl('https://evil.example.com/demo_cloud/video.mp4')).toBe(false);
      expect(
        isAllowedCloudinaryUrl('https://res.cloudinary.com/demo_cloud/video/upload/v123/abuadsupply/social/clip.mp4')
      ).toBe(true);

      const poster = deriveCloudinaryPosterUrl(
        'https://res.cloudinary.com/demo_cloud/video/upload/v123/abuadsupply/social/clip.mp4'
      );
      expect(poster).toContain('/video/upload/so_0,f_jpg,q_auto:eco,w_720/');
      expect(poster.endsWith('.jpg')).toBe(true);

      expect(() =>
        validateSocialMediaArray([
          {
            type: 'video',
            url: 'https://res.cloudinary.com/demo_cloud/video/upload/v1/long.mp4',
            durationSeconds: 240,
            bytes: 5000000,
          },
        ])
      ).toThrow(/180/);

      expect(() =>
        validateSocialMediaArray([
          { type: 'image', url: 'https://res.cloudinary.com/demo_cloud/image/upload/v1/a.jpg', bytes: 1000 },
          { type: 'video', url: 'https://res.cloudinary.com/demo_cloud/video/upload/v1/b.mp4', bytes: 1000 },
        ])
      ).toThrow(/mix|video|image/i);

      const validVid = validateSocialMediaArray([
        {
          type: 'video',
          url: 'https://res.cloudinary.com/demo_cloud/video/upload/v1/ok.mp4',
          durationSeconds: 45,
          bytes: 8000000,
        },
      ]);
      expect(validVid).toHaveLength(1);
      expect(validVid[0].posterUrl).toMatch(/\.jpg$/);
    });

    test('POST /api/social/media/signature generates scoped upload params and validates resourceType', async () => {
      authAs(USER_A_ID);

      const bad = await request(app)
        .post('/api/social/media/signature')
        .set('Authorization', 'Bearer token')
        .send({ resourceType: 'executable' });
      expect(bad.status).toBe(400);

      const res = await request(app)
        .post('/api/social/media/signature')
        .set('Authorization', 'Bearer token')
        .send({ resourceType: 'video' });

      expect(res.status).toBe(200);
      expect(res.body.signature).toBe('mocked_cloudinary_sig_123');
      expect(res.body.folder).toBe(`abuadsupply/social/${USER_A_ID}/videos`);
      expect(res.body.maxDurationSeconds).toBe(180);
      expect(res.body.uploadUrl).toContain('https://api.cloudinary.com/v1_1/demo_cloud/video/upload');
    });
  });

  describe('Publishing & Content Separation (POST/PATCH/DELETE /api/social/posts)', () => {
    test('creates ordinary social post without product ref, extracts hashtags & mentions', async () => {
      authAs(USER_A_ID);
      SocialProfile.find.mockImplementation(() =>
        chainQuery([{ _id: PROFILE_B_ID, user: USER_B_ID, handle: 'bobby_k' }])
      );

      let createdPayload;
      SocialPost.create.mockImplementation(async (data) => {
        createdPayload = data;
        return {
          ...data,
          _id: POST_1_ID,
          likesCount: 0,
          commentsCount: 0,
          repostsCount: 0,
          savesCount: 0,
          sharesCount: 0,
          createdAt: new Date(),
        };
      });
      SocialPost.findById.mockImplementation(() =>
        chainQuery({
          ...createdPayload,
          _id: POST_1_ID,
          author: { _id: USER_A_ID, name: 'Creator One' },
          authorProfile: { _id: PROFILE_A_ID, handle: 'creator_a', displayName: 'Creator One' },
        })
      );

      const res = await request(app)
        .post('/api/social/posts')
        .set('Authorization', 'Bearer token')
        .send({
          caption: 'Morning vibes in Lagos! #CampusStyle #Nigeria @bobby_k #campusstyle',
          visibility: 'public',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(createdPayload.postType).toBe('standard');
      expect(createdPayload.hashtags).toEqual(['campusstyle', 'nigeria']);
      expect(createdPayload.mentions).toHaveLength(1);
      expect(String(createdPayload.mentions[0])).toBe(USER_B_ID);
      expect(Notification.create).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: USER_B_ID,
          relatedEntityId: POST_1_ID,
        })
      );
    });

    test('rejects direct_sale/affiliate post types on Phase 3 standard endpoint and blocks non-owner edits', async () => {
      authAs(USER_A_ID);

      const wrongType = await request(app)
        .post('/api/social/posts')
        .set('Authorization', 'Bearer token')
        .send({ caption: 'Sneakers for sale', postType: 'direct_sale' });
      expect(wrongType.status).toBe(400);

      // Non-owner edit attempt -> 403
      SocialPost.findOne.mockResolvedValue({
        _id: POST_1_ID,
        author: USER_B_ID,
        isDeleted: false,
        save: jest.fn(),
      });
      const patchRes = await request(app)
        .patch(`/api/social/posts/${POST_1_ID}`)
        .set('Authorization', 'Bearer token')
        .send({ caption: 'Hacked caption' });
      expect(patchRes.status).toBe(403);

      const delRes = await request(app)
        .delete(`/api/social/posts/${POST_1_ID}`)
        .set('Authorization', 'Bearer token');
      expect(delRes.status).toBe(403);
    });
  });

  describe('Interactions, Counters & Duplicate/IDOR Guards', () => {
    test('like toggle handles 11000 race idempotently without double-counting', async () => {
      authAs(USER_A_ID);
      SocialPost.findOne.mockImplementation(() =>
        chainQuery({ _id: POST_1_ID, author: USER_B_ID, authorProfile: PROFILE_B_ID, likesCount: 4, isDeleted: false })
      );
      SocialLike.findOneAndDelete.mockResolvedValue(null);
      const dupErr = new Error('E11000 duplicate key');
      dupErr.code = 11000;
      SocialLike.create.mockRejectedValue(dupErr);
      SocialPost.findById.mockImplementation(() =>
        chainQuery({ _id: POST_1_ID, likesCount: 4 })
      );

      const res = await request(app)
        .post(`/api/social/posts/${POST_1_ID}/like`)
        .set('Authorization', 'Bearer token');

      expect(res.status).toBe(200);
      expect(res.body.liked).toBe(true);
      expect(SocialPost.updateOne).not.toHaveBeenCalled();
    });

    test('follow rejects self-follow, deduplicates repeat follow, and block severs follow', async () => {
      authAs(USER_A_ID);

      // Self-follow forbidden
      const selfRes = await request(app)
        .post(`/api/social/follows/${USER_A_ID}`)
        .set('Authorization', 'Bearer token');
      expect(selfRes.status).toBe(400);

      // Repeat follow idempotent
      User.findOne
        .mockImplementationOnce(() =>
          chainQuery({ _id: USER_A_ID, clerkUserId: `clerk_${USER_A_ID}`, name: 'Creator One', role: 'user', isActive: true })
        )
        .mockImplementationOnce(() =>
          chainQuery({ _id: USER_B_ID, clerkUserId: `clerk_${USER_B_ID}`, name: 'Creator Two', role: 'user', isActive: true })
        );
      SocialProfile.ensureForUser
        .mockResolvedValueOnce({ _id: PROFILE_A_ID, user: USER_A_ID, handle: 'creator_a', displayName: 'Creator One' })
        .mockResolvedValueOnce({ _id: PROFILE_B_ID, user: USER_B_ID, handle: 'creator_b', displayName: 'Creator Two', followersCount: 9 });
      SocialProfile.findOne.mockImplementation(() =>
        chainQuery({ _id: PROFILE_B_ID, user: USER_B_ID, followersCount: 9 })
      );
      SocialFollow.create.mockRejectedValue(Object.assign(new Error('dup'), { code: 11000 }));

      const dupFollow = await request(app)
        .post(`/api/social/follows/${USER_B_ID}`)
        .set('Authorization', 'Bearer token');
      expect(dupFollow.status).toBe(200);
      expect(dupFollow.body.following).toBe(true);
      expect(SocialProfile.updateOne).not.toHaveBeenCalled();

      // Block clears bidirectional follows cleanly
      authAs(USER_A_ID);
      SocialFollow.findOneAndDelete.mockResolvedValue({ _id: 'f1' });
      const blockRes = await request(app)
        .post(`/api/social/blocks/${USER_B_ID}`)
        .set('Authorization', 'Bearer token');
      expect(blockRes.status).toBe(200);
      expect(blockRes.body.blocked).toBe(true);
      expect(SocialFollow.findOneAndDelete).toHaveBeenCalledTimes(2);
    });

    test('comments reject cross-post reply hijack and enforce author/post-owner delete permission', async () => {
      authAs(USER_A_ID);

      // Reply targeting comment from DIFFERENT post -> query includes post: postId, so returns 404
      SocialPost.findOne.mockImplementation(() =>
        chainQuery({ _id: POST_1_ID, author: USER_B_ID, isDeleted: false })
      );
      SocialComment.findOne.mockImplementation(() => chainQuery(null));

      const crossReply = await request(app)
        .post(`/api/social/posts/${POST_1_ID}/comments`)
        .set('Authorization', 'Bearer token')
        .send({ text: 'Nice!', parentComment: COMMENT_1_ID });
      expect(crossReply.status).toBe(404);

      // Third-party delete attempt -> 403
      authAs(USER_C_ID);
      SocialComment.findOne.mockResolvedValue({
        _id: COMMENT_1_ID,
        post: POST_1_ID,
        author: USER_A_ID,
        isDeleted: false,
        save: jest.fn().mockResolvedValue(true),
      });
      SocialPost.findById.mockImplementation(() =>
        chainQuery({ _id: POST_1_ID, author: USER_B_ID })
      );

      const thirdPartyDel = await request(app)
        .delete(`/api/social/comments/${COMMENT_1_ID}`)
        .set('Authorization', 'Bearer token');
      expect(thirdPartyDel.status).toBe(403);

      // Post owner delete attempt -> 200
      authAs(USER_B_ID);
      const ownerDel = await request(app)
        .delete(`/api/social/comments/${COMMENT_1_ID}`)
        .set('Authorization', 'Bearer token');
      expect(ownerDel.status).toBe(200);
    });
  });

  describe('Feed Discovery & Optional Auth (GET /api/social/feed)', () => {
    test('supports anonymous For You feed with cursor pagination and Following empty fallback', async () => {
      const samplePosts = [
        {
          _id: POST_1_ID,
          author: { _id: USER_A_ID, name: 'Creator One' },
          authorProfile: { _id: PROFILE_A_ID, handle: 'creator_a', displayName: 'Creator One' },
          postType: 'standard',
          caption: 'First post',
          engagementScore: 10,
          createdAt: new Date('2026-12-19T10:00:00Z'),
        },
        {
          _id: POST_2_ID,
          author: { _id: USER_B_ID, name: 'Creator Two' },
          authorProfile: { _id: PROFILE_B_ID, handle: 'creator_b', displayName: 'Creator Two' },
          postType: 'standard',
          caption: 'Second post',
          engagementScore: 5,
          createdAt: new Date('2026-12-19T09:00:00Z'),
        },
      ];
      SocialPost.find.mockImplementation(() => chainQuery(samplePosts));

      // Anonymous For You with limit=1 triggers hasMore + nextCursor
      const anonRes = await request(app).get('/api/social/feed?tab=for_you&limit=1');
      expect(anonRes.status).toBe(200);
      expect(anonRes.body.posts).toHaveLength(1);
      expect(anonRes.body.hasMore).toBe(true);
      expect(typeof anonRes.body.nextCursor).toBe('string');
      expect(anonRes.body.posts[0].viewerState).toEqual({
        liked: false,
        saved: false,
        isFollowing: false,
      });

      // Anonymous Following gracefully returns empty list instead of 401
      const anonFollowing = await request(app).get('/api/social/feed?tab=following');
      expect(anonFollowing.status).toBe(200);
      expect(anonFollowing.body.posts).toEqual([]);
      expect(anonFollowing.body.hasMore).toBe(false);
    });
  });
});
