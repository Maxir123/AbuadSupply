const colors = require('colors');

// Catch Uncaught Exceptions immediately
process.on('uncaughtException', (err) => {
  console.error('❌ UNCAUGHT EXCEPTION! Shutting down gracefully...'.red);
  console.error(err.name, err.message, err.stack);
  // Ideally gracefully shut down, but for dev we can just log
  // process.exit(1); 
});

const path = require('path');
const express = require('express');
const cors = require("cors");
const bodyParser = require('body-parser');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const fs = require('fs');
require('dotenv').config();
const http = require('http');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');
const connectDB = require('./config/db');
const { initArcjet, arcjetMiddleware } = require('./config/arcjet');

// Import models for socket auth
const Vendor = require('./models/vendorModel');
const Admin = require('./models/adminModel');

// ======================
// ENVIRONMENT VALIDATION
// ======================
const requiredEnv = ['PORT', 'MONGO_URI', 'PAYSTACK_SECRET_KEY', 'JWT_SECRET'];
const missing = requiredEnv.filter(env => !process.env[env]);
if (missing.length) {
  console.error(`❌ Missing required environment variables: ${missing.join(', ')}`.red);
  process.exit(1);
}

// ======================
// (Uploads directory logic removed for Cloudinary migration)

// ======================
// DATABASE CONNECTION & SEEDING
// ======================

const SubscriptionPlan = require('./models/subscriptionPlanModel');

connectDB().then(async () => {

  // Phase 3: Seed subscription plans if none exist
  try {
    const existingPlansCount = await SubscriptionPlan.countDocuments();
    if (existingPlansCount === 0) {
      const plans = SubscriptionPlan.getDefaultPlans();
      await SubscriptionPlan.insertMany(plans);
      console.log('✅ Default subscription plans seeded successfully'.green);
    }
  } catch (error) {
    console.error('❌ Failed to seed subscription plans:'.red, error.message);
  }

});

// ======================
// EXPRESS APP
// ======================
const app = express();
app.set('etag', false);
const server = http.createServer(app);

// ======================
// CORS CONFIGURATION
// ======================
const allowedOrigins = [
  'http://localhost:3000',
  'http://localhost:3001',
  process.env.FRONTEND_URL?.replace(/\/+$/, ''),
  process.env.ADMIN_FRONTEND_URL?.replace(/\/+$/, ''),
].filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) return callback(null, true);
    if (/\.vercel\.app$/.test(origin)) return callback(null, true);
    callback(new Error('CORS not allowed for this origin'), false);
  },
  credentials: true,
}));


// ======================
// SECURITY & PERFORMANCE MIDDLEWARE
// ======================
app.use(helmet());
app.use(compression());
app.use(morgan('dev'));

// ======================
// RATE LIMITING
// ======================
const { apiLimiter, authLimiter, passwordResetLimiter, createProductLimiter, searchLimiter, orderLimiter, sanitizeInput, checkTokenBlacklist, preventNoSQLInjection } = require('./utils/security');
app.use('/api/', apiLimiter);                          // All API routes: 100 req/15min
app.use(['/api/users/login', '/api/users/register', '/api/vendors/login', '/api/vendors/register', '/api/admin/login', '/api/admin/register'], authLimiter);
app.use(['/api/users/forgot-password', '/api/users/reset-password', '/api/vendors/forgot-password', '/api/vendors/reset-password', '/api/admin/forgot-password', '/api/admin/reset-password'], passwordResetLimiter);
app.use('/api/products/create-product', createProductLimiter);
app.use('/api/admin/products', createProductLimiter);
app.use('/api/products/search', searchLimiter);
app.use('/api/orders', orderLimiter);

// ======================
// TOKEN BLACKLIST CHECK
// ======================
app.use('/api/', checkTokenBlacklist);

// ======================
// NOSQL INJECTION PREVENTION
// ======================
app.use('/api/', preventNoSQLInjection);

// ======================
// PARSING MIDDLEWARE
// ======================
// Clerk Webhooks must be parsed as raw body
app.use('/api/webhooks/clerk', bodyParser.raw({ type: 'application/json' }), require('./routes/clerkWebhookRoutes'));

app.use(cookieParser());
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '10mb' }));

