const crypto = require('crypto');

const mockVerifyToken = jest.fn();
const mockAxiosPost = jest.fn();
const mockAxiosGet = jest.fn();
const mockSvixVerify = jest.fn();

jest.mock('axios', () => ({
  post: (...args) => mockAxiosPost(...args),
  get: (...args) => mockAxiosGet(...args),
  create: jest.fn(() => ({
    post: (...args) => mockAxiosPost(...args),
    get: (...args) => mockAxiosGet(...args),
  })),
}));

jest.mock('svix', () => ({
  Webhook: jest.fn(() => ({
    verify: (...args) => mockSvixVerify(...args),
  })),
}));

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

jest.mock('../models/userModel', () => ({ findOne: jest.fn(), findById: jest.fn(), create: jest.fn(), updateOne: jest.fn() }));
jest.mock('../models/vendorModel', () => ({ findOne: jest.fn(), findById: jest.fn(), updateOne: jest.fn() }));
jest.mock('../models/adminModel', () => ({ findOne: jest.fn(), updateOne: jest.fn() }));
jest.mock('../models/orderModel', () => ({
  findById: jest.fn(),
  findOne: jest.fn(),
  findOneAndUpdate: jest.fn(),
}));
jest.mock('../models/webhookEventModel', () => ({
  create: jest.fn(),
  findOneAndUpdate: jest.fn(),
  deleteOne: jest.fn().mockResolvedValue({}),
}));
jest.mock('../models/withdrawalRequestModel', () => ({
  findOneAndUpdate: jest.fn(),
}));
jest.mock('../models/walletModel', () => ({
  findOne: jest.fn(),
}));
jest.mock('../models/walletTransactionModel', () => ({
  create: jest.fn().mockResolvedValue({}),
  updateMany: jest.fn().mockResolvedValue({}),
}));
jest.mock('../models/customerWalletModel', () => ({
  findOne: jest.fn(),
  findOneAndUpdate: jest.fn(),
}));
jest.mock('../models/disputeModel', () => ({
  findById: jest.fn(),
}));
jest.mock('../models/notificationModel', () => ({
  create: jest.fn().mockResolvedValue({}),
}));
jest.mock('../models/vendorNotificationModel', () => ({
  create: jest.fn().mockResolvedValue({}),
}));
jest.mock('../models/auditLogModel', () => ({
  create: jest.fn().mockResolvedValue({ _id: 'audit_ok' }),
}));
jest.mock('../models/schemaMigrationModel', () => ({
  findOne: jest.fn(),
  create: jest.fn(),
}));
jest.mock('../services/commissionService', () => ({
  processOrderPaymentCommission: jest.fn().mockResolvedValue(true),
}));
jest.mock('../services/subscriptionService', () => ({
  verifyAndActivate: jest.fn().mockResolvedValue({ vendorSub: {} }),
  handlePaymentFailure: jest.fn().mockResolvedValue(true),
}));
jest.mock('../utils/orderEmailHelper', () => ({
  sendOrderConfirmationEmails: jest.fn().mockResolvedValue(true),
}));

const request = require('supertest');
const mongoose = require('mongoose');
const { createApp } = require('../app');
const { verifyPaystackHmac } = require('../utils/security');
const User = require('../models/userModel');
const Admin = require('../models/adminModel');
const Order = require('../models/orderModel');
const WebhookEvent = require('../models/webhookEventModel');
const WithdrawalRequest = require('../models/withdrawalRequestModel');
const Wallet = require('../models/walletModel');
const CustomerWallet = require('../models/customerWalletModel');
const Dispute = require('../models/disputeModel');
const AuditLog = require('../models/auditLogModel');
const SchemaMigration = require('../models/schemaMigrationModel');
const { deductFromWalletInternal } = require('../controllers/customerWalletController');
const { migrateNairaToKobo } = require('../scripts/migrateNairaToKobo');

function signPaystack(rawBodyStr, secret) {
  return crypto.createHmac('sha512', secret).update(Buffer.from(rawBodyStr, 'utf8')).digest('hex');
}

function mockChainResult(value) {
  return {
    select: jest.fn().mockReturnValue({
      lean: jest.fn().mockResolvedValue(value),
      then: (resolve, reject) => Promise.resolve(value).then(resolve, reject),
    }),
    lean: jest.fn().mockResolvedValue(value),
    then: (resolve, reject) => Promise.resolve(value).then(resolve, reject),
  };
}

