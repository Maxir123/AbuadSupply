const colors = require('colors');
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
// CREATE UPLOADS FOLDER IF MISSING
// ======================
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
  console.log('📁 Created uploads directory'.green);
}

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
const server = http.createServer(app);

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
app.use(cookieParser());
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '10mb' }));

// ======================
// INPUT SANITIZATION
// ======================
app.use(sanitizeInput);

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
// STATIC FILES
// ======================
app.use('/uploads', express.static(uploadsDir));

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

app.use("/api/vendors", vendorConversationRoutes);
app.use("/api/vendors", vendorAnalyticsRoutes);
app.use('/api/users', userRoutes);
app.use('/api/vendors', vendorRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/products', productRoutes);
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
app.use('/api/settings', siteSettingRoutes);
app.use('/api/support', contactRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/subscriptions', subscriptionRoutes);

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

      const message = await Message.create({
        conversationId,
        text,
        sender: senderId,
      });

      await Conversation.findByIdAndUpdate(conversationId, {
        lastMessage: text,
        lastMessageId: message._id,
        updatedAt: new Date(),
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
  });
});



// ======================
// START SUBSCRIPTION CRON
// ======================
const startSubscriptionCron = require('./utils/subscriptionCron');
startSubscriptionCron();

// ======================
// 404 HANDLER
// ======================
app.use((req, res) => {
  res.status(404).json({ message: `Route ${req.originalUrl} not found` });
});

// ======================
// GLOBAL ERROR HANDLER
// ======================
app.use((err, req, res, next) => {
  console.error(err.stack.red);
  res.status(err.status || 500).json({ message: err.message || 'Internal Server Error' });
});

// ======================
// START SERVER
// ======================
const PORT = process.env.PORT || 8000;
server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`.cyan.bold);
  console.log(`📁 Uploads served from ${uploadsDir}`.gray);
});