// ======================
// INPUT SANITIZATION
// ======================
app.use(sanitizeInput);

// ======================
// ARCJET GLOBAL PROTECTION
// ======================
// Applies shield (SQLi/XSS) + a sliding-window abuse rate limit to every
// /api/* request. Webhook endpoints that receive server-to-server callbacks
// are excluded — bot detection would flag Paystack/Clerk as automated clients.
const ARCJET_EXCLUDED_PATHS = [
  '/api/paystack/webhook',
  '/api/webhooks/clerk',
];
app.use('/api/', (req, res, next) => {
  const fullPath = (req.baseUrl + req.path).replace(/\/+$/, '') || '/';
  if (ARCJET_EXCLUDED_PATHS.includes(fullPath)) {
    return next(); // skip Arcjet for server-to-server webhooks
  }
  return arcjetMiddleware()(req, res, next);
});

// ======================
// STATIC FILES
// ======================


// ======================
// API ROUTES
// ======================
const userRoutes = require('./routes/userRoutes');
const vendorRoutes = require('./routes/vendorRoutes');
const orderRoutes = require('./routes/orderRoutes');
const productRoutes = require('./routes/productRoutes');
const mainCategoryRoutes = require('./routes/mainCategoryRoutes');
const subCategoryRoutes = require('./routes/subCategoryRoutes');
const subSubCategoryRoutes = require('./routes/subSubCategoryRoutes');
const saleRoutes = require('./routes/saleRoutes');
const brandRoutes = require('./routes/brandRoutes');
const couponRoutes = require('./routes/couponCodeRoutes');
const conversationRoutes = require("./routes/conversationRoutes");
const messageRoutes = require("./routes/messageRoutes");
const adminRoutes = require("./routes/adminRoutes");
const siteSettingRoutes = require("./routes/siteSettingRoutes");
const contactRoutes = require('./routes/contactRoutes');
const paystackRoutes = require('./routes/paystackRoutes');
const vendorAnalyticsRoutes = require("./routes/vendorAnalyticsRoutes");
const vendorConversationRoutes = require("./routes/vendorConversationRoutes");
const walletRoutes = require("./routes/walletRoutes");
const subscriptionRoutes = require('./routes/subscriptionRoutes');

// New Routes
const reportRoutes = require('./routes/reportRoutes');
const disputeRoutes = require('./routes/disputeRoutes');
const customerWalletRoutes = require('./routes/customerWalletRoutes');
const loyaltyRoutes = require('./routes/loyaltyRoutes');
const referralRoutes = require('./routes/referralRoutes');
const userNotificationRoutes = require('./routes/userNotificationRoutes');
const boostRoutes = require('./routes/boostRoutes');
const jobRoutes = require('./routes/jobRoutes');
const deliveryPersonRoutes = require('./routes/deliveryPersonRoutes');
const serviceRoutes = require('./routes/serviceRoutes');
const newsletterRoutes = require('./routes/newsletterRoutes');

app.use("/api/vendors", vendorConversationRoutes);
app.use("/api/vendors", vendorAnalyticsRoutes);
app.use('/api/users', userRoutes);
app.use('/api/vendors', vendorRoutes);
app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);

