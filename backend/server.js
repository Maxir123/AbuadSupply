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
const { initSystemVendors } = require('./utils/systemVendorInit');
const SubscriptionPlan = require('./models/subscriptionPlanModel');

connectDB().then(async () => {
  // Phase 2: Seed the locked official university stores
  initSystemVendors();
  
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
  process.env.FRONTEND_URL,
  process.env.ADMIN_URL,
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
const stripePaymentRoutes = require('./routes/stripePaymentRoutes');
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
app.use("/api/payments", stripePaymentRoutes);
app.use("/debug", require("./routes/debugRoutes"));
app.use('/api/categories', mainCategoryRoutes);
app.use('/api/subcategories', subCategoryRoutes);
app.use('/api/sub-subcategories', subSubCategoryRoutes);
app.use('/api/sales', saleRoutes);
app.use('/api/brands', brandRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/paystack', paystackRoutes);
app.use('/api/stripe', stripePaymentRoutes);
app.use('/api/conversations', conversationRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/admin', adminRoutes);

const adminFinanceRoutes = require('./routes/adminFinanceRoutes');
app.use('/api/admin/finance', adminFinanceRoutes);

const superAdminRoutes = require("./routes/superAdminRoutes");
app.use('/api/superadmin', superAdminRoutes);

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
    const cookie = socket.handshake.headers.cookie;
    if (!cookie) return next(new Error('No cookie provided'));

    let token = cookie.split('; ').find(c => c.startsWith('vendor_token='))?.split('=')[1];
    if (!token) token = cookie.split('; ').find(c => c.startsWith('admin_token='))?.split('=')[1];
    if (!token) return next(new Error('Authentication token missing'));

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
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
const serverInstance = server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`.cyan.bold);
});

// Catch Unhandled Promise Rejections
process.on('unhandledRejection', (err) => {
  console.error('❌ UNHANDLED REJECTION! Shutting down gracefully...'.red);
  console.error(err.name, err.message);
  // In production, we should close the server and exit, but we keep it alive for dev if preferred,
  // or use PM2 to restart it.
  // serverInstance.close(() => {
  //   process.exit(1);
  // });
});
