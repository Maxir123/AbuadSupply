const mockVerifyToken = jest.fn();
const mockGetClerkUser = jest.fn();

jest.mock('@clerk/express', () => ({
  verifyToken: (...args) => mockVerifyToken(...args),
  createClerkClient: jest.fn(() => ({
    users: {
      getUser: (...args) => mockGetClerkUser(...args),
    },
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

jest.mock('../models/userModel', () => {
  const fn = jest.fn();
  fn.findOne = jest.fn();
  fn.findById = jest.fn();
  fn.create = jest.fn();
  fn.updateOne = jest.fn();
  return fn;
});

jest.mock('../models/vendorModel', () => {
  const fn = jest.fn();
  fn.findOne = jest.fn();
  fn.findById = jest.fn();
  return fn;
});

jest.mock('../models/vendorApplicationModel', () => ({
  findOne: jest.fn(),
}));

jest.mock('../models/adminModel', () => {
  const fn = jest.fn();
  fn.findOne = jest.fn();
  fn.findById = jest.fn();
  return fn;
});

jest.mock('../models/disputeModel', () => ({
  findById: jest.fn(),
  findOne: jest.fn(),
}));

jest.mock('../models/couponCodeModel', () => ({
  findById: jest.fn(),
  findOneAndDelete: jest.fn(),
  findOne: jest.fn(),
}));

jest.mock('../models/saleModel', () => ({
  findById: jest.fn(),
}));

jest.mock('../models/auditLogModel', () => ({
  create: jest.fn().mockResolvedValue({ _id: 'audit_1' }),
}));

jest.mock('../services/subscriptionService', () => ({
  getVendorSubscription: jest.fn(),
}));

const request = require('supertest');
const mongoose = require('mongoose');
const { createApp } = require('../app');
const User = require('../models/userModel');
const Vendor = require('../models/vendorModel');
const VendorApplication = require('../models/vendorApplicationModel');
const Admin = require('../models/adminModel');
const Dispute = require('../models/disputeModel');
const CouponCode = require('../models/couponCodeModel');
const Sale = require('../models/saleModel');
const subscriptionService = require('../services/subscriptionService');
const { requireFeature } = require('../middleware/subscriptionMiddleware');
const { errorHandler } = require('../middleware/errorMiddleware');
const ErrorHandler = require('../utils/errorHandler');

function mockChainResult(value) {
  return {
    select: jest.fn().mockReturnValue({
      lean: jest.fn().mockResolvedValue(value),
      then: (resolve, reject) => Promise.resolve(value).then(resolve, reject),
    }),
    populate: jest.fn().mockReturnThis(),
    lean: jest.fn().mockResolvedValue(value),
    then: (resolve, reject) => Promise.resolve(value).then(resolve, reject),
  };
}

describe('Auth, RBAC, IDOR, subscription gating, and error handler security', () => {
  const { app } = createApp({ skipArcjet: true });
  const userAId = new mongoose.Types.ObjectId().toString();
  const userBId = new mongoose.Types.ObjectId().toString();
  const vendorAId = new mongoose.Types.ObjectId().toString();
  const vendorBId = new mongoose.Types.ObjectId().toString();
  const origSecret = process.env.CLERK_SECRET_KEY;
  const origPub = process.env.CLERK_PUBLISHABLE_KEY;

  beforeEach(() => {
    process.env.CLERK_SECRET_KEY = 'sk_test_dummy_secret';
    delete process.env.CLERK_PUBLISHABLE_KEY;
    jest.clearAllMocks();
  });

  afterAll(() => {
    process.env.CLERK_SECRET_KEY = origSecret;
    if (origPub) process.env.CLERK_PUBLISHABLE_KEY = origPub;
  });

  test('unauthenticated requests to protected user, vendor, admin, superadmin, dispute routes return 401', async () => {
    const protectedEndpoints = [
      ['get', '/api/users/me'],
      ['get', '/api/vendors/profile'],
      ['get', '/api/admin/dashboard'],
      ['get', '/api/superadmin/admins'],
      ['get', '/api/disputes/my'],
    ];

    for (const [method, urlPath] of protectedEndpoints) {
      const res = await request(app)[method](urlPath);
      expect(res.status).toBe(401);
    }
  });

  test('works without CLERK_PUBLISHABLE_KEY using verifyToken and CLERK_SECRET_KEY only', async () => {
    mockVerifyToken.mockResolvedValue({ sub: 'clerk_user_a' });
    User.findOne.mockReturnValue(
      mockChainResult({
        _id: userAId,
        clerkUserId: 'clerk_user_a',
        name: 'User A',
        email: 'usera@example.com',
        role: 'user',
        toObject() { return this; },
      })
    );
    Vendor.findOne.mockReturnValue(mockChainResult(null));
    VendorApplication.findOne.mockReturnValue({
      sort: jest.fn().mockReturnValue(mockChainResult(null)),
    });

    const res = await request(app)
      .get('/api/users/me')
      .set('Authorization', 'Bearer valid_jwt');

    expect(res.status).toBe(200);
    expect(mockVerifyToken).toHaveBeenCalledWith('valid_jwt', { secretKey: 'sk_test_dummy_secret' });
  });

  test('blocks Clerk unverified-email account hijack on unbound existing User', async () => {
    mockVerifyToken.mockResolvedValue({ sub: 'attacker_clerk_id' });
    User.findOne
      .mockReturnValueOnce(mockChainResult(null))
      .mockReturnValueOnce(
        mockChainResult({
          _id: userBId,
          email: 'victim@example.com',
          clerkUserId: null,
        })
      );

    mockGetClerkUser.mockResolvedValue({
      primaryEmailAddressId: 'em_1',
      emailAddresses: [
        {
          id: 'em_1',
          emailAddress: 'victim@example.com',
          verification: { status: 'unverified' },
        },
      ],
    });

    const res = await request(app)
      .get('/api/users/me')
      .set('Authorization', 'Bearer attacker_jwt');

    expect(res.status).toBe(403);
    expect(res.body.code).toBe('EMAIL_VERIFICATION_REQUIRED');
  });

  test('blocks Clerk unverified-email hijack on unbound Admin account', async () => {
    mockVerifyToken.mockResolvedValue({ sub: 'attacker_admin_clerk' });
    Admin.findOne.mockResolvedValue(null);
    mockGetClerkUser.mockResolvedValue({
      primaryEmailAddressId: 'em_1',
      emailAddresses: [
        {
          id: 'em_1',
          emailAddress: 'boss@abuadsupply.com',
          verification: { status: 'unverified' },
        },
      ],
    });

    const res = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', 'Bearer attacker_admin_jwt');

    expect(res.status).toBe(403);
  });

  test('enforces strict IDOR checks across user avatar, vendor bank info, dispute, coupon, and sale', async () => {
    // 1. User A attempting to mutate User B avatar
    mockVerifyToken.mockResolvedValue({ sub: 'clerk_user_a' });
    User.findOne.mockReturnValue(
      mockChainResult({ _id: userAId, clerkUserId: 'clerk_user_a', email: 'a@test.com', role: 'user' })
    );

    const avatarRes = await request(app)
      .put(`/api/users/update-avatar/${userBId}`)
      .set('Authorization', 'Bearer jwt_user_a');
    expect(avatarRes.status).toBe(403);

    // 2. Non-participant User A attempting to inspect User B/Vendor B dispute
    Dispute.findById.mockReturnValue({
      populate: jest.fn().mockReturnThis(),
      then: (resolve) =>
        resolve({
          _id: new mongoose.Types.ObjectId(),
          customerId: { _id: userBId, toString: () => userBId },
          vendorId: { _id: vendorBId, toString: () => vendorBId },
          toString: () => 'dispute_1',
        }),
    });

    const disputeRes = await request(app)
      .get(`/api/disputes/${new mongoose.Types.ObjectId().toString()}`)
      .set('Authorization', 'Bearer jwt_user_a');
    expect(disputeRes.status).toBe(403);

    // 3. Vendor A attempting cross-vendor mutations
    mockVerifyToken.mockResolvedValue({ sub: 'clerk_vendor_a' });
    Vendor.findOne.mockReturnValue(
      mockChainResult({
        _id: vendorAId,
        clerkUserId: 'clerk_vendor_a',
        status: 'approved',
        isBlocked: false,
      })
    );

    const bankRes = await request(app)
      .post(`/api/vendors/${vendorBId}/bank-info`)
      .set('Authorization', 'Bearer jwt_vendor_a')
      .send({ bankCode: '058', accountNumber: '0123456789' });
    expect(bankRes.status).toBe(403);

    const targetCouponId = new mongoose.Types.ObjectId().toString();
    CouponCode.findOneAndDelete.mockResolvedValue(null);
    const couponRes = await request(app)
      .delete(`/api/coupons/${targetCouponId}`)
      .set('Authorization', 'Bearer jwt_vendor_a');
    expect(couponRes.status).toBe(404);
    expect(CouponCode.findOneAndDelete).toHaveBeenCalledWith({
      _id: targetCouponId,
      vendorId: vendorAId,
    });

    Sale.findById.mockResolvedValue({
      _id: 'sale_b',
      vendorId: { toString: () => vendorBId },
    });
    const saleRes = await request(app)
      .put(`/api/sales/sale/${new mongoose.Types.ObjectId().toString()}`)
      .set('Authorization', 'Bearer jwt_vendor_a')
      .send({ name: 'Hijacked' });
    expect(saleRes.status).toBe(403);
  });

  test('subscriptionMiddleware enforces active subscription and feature entitlement cleanly', async () => {
    const middleware = requireFeature('sponsoredProducts');
    const req = { vendor: { _id: vendorAId }, body: {} };
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    const next = jest.fn();

    subscriptionService.getVendorSubscription.mockResolvedValue({
      planSlug: 'free',
      status: 'active',
      features: { sponsoredProducts: false },
    });

    await middleware(req, res, next);
    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  test('errorHandler prioritizes err.statusCode over default res.statusCode 200 and strips stack in prod', () => {
    const prevEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    const res = { statusCode: 200, status: jest.fn().mockReturnThis(), json: jest.fn() };

    errorHandler(new ErrorHandler('Forbidden action', 403), {}, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      error: 'Forbidden action',
      stack: null,
    });
    process.env.NODE_ENV = prevEnv;
  });
});