app.use('/api/categories', mainCategoryRoutes);
app.use('/api/subcategories', subCategoryRoutes);
app.use('/api/sub-subcategories', subSubCategoryRoutes);
app.use('/api/sales', saleRoutes);
app.use('/api/brands', brandRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/paystack', paystackRoutes);

app.use('/api/conversations', conversationRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/admin', adminRoutes);

const adminFinanceRoutes = require('./routes/adminFinanceRoutes');
app.use('/api/admin/finance', adminFinanceRoutes);

const superAdminRoutes = require("./routes/superAdminRoutes");
app.use('/api/superadmin', superAdminRoutes);

// ======================
// ASSISTANT API (voice assistant read-only routes)
// Protected by X-Assistant-Token header, NOT Clerk session
// ======================
const assistantRoutes = require("./routes/assistantRoutes");
app.use("/api/assistant", assistantRoutes);

// ======================
// HEALTH CHECK
// ======================
app.get('/', (req, res) => {
  res.status(200).send('API is running.');
});
app.head('/', (req, res) => {
  res.status(200).end();
});

// TEMP DEBUG ROUTE
app.get('/api/debug-gross-sales', async (req, res) => {
  try {
    const Order = require('./models/orderModel');
    const Vendor = require('./models/vendorModel');
    
    // Find a vendor that actually has orders
    const orderWithVendor = await Order.findOne({ "subOrders.0": { $exists: true } }).lean();
    if (!orderWithVendor) return res.json({ message: 'No orders exist in the database' });
    
    const vendorId = orderWithVendor.subOrders[0].vendorId;
    const vendor = await Vendor.findById(vendorId);
    if (!vendor) return res.json({ message: 'Vendor not found for order' });
    const allOrders = await Order.find({
      $or: [{ vendorId }, { "subOrders.vendorId": vendorId }],
      status: { $ne: 'payment_pending' }
    }).lean();

    let gross = 0;
    const orderDetails = [];

    allOrders.forEach(order => {
      let rev = 0;
      let isValid = false;
      let subStatus = "N/A";
      if (order.subOrders && order.subOrders.length > 0) {
        const sub = order.subOrders.find(s => s.vendorId && s.vendorId.toString() === vendorId.toString());
        if (sub) {
          subStatus = sub.status;
          if (!["rejected_by_vendor", "cancelled", "payment_pending", "refunded", "returned"].includes(sub.status)) {
            isValid = true;
            rev = sub.subtotal || 0;
          }
        }
      }
      if (isValid) gross += rev;
      orderDetails.push({ id: order._id, orderNumber: order.orderNumber, status: order.status, subStatus, rev, isValid });
    });

    res.json({ gross, totalOrders: allOrders.length, orderDetails });
  } catch (error) {
    res.json({ error: error.message });
  }
});

// TEMP DEBUG ROUTE
app.get('/api/debug-wallet', async (req, res) => {
  try {
    const Vendor = require('./models/vendorModel');
    const Wallet = require('./models/walletModel');
    
    // Find a vendor that actually has orders
    const Order = require('./models/orderModel');
    const orderWithVendor = await Order.findOne({ "subOrders.0": { $exists: true } }).lean();
    if (!orderWithVendor) return res.json({ message: 'No orders exist in the database' });
    
    const vendorId = orderWithVendor.subOrders[0].vendorId;
    const wallet = await Wallet.findOne({ vendor: vendorId }).lean();
    
    res.json({ wallet });
  } catch (error) {
    res.json({ error: error.message });
  }
});

// TEMP DEBUG ROUTE
app.get('/api/fix-wallet', async (req, res) => {
  try {
    const Wallet = require('./models/walletModel');
    const wallet = await Wallet.findOne({ totalRevenue: 514800, pendingBalance: 39600 });
    if (wallet) {
      wallet.totalRevenue = 475200;
      wallet.pendingBalance = 0;
      await wallet.save();
      res.json({ message: "Wallet corrected successfully." });
    } else {
      res.json({ message: "Wallet not found or already corrected." });
    }
  } catch (error) {
    res.json({ error: error.message });
  }
});

// TEMP DEBUG ROUTE
app.get('/api/debug-order-numbers', async (req, res) => {
  try {
    const Order = require('./models/orderModel');
    const orders = await Order.find({}, 'orderNumber createdAt').sort({ orderNumber: -1 }).lean();
    res.json({ count: orders.length, orders });
  } catch (error) {
    res.json({ error: error.message });
  }
});

// TEMP DEBUG ROUTE
app.get('/api/debug-order-update', async (req, res) => {
  try {
    const Order = require('./models/orderModel');
    const order = await Order.findOne({ status: { $nin: ['delivered', 'cancelled', 'refunded'] } });
    if (!order) return res.json({ message: 'No eligible order found' });
    
    // Simulate admin update
    const status = 'delivered';
    const rootToSubStatusMap = {
      'shipped': 'out_for_delivery',
      'delivered': 'delivered',
      'cancelled': 'cancelled',
      'processing': 'processing',
      'pending': 'pending_acceptance',
      'confirmed': 'accepted'
    };
    
    order.status = status;
    
    if (order.subOrders && order.subOrders.length > 0) {
      for (const sub of order.subOrders) {
        const nextStatus = rootToSubStatusMap[status] || status || sub.status;
        if (nextStatus === 'delivered' && sub.status !== 'delivered') {
          const { Wallet } = require('./models/walletModel');
          let wallet = await Wallet.findOne({ vendor: sub.vendorId });
          if (!wallet) wallet = await Wallet.create({ vendor: sub.vendorId });

          const earned = sub.vendorEarnedAmount || 0;
          wallet.pendingBalance += earned;
          wallet.totalRevenue += earned;
          await wallet.save();

          const WalletTransaction = require("./models/walletTransactionModel");
          await WalletTransaction.create({
            walletId: wallet._id,
            type: "order_credit",
            amount: earned,
            fee: sub.commissionAmount || 0,
            netAmount: earned,
            referenceId: order._id.toString(),
            description: `Earnings credited for delivered suborder ${sub._id}`,
            status: "pending",
          });
        }
        sub.status = nextStatus;
        sub.statusHistory.push({
          status: sub.status,
          changedBy: order.user, // dummy admin
          changedByModel: 'Admin',
          timestamp: new Date(),
          note: `Admin changed parent order status to ${status}`
        });
      }
    }
    
    if (status === 'delivered' && !order.deliveredAt) {
      order.deliveredAt = new Date();
    }
    
    await order.save();
    return res.json({ success: true, message: 'Updated successfully' });
  } catch (err) {
    return res.json({ error: true, message: err.message, stack: err.stack });
  }
});

app.get('/api/test-update-status', async (req, res) => {
  try {
    const Order = require('./models/orderModel');
    const { Wallet } = require('./models/walletModel'); // Try the old broken way
    res.json({ message: 'Success' });
  } catch (err) {
    res.status(500).json({ error: err.message, stack: err.stack });
  }
});

app.use('/api/settings', siteSettingRoutes);
app.use('/api/support', contactRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/subscriptions', subscriptionRoutes);
app.use('/api/boosts', boostRoutes);
app.use('/api/jobs', jobRoutes);

// Register New Routes
app.use('/api/reports', reportRoutes);
app.use('/api/disputes', disputeRoutes);
app.use('/api/customer-wallet', customerWalletRoutes);
app.use('/api/loyalty', loyaltyRoutes);
app.use('/api/referrals', referralRoutes);
app.use('/api/notifications', userNotificationRoutes);
app.use('/api/delivery-personnel', deliveryPersonRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/newsletter', newsletterRoutes);

// ======================
// SOCKET.IO SETUP
// ======================
const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    credentials: true,
  },
});

const onlineUsers = new Map();
// Exported so REST controllers can read live presence without importing socket.io
module.exports.onlineUsers = onlineUsers;

// Socket authentication middleware
io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    
    if (token) {
      const { verifyToken } = require('@clerk/clerk-sdk-node');
      const decoded = await verifyToken(token, { secretKey: process.env.CLERK_SECRET_KEY });
      const clerkUserId = decoded.sub;

      // Check if user is an Admin
      const admin = await Admin.findOne({ clerkUserId }).select('_id name');
      if (admin) {
        socket.user = { id: admin._id.toString(), role: 'admin', name: admin.name };
        return next();
      }

      // Check if user is a Vendor
      const vendor = await Vendor.findOne({ clerkUserId }).select('_id name');
      if (vendor) {
        socket.user = { id: vendor._id.toString(), role: 'vendor', name: vendor.name };
        return next();
      }

      return next(new Error('User not found in Admin or Vendor collections'));
    }

    // Fallback to legacy cookie logic (for transitioning clients)
    const cookie = socket.handshake.headers.cookie;
    if (!cookie) return next(new Error('No cookie or token provided'));

    let cookieToken = cookie.split('; ').find(c => c.startsWith('vendor_token='))?.split('=')[1];
    if (!cookieToken) cookieToken = cookie.split('; ').find(c => c.startsWith('admin_token='))?.split('=')[1];
    if (!cookieToken) return next(new Error('Authentication token missing'));

    const decoded = jwt.verify(cookieToken, process.env.JWT_SECRET);
    const vendor = await Vendor.findById(decoded.id).select('_id name');
    if (vendor) {
      socket.user = { id: vendor._id.toString(), role: 'vendor', name: vendor.name };
      return next();
    }
    const admin = await Admin.findById(decoded.id).select('_id name');
    if (admin) {
      socket.user = { id: admin._id.toString(), role: 'admin', name: admin.name };
      return next();
    }
    return next(new Error('User not found'));
  } catch (err) {
    console.error('Socket auth error:', err.message);
    return next(new Error('Authentication failed'));
  }
});