describe('Payments, webhooks, kobo integrity, and idempotency guards', () => {
  const { app } = createApp({ skipArcjet: true });
  const userId = new mongoose.Types.ObjectId();
  const vendorId = new mongoose.Types.ObjectId();
  const orderId = new mongoose.Types.ObjectId();
  const adminId = new mongoose.Types.ObjectId();

  beforeEach(() => {
    process.env.CLERK_SECRET_KEY = 'sk_test_dummy';
    process.env.PAYSTACK_SECRET_KEY = 'sk_test_paystack_secret';
    process.env.CLERK_WEBHOOK_SECRET = 'whsec_test_clerk_secret';
    jest.clearAllMocks();
  });

  test('verifyPaystackHmac verifies rawBody bytes and rejects re-formatted JSON', () => {
    const rawStr = '{ "event": "charge.success",  "amount": 50000 }';
    const sig = signPaystack(rawStr, process.env.PAYSTACK_SECRET_KEY);
    const parsedBody = JSON.parse(rawStr);

    expect(
      verifyPaystackHmac(
        { headers: { 'x-paystack-signature': sig }, rawBody: Buffer.from(rawStr, 'utf8'), body: parsedBody },
        process.env.PAYSTACK_SECRET_KEY
      )
    ).toBe(true);

    // Without rawBody, re-serializing spaced JSON alters bytes so signature must NOT falsely pass
    expect(
      verifyPaystackHmac(
        { headers: { 'x-paystack-signature': sig }, body: parsedBody },
        process.env.PAYSTACK_SECRET_KEY
      )
    ).toBe(false);
  });

  test('Paystack webhook rejects bad signature and deduplicates replayed events via WebhookEvent', async () => {
    const badRes = await request(app)
      .post('/api/paystack/webhook')
      .set('x-paystack-signature', 'invalid_hmac')
      .send({ event: 'charge.success', data: { reference: 'ref_1' } });
    expect(badRes.status).toBe(401);

    const payload = JSON.stringify({
      event: 'charge.success',
      data: { reference: 'ref_replay_1', amount: 500000, currency: 'NGN', metadata: { orderId: orderId.toString() } },
    });
    const validSig = signPaystack(payload, process.env.PAYSTACK_SECRET_KEY);

    // Simulate existing WebhookEvent lock -> second delivery must short-circuit cleanly
    WebhookEvent.findOneAndUpdate.mockResolvedValue({ _id: 'lock_exists' });

    const replayRes = await request(app)
      .post('/api/paystack/webhook')
      .set('Content-Type', 'application/json')
      .set('x-paystack-signature', validSig)
      .send(payload);

    expect(replayRes.status).toBe(200);
    expect(replayRes.body).toEqual({ received: true, duplicate: true });
    expect(Order.findOneAndUpdate).not.toHaveBeenCalled();
  });

  test('Paystack transfer.failed restores wallet once via atomic WithdrawalRequest state lock + AuditLog', async () => {
    const payload = JSON.stringify({
      event: 'transfer.failed',
      data: { reference: 'wd_ref_1', reason: 'Bank timeout' },
    });
    const sig = signPaystack(payload, process.env.PAYSTACK_SECRET_KEY);

    WebhookEvent.findOneAndUpdate.mockResolvedValue(null);
    WithdrawalRequest.findOneAndUpdate.mockResolvedValue({
      _id: new mongoose.Types.ObjectId(),
      vendorId,
      amount: 250000,
    });
    const walletSave = jest.fn().mockResolvedValue(true);
    Wallet.findOne.mockResolvedValue({
      vendor: vendorId,
      totalWithdrawn: 500000,
      save: walletSave,
    });

    const res = await request(app)
      .post('/api/paystack/webhook')
      .set('Content-Type', 'application/json')
      .set('x-paystack-signature', sig)
      .send(payload);

    expect(res.status).toBe(200);
    expect(WithdrawalRequest.findOneAndUpdate).toHaveBeenCalledWith(
      { reference: 'wd_ref_1', status: { $in: ['pending', 'processing', 'approved', 'paid'] } },
      expect.any(Object),
      { new: true }
    );
    expect(walletSave).toHaveBeenCalledTimes(1);
    expect(AuditLog.create).toHaveBeenCalled();
  });

  test('Clerk webhook deduplicates replayed svix-id events safely', async () => {
    mockSvixVerify.mockReturnValue({
      type: 'user.created',
      data: { id: 'usr_1', email_addresses: [{ id: 'e1', email_address: 'u@test.com', verification: { status: 'verified' } }], primary_email_address_id: 'e1' },
    });
    WebhookEvent.create.mockRejectedValue(Object.assign(new Error('dup'), { code: 11000 }));

    const res = await request(app)
      .post('/api/webhooks/clerk')
      .set('Content-Type', 'application/json')
      .set('svix-id', 'msg_dup_1')
      .set('svix-timestamp', '123456')
      .set('svix-signature', 'v1,abc')
      .send(JSON.stringify({ type: 'user.created' }));

    expect(res.status).toBe(200);
    expect(res.body.deduplicated).toBe(true);
  });

  test('Subscription webhook rejects invalid signature and deduplicates valid event', async () => {
    const unauthRes = await request(app)
      .post('/api/subscriptions/webhook')
      .set('x-paystack-signature', 'wrong')
      .send({ event: 'charge.success', data: { reference: 'sub_ref_1' } });
    expect(unauthRes.status).toBe(401);

    const payload = JSON.stringify({
      event: 'charge.success',
      data: { reference: 'sub_ref_1', status: 'success', currency: 'NGN' },
    });
    const sig = signPaystack(payload, process.env.PAYSTACK_SECRET_KEY);
    WebhookEvent.findOneAndUpdate.mockResolvedValue({ _id: 'sub_dup_lock' });

    const dupRes = await request(app)
      .post('/api/subscriptions/webhook')
      .set('Content-Type', 'application/json')
      .set('x-paystack-signature', sig)
      .send(payload);
    expect(dupRes.status).toBe(200);
    expect(dupRes.body.duplicate).toBe(true);
  });

  test('initializePayment ignores client body amount and uses integer kobo order.totalPrice from DB', async () => {
    mockVerifyToken.mockResolvedValue({ sub: 'clerk_buyer_1' });
    User.findOne.mockReturnValue(
      mockChainResult({ _id: userId, clerkUserId: 'clerk_buyer_1', email: 'buyer@test.com', role: 'user' })
    );

    const orderSave = jest.fn().mockResolvedValue(true);
    Order.findOne.mockResolvedValue({
      _id: orderId,
      user: userId,
      totalPrice: 500000, // ₦5,000.00 in kobo
      isPaid: false,
      paymentStatus: 'pending',
      save: orderSave,
    });
    mockAxiosPost.mockResolvedValue({
      data: { status: true, data: { authorization_url: 'https://paystack.co/pay/x', reference: 'ps_ref_1' } },
    });

    const res = await request(app)
      .post('/api/paystack/initialize')
      .set('Authorization', 'Bearer buyer_jwt')
      .send({ orderId: orderId.toString(), amount: 100 }); // tampered client amount!

    expect(res.status).toBe(200);
    expect(mockAxiosPost).toHaveBeenCalledWith(
      'https://api.paystack.co/transaction/initialize',
      expect.objectContaining({ amount: 500000, currency: 'NGN' }),
      expect.any(Object)
    );
  });

  test('verifyOrderPayment rejects underpayment, non-NGN currency, and foreign orders', async () => {
    mockVerifyToken.mockResolvedValue({ sub: 'clerk_buyer_1' });
    User.findOne.mockReturnValue(
      mockChainResult({ _id: userId, clerkUserId: 'clerk_buyer_1', email: 'buyer@test.com', role: 'user' })
    );

    // 1. Foreign order
    Order.findById.mockResolvedValue({
      _id: orderId,
      user: new mongoose.Types.ObjectId(),
      totalPrice: 500000,
    });
    const idorRes = await request(app)
      .post('/api/paystack/verify-order-payment')
      .set('Authorization', 'Bearer buyer_jwt')
      .send({ orderId: orderId.toString(), reference: 'ref_1' });
    expect(idorRes.status).toBe(403);

    // 2. Underpayment
    Order.findById.mockResolvedValue({
      _id: orderId,
      user: userId,
      totalPrice: 500000,
      paymentStatus: 'pending',
    });
    mockAxiosGet.mockResolvedValue({
      data: { data: { status: 'success', currency: 'NGN', amount: 100000 } },
    });
    const underRes = await request(app)
      .post('/api/paystack/verify-order-payment')
      .set('Authorization', 'Bearer buyer_jwt')
      .send({ orderId: orderId.toString(), reference: 'ref_under' });
    expect(underRes.status).toBe(400);

    // 3. Wrong currency
    mockAxiosGet.mockResolvedValue({
      data: { data: { status: 'success', currency: 'USD', amount: 500000 } },
    });
    const currRes = await request(app)
      .post('/api/paystack/verify-order-payment')
      .set('Authorization', 'Bearer buyer_jwt')
      .send({ orderId: orderId.toString(), reference: 'ref_usd' });
    expect(currRes.status).toBe(400);
  });

  test('adminDecideDispute resolves refund in kobo with proportional vendorEarnedAmount clawback & AuditLog', async () => {
    mockVerifyToken.mockResolvedValue({ sub: 'clerk_admin_1' });
    Admin.findOne.mockResolvedValue({ _id: adminId, clerkUserId: 'clerk_admin_1', email: 'admin@test.com', name: 'Admin', role: 'admin' });

    const disputeId = new mongoose.Types.ObjectId();
    Dispute.findById.mockResolvedValue({
      _id: disputeId,
      orderId,
      customerId: userId,
      vendorId,
      claimAmount: 100000,
      status: 'open',
      save: jest.fn().mockResolvedValue(true),
    });

    const subOrder = {
      vendorId,
      subtotal: 200000, // ₦2,000
      vendorEarnedAmount: 190000, // ₦1,900
      status: 'delivered',
      statusHistory: [],
    };
    Order.findById.mockResolvedValue({
      _id: orderId,
      subOrders: [subOrder],
      save: jest.fn().mockResolvedValue(true),
    });

    CustomerWallet.findOneAndUpdate
      .mockResolvedValueOnce({ balance: 0 })
      .mockResolvedValueOnce({ balance: 100000 });

    const vendorWallet = {
      _id: new mongoose.Types.ObjectId(),
      vendor: vendorId,
      availableBalance: 300000,
      refundClawbacks: 0,
      save: jest.fn().mockResolvedValue(true),
    };
    Wallet.findOne.mockResolvedValue(vendorWallet);

    const res = await request(app)
      .put(`/api/admin/disputes/${disputeId.toString()}/decide`)
      .set('Authorization', 'Bearer admin_jwt')
      .send({ decision: 'favor_customer', reasoning: 'Damaged item', refundAmount: 100000 });

    expect(res.status).toBe(200);
    // 50% refund of 200000 -> 50% of 190000 = 95000 kobo clawback
    expect(vendorWallet.refundClawbacks).toBe(95000);
    expect(subOrder.status).toBe('partially_refunded');
    expect(AuditLog.create).toHaveBeenCalled();
  });

  test('deductFromWalletInternal prevents float debits and atomic overdrafts', async () => {
    await expect(deductFromWalletInternal(userId, 12.5, orderId)).rejects.toThrow(TypeError);

    CustomerWallet.findOne.mockReturnValue(mockChainResult({ balance: 5000 }));
    await expect(deductFromWalletInternal(userId, 10000, orderId)).rejects.toThrow('Insufficient wallet balance');

    // Race condition simulation: precheck sees balance, atomic $gte update misses because balance dropped
    CustomerWallet.findOne.mockReturnValue(mockChainResult({ balance: 15000 }));
    CustomerWallet.findOneAndUpdate.mockResolvedValue(null);
    await expect(deductFromWalletInternal(userId, 10000, orderId)).rejects.toThrow('Insufficient wallet balance');
  });

  test('migrateNairaToKobo dry-run performs zero writes and honors SchemaMigration lock', async () => {
    SchemaMigration.findOne.mockReturnValue({ lean: jest.fn().mockResolvedValue({ appliedAt: new Date(), stats: { ok: true } }) });
    const skipped = await migrateNairaToKobo({ dryRun: false });
    expect(skipped.status).toBe('skipped_already_applied');
    expect(SchemaMigration.create).not.toHaveBeenCalled();

    SchemaMigration.findOne.mockReturnValue({ lean: jest.fn().mockResolvedValue(null) });
    const updateSpy = jest.fn();
    const origConnection = mongoose.connection;
    Object.defineProperty(mongoose, 'connection', {
      configurable: true,
      value: {
        db: {
          collection: jest.fn(() => ({
            find: () => ({ toArray: async () => [{ _id: '1', price: 2500, balance: 100 }] }),
            updateOne: updateSpy,
          })),
        },
      },
    });

    const dry = await migrateNairaToKobo({ dryRun: true });
    expect(dry.status).toBe('dry_run_complete');
    expect(updateSpy).not.toHaveBeenCalled();
    expect(SchemaMigration.create).not.toHaveBeenCalled();

    Object.defineProperty(mongoose, 'connection', { configurable: true, value: origConnection });
  });
});
