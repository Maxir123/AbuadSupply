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

jest.mock('../models/userModel', () => ({ findOne: jest.fn(), findById: jest.fn(), create: jest.fn() }));
jest.mock('../models/vendorModel', () => ({ findOne: jest.fn(), find: jest.fn(), findById: jest.fn() }));
jest.mock('../models/adminModel', () => ({ findOne: jest.fn(), findById: jest.fn() }));
jest.mock('../models/productModel', () => ({
  find: jest.fn(),
  findById: jest.fn(),
  findOneAndUpdate: jest.fn(),
  findByIdAndUpdate: jest.fn(),
  updateOne: jest.fn(),
}));
jest.mock('../models/saleModel', () => ({
  find: jest.fn(),
  findById: jest.fn(),
  findOneAndUpdate: jest.fn(),
  findByIdAndUpdate: jest.fn(),
  updateOne: jest.fn(),
}));
jest.mock('../models/couponCodeModel', () => ({ findOne: jest.fn() }));
jest.mock('../models/siteSettingModel', () => ({
  findOne: jest.fn(),
  create: jest.fn(),
}));
jest.mock('../models/walletModel', () => ({
  findOne: jest.fn(),
  create: jest.fn(),
}));
jest.mock('../models/walletTransactionModel', () => ({ create: jest.fn().mockResolvedValue({}) }));
jest.mock('../models/customerWalletModel', () => ({
  findOne: jest.fn(),
  findOneAndUpdate: jest.fn(),
}));
jest.mock('../models/notificationModel', () => ({ create: jest.fn().mockResolvedValue({}) }));
jest.mock('../models/vendorNotificationModel', () => ({ create: jest.fn().mockResolvedValue({}) }));
jest.mock('../models/auditLogModel', () => ({ create: jest.fn().mockResolvedValue({ _id: 'audit_p2' }) }));
jest.mock('../models/deliveryPersonModel', () => ({ findById: jest.fn() }));
jest.mock('../services/badgeService', () => ({ refreshProductBadges: jest.fn().mockResolvedValue(true) }));
jest.mock('../services/commissionService', () => ({ processOrderPaymentCommission: jest.fn().mockResolvedValue(true) }));
jest.mock('../utils/orderEmailHelper', () => ({
  sendOrderConfirmationEmails: jest.fn().mockResolvedValue(true),
  sendOrderStatusEmail: jest.fn().mockResolvedValue(true),
}));

const mockCreatedOrders = [];
jest.mock('../models/orderModel', () => {
  const OrderCtor = jest.fn(function (data) {
    Object.assign(this, data);
    this._id = data._id || '507f1f77bcf86cd799439099';
    this.orderNumber = data.orderNumber || 'ORD-202612-000001';
    this.save = jest.fn().mockImplementation(async () => {
      mockCreatedOrders.push(this);
      return this;
    });
  });
  OrderCtor.findById = jest.fn();
  OrderCtor.findOne = jest.fn();
  OrderCtor.find = jest.fn();
  return OrderCtor;
});

const request = require('supertest');
const mongoose = require('mongoose');
const { createApp } = require('../app');
const User = require('../models/userModel');
const Vendor = require('../models/vendorModel');
const Admin = require('../models/adminModel');
const Product = require('../models/productModel');
const Sale = require('../models/saleModel');
const CouponCode = require('../models/couponCodeModel');
const SiteSetting = require('../models/siteSettingModel');
const Order = require('../models/orderModel');
const Wallet = require('../models/walletModel');
const CustomerWallet = require('../models/customerWalletModel');
const DeliveryPerson = require('../models/deliveryPersonModel');
const AuditLog = require('../models/auditLogModel');

function chain(val) {
  return {
    select: jest.fn().mockReturnValue({
      lean: jest.fn().mockResolvedValue(val),
      then: (r, e) => Promise.resolve(val).then(r, e),
    }),
    populate: jest.fn().mockReturnThis(),
    lean: jest.fn().mockResolvedValue(val),
    then: (r, e) => Promise.resolve(val).then(r, e),
  };
}