io.on('connection', (socket) => {
  console.log(`✅ User connected: ${socket.user.id} (${socket.user.role})`);
  onlineUsers.set(socket.user.id, socket.id);
  // Broadcast presence to everyone so frontends can update status indicators
  io.emit('user-online', { userId: socket.user.id });

  socket.on('join-conversation', (conversationId) => {
    socket.join(conversationId);
    console.log(`User ${socket.user.id} joined conversation ${conversationId}`);
  });

  socket.on('leave-conversation', (conversationId) => {
    socket.leave(conversationId);
  });

  socket.on('send-message', async (data) => {
    const { conversationId, text, receiverId } = data;
    const senderId = socket.user.id;

    try {
      const Message = require('./models/messageModel');
      const Conversation = require('./models/conversationModel');

      // Mark sender as having already read this message (they wrote it)
      const message = await Message.create({
        conversationId,
        text,
        sender: senderId,
        readBy: [senderId],
      });

      // Increment unread count for the receiver
      const unreadKey = `unreadCounts.${receiverId}`;
      await Conversation.findByIdAndUpdate(conversationId, {
        lastMessage: text,
        lastMessageId: message._id,
        updatedAt: new Date(),
        $inc: { [unreadKey]: 1 },
      });

      const messageData = {
        _id: message._id,
        conversationId,
        text,
        sender: senderId,
        createdAt: message.createdAt,
      };

      io.to(conversationId).emit('new-message', messageData);

      const receiverSocketId = onlineUsers.get(receiverId);
      if (receiverSocketId) {
        io.to(receiverSocketId).emit('message-notification', {
          conversationId,
          senderName: socket.user.name,
          text,
        });
      }
    } catch (err) {
      console.error('Error sending message:', err);
      socket.emit('message-error', { error: 'Failed to send message' });
    }
  });

  socket.on('typing', ({ conversationId, isTyping, senderName }) => {
    socket.to(conversationId).emit('user-typing', { senderName, isTyping });
  });

  socket.on('disconnect', () => {
    onlineUsers.delete(socket.user.id);
    console.log(`❌ User disconnected: ${socket.user.id}`);
    // Broadcast presence loss so frontends can update status indicators
    io.emit('user-offline', { userId: socket.user.id });
  });
});



