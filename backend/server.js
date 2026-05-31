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

const connectDB = require('./config/db');
const http = require('http');

// ======================
// ENVIRONMENT VALIDATION
// ======================
const requiredEnv = ['PORT', 'MONGO_URI', 'PAYSTACK_SECRET_KEY'];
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
// DATABASE CONNECTION
// ======================
connectDB();

// ======================
// EXPRESS APP
// ======================
const app = express();
const server = http.createServer(app);

// ======================
// SECURITY & PERFORMANCE MIDDLEWARE
// ======================
app.use(helmet()); // sets various HTTP headers for security
app.use(compression()); // compresses responses
app.use(morgan('dev')); // logs requests (development)

// ======================
// PARSING MIDDLEWARE
// ======================
app.use(cookieParser());
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '10mb' }));

// ======================
// CORS CONFIGURATION
// ======================
const allowedOrigins = [
  'http://localhost:3000',
  'http://localhost:3001',
  process.env.FRONTEND_URL,
  process.env.ADMIN_URL,
].filter(Boolean); // remove undefined

app.use(cors({
  origin(origin, callback) {
    // Allow requests with no origin (like mobile apps or curl)
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) return callback(null, true);
    // Allow any Vercel preview deployment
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
app.use('/api/conversations', conversationRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/settings', siteSettingRoutes);
app.use('/api/support', contactRoutes);

// ======================
// 404 HANDLER (for unmatched routes)
// ======================
app.use((req, res) => {
  res.status(404).json({ message: `Route ${req.originalUrl} not found` });
});

// ======================
// GLOBAL ERROR HANDLER
// ======================
app.use((err, req, res, next) => {
  console.error(err.stack.red);
  const status = err.status || 500;
  const message = err.message || 'Internal Server Error';
  res.status(status).json({ message });
});

// ======================
// START SERVER
// ======================
const PORT = process.env.PORT || 8000;
server.listen(PORT, () => {
  console.log(`🚀 Server is running on port ${PORT}`.cyan.bold);
  console.log(`📁 Uploads served from ${uploadsDir}`.gray);
});