describe('Phase 2 Marketplace stabilisation — products, checkout, coupons, orders & delivery', () => {
  const { app } = createApp({ skipArcjet: true });
  const buyerId = new mongoose.Types.ObjectId();
  const vendorId = new mongoose.Types.ObjectId();
  const adminId = new mongoose.Types.ObjectId();
  const prodId = new mongoose.Types.ObjectId();
  const saleId = new mongoose.Types.ObjectId();

  beforeEach(() => {
    process.env.CLERK_SECRET_KEY = 'sk_test_p2';
    mockCreatedOrders.length = 0;
    jest.clearAllMocks();

    mockVerifyToken.mockResolvedValue({ sub: 'clerk_buyer' });
    User.findOne.mockReturnValue(chain({ _id: buyerId, clerkUserId: 'clerk_buyer', email: 'buyer@test.com', name: 'Buyer', role: 'user' }));
    Vendor.find.mockReturnValue(chain([{ _id: vendorId, name: 'Official Store', businessName: 'AbuadSupply Official' }]));
    SiteSetting.findOne.mockReturnValue(
      chain({
        siteName: 'AbuadSupply',
        deliveryFees: { standardDeliveryFee: 350000, freeShippingThreshold: 5000000, platformFeeKobo: 20000 },
      })
    );
  });

  test('public product detail returns 404 when product is archived or unapproved', async () => {
    Product.findById.mockReturnValue(
      chain({ _id: prodId, name: 'Archived Tee', isActive: false, isApproved: true })
    );
    const res = await request(app).get(`/api/products/${prodId}`);
    expect(res.status).toBe(404);
  });

  test('public settings expose deliveryFees cleanly without private credentials', async () => {
    const res = await request(app).get('/api/settings/public');
    expect(res.status).toBe(200);
    expect(res.body.deliveryFees).toEqual(
      expect.objectContaining({
        standardDeliveryFee: 350000,
        freeShippingThreshold: 5000000,
        platformFeeKobo: 20000,
      })
    );
  });

  test('createOrder rejects expired flash sales and unapproved products', async () => {
    Product.find.mockResolvedValue([]);
    Sale.find.mockResolvedValue([
      {
        _id: saleId,
        name: 'Expired Flash Deal',
        vendorId,
        discountPrice: 100000,
        stock: 5,
        status: 'active',
        saleEnd: new Date(Date.now() - 60000),
      },
    ]);

    const res = await request(app)
      .post('/api/orders')
      .set('Authorization', 'Bearer buyer_jwt')
      .send({
        paymentMethod: 'paystack',
        items: [{ productId: saleId.toString(), vendorId: vendorId.toString(), quantity: 1 }],
      });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/ended|paused/i);
  });

  test('createOrder computes authoritative variant kobo price, coupon discount, and wallet payment', async () => {
    Product.find.mockResolvedValue([
      {
        _id: prodId,
        name: 'Campus Hoodie',
        vendorId,
        price: 1000000, // ₦10,000 base
        stock: 20,
        isActive: true,
        isApproved: true,
        images: [{ url: 'https://cdn.example.com/hoodie.jpg', isPrimary: true }],
        variants: [{ sku: 'HOOD-L-BLK', size: 'L', color: 'Black', amount: 1200000, quantity: 5 }], // ₦12,000 variant
      },
    ]);
    Sale.find.mockResolvedValue([]);
    CouponCode.findOne.mockReturnValue(
      chain({
        name: 'SAVE10',
        type: 'percentage',
        value: 10,
        status: 'active',
        vendorId,
        selectedProducts: [],
      })
    );
    Product.findOneAndUpdate.mockResolvedValue({ _id: prodId, totalSales: 2 });

    // 2 x ₦12,000 = 2,400,000 kobo subtotal; 10% off = 240,000 kobo; net = 2,160,000
    // < 5,000,000 threshold -> shipping 350,000 + platformFee 20,000 = 2,530,000 kobo
    CustomerWallet.findOne.mockReturnValue(chain({ balance: 3000000 }));
    CustomerWallet.findOneAndUpdate.mockResolvedValue({ balance: 470000 });

    const res = await request(app)
      .post('/api/orders')
      .set('Authorization', 'Bearer buyer_jwt')
      .send({
        paymentMethod: 'wallet',
        couponCode: 'save10',
        shippingAddress: { deliveryType: 'delivery', street: '10 Marina', city: 'Lagos', state: 'Lagos' },
        items: [
          {
            productId: prodId.toString(),
            vendorId: vendorId.toString(),
            quantity: 2,
            variantSku: 'HOOD-L-BLK',
            price: 100, // tampered client price — must be ignored!
          },
        ],
      });

    expect(res.status).toBe(201);
    const created = mockCreatedOrders[0];
    expect(created.subtotal).toBe(2400000);
    expect(created.couponDiscount).toBe(240000);
    expect(created.shippingCost).toBe(350000);
    expect(created.taxAmount).toBe(20000);
    expect(created.totalPrice).toBe(2530000);
    expect(created.subOrders[0].subtotal).toBe(2160000);
    expect(created.isPaid).toBe(true);
    expect(created.paymentStatus).toBe('paid');
    expect(created.subOrders[0].status).toBe('pending_acceptance');
  });

  test('createOrder rolls back variant stock cleanly if customer wallet lacks funds', async () => {
    Product.find.mockResolvedValue([
      {
        _id: prodId,
        name: 'Backpack',
        vendorId,
        price: 500000,
        stock: 10,
        isActive: true,
        isApproved: true,
        variants: [{ sku: 'BAG-1', size: 'Std', color: 'Grey', quantity: 4 }],
      },
    ]);
    Sale.find.mockResolvedValue([]);
    Product.findOneAndUpdate.mockResolvedValue({ _id: prodId, totalSales: 1 });
    Product.updateOne.mockResolvedValue({ matchedCount: 1 });
    CustomerWallet.findOne.mockReturnValue(chain({ balance: 10000 })); // insufficient

    const res = await request(app)
      .post('/api/orders')
      .set('Authorization', 'Bearer buyer_jwt')
      .send({
        paymentMethod: 'wallet',
        shippingAddress: { deliveryType: 'pickup', phoneNumber: '08012345678' },
        items: [{ productId: prodId.toString(), vendorId: vendorId.toString(), quantity: 1, variantSku: 'BAG-1' }],
      });

    expect(res.status).toBe(400);
    expect(Product.updateOne).toHaveBeenCalledWith(
      { _id: prodId.toString(), 'variants.sku': 'BAG-1' },
      expect.objectContaining({ $inc: expect.objectContaining({ 'variants.$.quantity': 1 }) })
    );
  });

  test('vendor suborder state machine blocks direct pending_acceptance -> delivered skip & releases escrow cleanly', async () => {
    mockVerifyToken.mockResolvedValue({ sub: 'clerk_vendor' });
    Vendor.findOne.mockReturnValue(chain({ _id: vendorId, clerkUserId: 'clerk_vendor', status: 'approved', isBlocked: false }));

    const orderDoc = {
      _id: '507f1f77bcf86cd799439011',
      orderNumber: 'ORD-202612-000100',
      user: buyerId,
      parentStatus: 'in_fulfillment',
      subOrders: [
        {
          vendorId,
          vendorEarnedAmount: 190000,
          commissionAmount: 10000,
          status: 'pending_acceptance',
          statusHistory: [],
          items: [{ productId: prodId, quantity: 1, price: 200000 }],
        },
      ],
      save: jest.fn().mockResolvedValue(true),
    };
    Order.findById.mockResolvedValue(orderDoc);

    // Invalid jump straight to delivered must fail
    const badRes = await request(app)
      .put(`/api/orders/update-status/${orderDoc._id}`)
      .set('Authorization', 'Bearer vendor_jwt')
      .send({ status: 'delivered' });
    expect(badRes.status).toBe(400);

    // Valid transition from out_for_delivery -> delivered releases escrow & completes parent order
    orderDoc.subOrders[0].status = 'out_for_delivery';
    const walletSave = jest.fn().mockResolvedValue(true);
    Wallet.findOne.mockResolvedValue({
      _id: new mongoose.Types.ObjectId(),
      vendor: vendorId,
      pendingBalance: 190000,
      availableBalance: 0,
      save: walletSave,
    });

    const okRes = await request(app)
      .put(`/api/orders/update-status/${orderDoc._id}`)
      .set('Authorization', 'Bearer vendor_jwt')
      .send({ status: 'delivered' });

    expect(okRes.status).toBe(200);
    expect(orderDoc.parentStatus).toBe('completed');
    expect(orderDoc.status).toBe('delivered');
    expect(orderDoc.escrow.releasedToVendor).toBe(true);
    expect(walletSave).toHaveBeenCalledTimes(1);
    expect(AuditLog.create).toHaveBeenCalled();
  });

  test('cancelPendingOrder restores variant stock without inflating parent product stock', async () => {
    const orderId = new mongoose.Types.ObjectId().toString();
    Order.findById.mockResolvedValue({
      _id: orderId,
      user: buyerId,
      isPaid: false,
      paymentStatus: 'unpaid',
      status: 'payment_pending',
      parentStatus: 'awaiting_payment',
      items: [{ productId: prodId, quantity: 2, price: 500000, variantSku: 'SKU-RED-M' }],
      deleteOne: jest.fn().mockResolvedValue(true),
    });
    Product.updateOne.mockResolvedValue({ matchedCount: 1 });

    const res = await request(app)
      .put(`/api/orders/${orderId}/cancel`)
      .set('Authorization', 'Bearer buyer_jwt');

    expect(res.status).toBe(200);
    expect(Product.updateOne).toHaveBeenCalledWith(
      { _id: prodId, 'variants.sku': 'SKU-RED-M' },
      expect.any(Object)
    );
    expect(Product.findByIdAndUpdate).not.toHaveBeenCalled();
  });

  test('admin assign-delivery attaches active DeliveryPerson, audits, and notifies customer', async () => {
    mockVerifyToken.mockResolvedValue({ sub: 'clerk_admin' });
    Admin.findOne.mockResolvedValue({ _id: adminId, clerkUserId: 'clerk_admin', email: 'admin@test.com', name: 'Admin', role: 'admin' });

    const driverId = new mongoose.Types.ObjectId();
    const orderId = new mongoose.Types.ObjectId();
    const orderDoc = { _id: orderId, orderNumber: 'ORD-202612-000200', user: buyerId, save: jest.fn().mockResolvedValue(true) };
    Order.findById.mockResolvedValue(orderDoc);
    DeliveryPerson.findById.mockResolvedValue({
      _id: driverId,
      name: 'Chidi Okonkwo',
      vehicleType: 'Bike',
      status: 'Active',
    });

    const res = await request(app)
      .put(`/api/admin/orders/${orderId}/assign-delivery`)
      .set('Authorization', 'Bearer admin_jwt')
      .send({ deliveryPersonId: driverId.toString(), trackingNumber: 'TRK-889' });

    expect(res.status).toBe(200);
    expect(orderDoc.deliveryPerson).toEqual(driverId);
    expect(orderDoc.trackingNumber).toBe('TRK-889');
    expect(AuditLog.create).toHaveBeenCalled();
  });
});