// ======================
// START SUBSCRIPTION CRON
// ======================
const startSubscriptionCron = require('./utils/subscriptionCron');
startSubscriptionCron();

// ======================
// START PAYOUT CRON
// ======================
const startPayoutJobs = require('./cron/payoutJobs');
startPayoutJobs();

// ======================
// START ORDER CRON
// ======================
require('./cron/orderCron');

// ======================
// START PAYSTACK RECONCILIATION CRON
// ======================
require('./cron/paystackReconciliation');

// ======================
// 404 HANDLER
// ======================
app.use(notFound);

// ======================
// GLOBAL ERROR HANDLER
// ======================
app.use(errorHandler);

// ======================
// START SERVER
// ======================
const PORT = process.env.PORT || 8000;

// Catch Unhandled Promise Rejections
process.on('unhandledRejection', (err) => {
  console.error('❌ UNHANDLED REJECTION! Shutting down gracefully...'.red);
  console.error(err.name, err.message);
  // serverInstance.close(() => { process.exit(1); });
});

// ── Async startup: initialise Arcjet before accepting traffic ───────────────
(async () => {
  try {
    await initArcjet();
    console.log('✅ Arcjet security initialized'.green);
  } catch (err) {
    // Fail open — start the server even if Arcjet init fails
    console.warn(
      ('⚠️  Arcjet init failed, running without enforcement: ' + err.message).yellow
    );
  }

  server.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`.cyan.bold);
  });
})();
