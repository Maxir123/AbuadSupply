

# FILE: controllers\adminController.js

`javascript
const expressAsyncHandler = require("express-async-handler");
const bcrypt = require("bcryptjs");
const cloudinary = require("cloudinary").v2;
const crypto = require("crypto");
const sendEmail = require("../utils/sendMail");
const mongoose = require("mongoose");
const createAdminToken = require("../utils/adminToken");
const { AUTH_MESSAGES } = require("../utils/errorMessages");
const skuGenerator = require("../services/skuGenerator");
const { getSystemVendorByStoreType } = require("../utils/systemVendorInit");
const uploadImages = require("../utils/uploadImages");
const { sendVendorApprovedEmail } = require("../utils/vendorEmailHelper");

const Admin = require("../models/adminModel");
const User = require("../models/userModel");
const Vendor = require("../models/vendorModel");
const Product = require("../models/productModel");
const Order = require("../models/orderModel");
const Sale = require("../models/saleModel");
const Dispute = require("../models/disputeModel");
const Brand = require('../models/brandModel');
const MainCategory = require("../models/mainCategory");
const SubCategory = require('../models/subCategory');
const SubSubCategory = require('../models/subSubCategory');
const CouponCode = require("../models/couponCodeModel");
const Notification = require("../models/notificationModel");
const { createUserNotification } = require("./userNotificationController");
const VendorNotification = require("../models/vendorNotificationModel");
const ProductBoost = require("../models/productBoostModel");

// Admin Registration
const registerAdmin = expressAsyncHandler(async (req, res) => {
  const { name, email, password, phoneNumber, avatar } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ message: "Please provide name, email, and password" });
  }
  const adminExists = await Admin.findOne({ email });
  if (adminExists) {
    return res.status(400).json({ message: "Admin already exists" });
  }
  let avatarData = {};
  if (avatar) {
    try {
      const result = await cloudinary.uploader.upload(avatar, {
        folder: 'admin_avatars',
        format: 'png',
      });
      avatarData = { url: result.secure_url, public_id: result.public_id };
    } catch (err) {
      console.error('Cloudinary upload error:', err);
      throw new Error('Avatar upload failed');
    }
  }
  const admin = await Admin.create({
    name, email, password, phoneNumber, avatar: avatarData,
  });
  const token = createAdminToken(res, admin._id);
  if (admin) {
    res.status(201).json({
      admin: {
        _id: admin._id, name: admin.name, email: admin.email,
        phoneNumber: admin.phoneNumber, role: admin.role,
        avatar: admin.avatar, token
      },
      message: 'Admin registered successfully',
    });
  } else {
    res.status(400);
    throw new Error('Invalid admin data');
  }
});

// Admin Login
const loginAdmin = expressAsyncHandler(async (req, res) => {
  try {
    const { email, password } = req.body;
    const admin = await Admin.findOne({ email });
    if (!admin || !await bcrypt.compare(password, admin.password)) {
      return res.status(401).json({ message: AUTH_MESSAGES.INVALID_CREDENTIALS });
    }
    createAdminToken(res, admin._id);
    res.json({
      message: "Admin logged in successfully",
      admin: {
        _id: admin._id, name: admin.name, email: admin.email,
        role: admin.role, avatar: admin.avatar,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Login failed. Please try again." });
  }
});

// Admin Forgot Password
const forgotPasswordAdmin = expressAsyncHandler(async (req, res) => {
  const { email } = req.body;
  const admin = await Admin.findOne({ email });
  if (!admin) return res.status(404).json({ error: "Admin not found" });
  const resetToken = crypto.randomBytes(20).toString("hex");
  admin.resetPasswordToken = crypto.createHash("sha256").update(resetToken).digest("hex");
  admin.resetPasswordExpire = Date.now() + 15 * 60 * 1000;
  await admin.save();
  const resetUrl = `http://localhost:3000/admin/reset-password/${resetToken}`;
  await sendEmail({
    to: admin.email,
    subject: "Admin Password Reset",
    text: `You requested a password reset. Click to reset: ${resetUrl}`,
  });
  res.status(200).json({ message: "Password reset email sent to admin" });
});

// Admin Reset Password
const resetPasswordAdmin = expressAsyncHandler(async (req, res) => {
  const { token, newPassword, confirmPassword } = req.body;
  const hashedToken = crypto.createHash("sha256").update(token).digest("hex");
  const admin = await Admin.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpire: { $gt: Date.now() },
  });
  if (!admin) return res.status(400).json({ message: "Invalid or expired token" });
  if (newPassword !== confirmPassword) return res.status(400).json({ message: "Passwords do not match" });
  admin.password = newPassword;
  admin.resetPasswordToken = undefined;
  admin.resetPasswordExpire = undefined;
  await admin.save();
  res.status(200).json({ message: "Admin password reset successful" });
});

// Get Admin Profile
const getAdminProfile = expressAsyncHandler(async (req, res) => {
  const admin = await Admin.findById(req.admin._id).select("-password");
  if (admin) {
    res.status(200).json({ success: true, admin });
  } else {
    return res.status(404).json({ message: "Admin not found" });
  }
});

// Update Admin Profile
const updateAdminProfile = expressAsyncHandler(async (req, res) => {
  const admin = await Admin.findById(req.admin._id);
  if (!admin) return res.status(404).json({ message: "Admin not found" });
  admin.name = req.body.name || admin.name;
  admin.email = req.body.email || admin.email;
  admin.phoneNumber = req.body.phoneNumber || admin.phoneNumber;
  if (req.body.avatar) {
    try {
      const result = await cloudinary.uploader.upload(req.body.avatar, {
        folder: "admin_avatars", format: "png",
      });
      admin.avatar = { url: result.secure_url, public_id: result.public_id };
    } catch (err) {
      return res.status(500).json({ message: "Avatar upload failed", error: err.message });
    }
  }
  if (req.body.password) {
    admin.password = await bcrypt.hash(req.body.password, 10);
  }
  const updatedAdmin = await admin.save();
  res.status(200).json({ success: true, message: "Profile updated successfully", admin: updatedAdmin });
});

const logoutAdmin = (req, res) => {
  res.clearCookie("admin_token");
  res.status(200).json({ message: "Logged out successfully" });
};

// ---------- USER MANAGEMENT ----------
const getAllUsers = expressAsyncHandler(async (req, res) => {
  try {
    const users = await User.find().lean();
    if (!users || users.length === 0) return res.status(404).json({ message: "No users found" });
    res.status(200).json({ success: true, message: "Users fetched successfully", users });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch users", error: error.message });
  }
});

const getUserById = expressAsyncHandler(async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    res.status(200).json({ success: true, message: "User fetched successfully", user });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch user", error: error.message });
  }
});

const updateUser = expressAsyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ message: "User not found" });
  Object.assign(user, req.body);
  const updatedUser = await user.save();
  res.json({ success: true, message: "User updated successfully", user: updatedUser });
});

const deleteUser = expressAsyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ message: "User not found" });
  await user.deleteOne();
  res.status(200).json({ success: true, message: "User deleted successfully" });
});

// ---------- VENDOR MANAGEMENT ----------
const getAllVendors = expressAsyncHandler(async (req, res) => {
  const VendorPayment = require('../models/vendorPaymentModel');
  try {
    const vendors = await Vendor.find().lean();
    const vendorsWithPaymentStatus = await Promise.all(vendors.map(async (vendor) => {
      try {
        const payment = await VendorPayment.findOne({ vendor: vendor._id, type: 'registration_fee' }).sort({ createdAt: -1 }).lean();
        return {
          ...vendor,
          paymentStatus: payment?.paymentStatus || 'not_paid',
          approvalStatus: payment?.approvalStatus || null,
          hasPaid: !!payment,
          paymentAmount: payment?.amount || 0,
          paymentDate: payment?.createdAt || null,
          paymentId: payment?._id || null,
          registrationFeePaid: vendor.registrationFeePaid || false,
        };
      } catch (err) {
        return { ...vendor, registrationFeePaid: vendor.registrationFeePaid || false };
      }
    }));
    return res.status(200).json({ success: true, count: vendorsWithPaymentStatus.length, vendors: vendorsWithPaymentStatus });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch vendors', error: error.message });
  }
});

const getVendorById = expressAsyncHandler(async (req, res) => {
  const VendorPayment = require('../models/vendorPaymentModel');
  const Order = require('../models/orderModel');
  try {
    const vendor = await Vendor.findById(req.params.id);
    if (!vendor) return res.status(404).json({ message: "Vendor not found" });

    const vendorOrders = await Order.find({ 
      $or: [
        { vendorId: vendor._id },
        { "subOrders.vendorId": vendor._id }
      ]
    });

    let totalSales = 0;
    
    // Total Orders is all orders matching the vendor (as in vendor dashboard)
    let totalOrders = vendorOrders.length; 

    vendorOrders.forEach(order => {
      let isValid = !["cancelled", "failed"].includes(order.status) && 
                    !["cancelled", "payment_failed"].includes(order.parentStatus);
      let relevantItems = order.items || [];
      
      if (order.subOrders && order.subOrders.length > 0) {
        const subOrder = order.subOrders.find(sub => sub.vendorId && sub.vendorId.toString() === vendor._id.toString());
        if (subOrder) {
          isValid = !["rejected_by_vendor", "cancelled"].includes(subOrder.status);
          relevantItems = subOrder.items || [];
        }
      }

      if (isValid) {
        relevantItems.forEach(item => {
          const itemTotal = (item.price || 0) * (item.quantity || 1);
          totalSales += itemTotal;
        });
      }
    });

    console.log("VENDOR JS CALC:", "SALES:", totalSales, "ORDERS:", totalOrders);

    const payment = await VendorPayment.findOne({ vendor: vendor._id, type: 'registration_fee' }).sort({ createdAt: -1 }).populate('approvedBy', 'name email');
    const vendorWithPayment = { 
      ...vendor.toObject(), 
      totalSales,
      totalOrders,
      paymentStatus: payment?.paymentStatus || 'not_paid', 
      approvalStatus: payment?.approvalStatus || null, 
      hasPaid: !!payment, 
      paymentAmount: payment?.amount || 0, 
      paymentDate: payment?.createdAt || null, 
      paymentId: payment?._id || null, 
      paymentReference: payment?.paystackReference || null, 
      approvedBy: payment?.approvedBy || null, 
      approvedAt: payment?.approvedAt || null, 
      rejectionReason: payment?.rejectionReason || null 
    };
    return res.status(200).json({ success: true, vendor: vendorWithPayment });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch vendor', error: error.message });
  }
});

const updateVendor = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, email, phoneNumber, address, zipCode, avatar } = req.body;
  const vendor = await Vendor.findById(id);
  if (!vendor) return res.status(404).json({ message: "Vendor not found" });
  vendor.name = name || vendor.name;
  vendor.email = email || vendor.email;
  vendor.phoneNumber = phoneNumber || vendor.phoneNumber;
  vendor.address = address || vendor.address;
  vendor.zipCode = zipCode || vendor.zipCode;
  vendor.avatar = avatar || vendor.avatar;
  await vendor.save();
  return res.status(200).json({ success: true, message: "Vendor updated successfully", vendor });
});

const deleteVendor = expressAsyncHandler(async (req, res) => {
  const vendor = await Vendor.findById(req.params.id);
  if (!vendor) return res.status(404).json({ message: "Vendor not found" });
  // Guard: system vendors (official university stores) cannot be deleted
  if (vendor.isSystemVendor && vendor.officialStoreConfig?.isLocked) {
    return res.status(403).json({ message: `Cannot delete locked official store: ${vendor.officialStoreConfig.displayName || vendor.name}` });
  }
  await vendor.deleteOne();
  return res.status(200).json({ success: true, message: "Vendor deleted successfully" });
});

const blockVendor = expressAsyncHandler(async (req, res) => {
  const vendor = await Vendor.findById(req.params.id);
  if (!vendor) return res.status(404).json({ message: "Vendor not found" });
  vendor.isBlocked = true;
  await vendor.save();
  return res.status(200).json({ success: true, message: "Vendor blocked successfully", vendor });
});

const unblockVendor = expressAsyncHandler(async (req, res) => {
  const vendor = await Vendor.findById(req.params.id);
  if (!vendor) return res.status(404).json({ message: "Vendor not found" });
  vendor.isBlocked = false;
  await vendor.save();
  return res.status(200).json({ success: true, message: "Vendor unblocked successfully", vendor });
});

// ---------- ORDER MANAGEMENT ----------
const getAllOrders = expressAsyncHandler(async (req, res) => {
  const orders = await Order.find()
    .populate("user")
    .populate("items.productId")
    .populate("subOrders.vendorId", "name")
    .lean();
  return res.status(200).json({ success: true, orders });
});

const getOrderById = expressAsyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id)
    .populate("user")
    .populate("items.productId")
    .populate("subOrders.vendorId", "name");
  if (!order) return res.status(404).json({ message: "Order not found" });
  return res.status(200).json({ success: true, order });
});

const deleteOrder = expressAsyncHandler(async (req, res) => {
  const order = await Order.findByIdAndDelete(req.params.id);
  if (!order) return res.status(404).json({ message: "Order not found" });
  return res.status(200).json({ success: true, message: "Order deleted successfully" });
});

const updateOrderStatus = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status, subOrderId, refundAmount } = req.body;
  const order = await Order.findById(id);
  if (!order) return res.status(404).json({ message: "Order not found" });

  if (subOrderId) {
    // Suborder-specific update
    const subOrder = order.subOrders.id(subOrderId);
    if (!subOrder) return res.status(404).json({ message: "Suborder not found" });

    const statusMap = {
      'shipped': 'out_for_delivery',
      'delivered': 'delivered',
      'cancelled': 'cancelled',
      'processing': 'processing'
    };
    const mappedStatus = statusMap[status] || status;

    if (mappedStatus === 'refund_approved') {
      const { Wallet } = require('../models/walletModel');
      const { addToCustomerWallet } = require('./customerWalletController');

      const amount = refundAmount || subOrder.subtotal;
      if (amount > subOrder.subtotal) {
        return res.status(400).json({ message: `Refund amount (${amount}) cannot exceed suborder subtotal (${subOrder.subtotal}).` });
      }

      await addToCustomerWallet(order.user, amount, 'refund', order._id, `Refund for suborder`);
      
      const wallet = await Wallet.findOne({ vendor: subOrder.vendorId });
      if (wallet) {
        const adminFeePercentage = order.commission?.adminFeePercentage || 10;
        const suborderFee = (subOrder.subtotal * adminFeePercentage) / 100;
        const vendorNetPayout = subOrder.subtotal - suborderFee;
        const refundRatio = amount / subOrder.subtotal;
        const deduction = vendorNetPayout * refundRatio;

        wallet.balance = Math.max(0, wallet.balance - deduction);
        wallet.transactions.push({
          type: "refund",
          amount: -deduction,
          fee: 0,
          netAmount: -deduction,
          reference: order._id.toString(),
          description: `Refund clawback for suborder ${subOrder._id}`,
          status: "completed",
          balance: wallet.balance,
        });
        await wallet.save();
      }
      
      subOrder.status = amount >= subOrder.subtotal ? 'refunded' : 'partially_refunded';
    } else {
      subOrder.status = mappedStatus;
    }
    
    if (mappedStatus === 'cancelled' && order.paymentStatus === 'paid') {
      order.awaitingManualRefund = true;
    }

    subOrder.statusHistory.push({
      status: subOrder.status, // push the actual updated status
      changedBy: req.admin._id,
      changedByModel: 'Admin',
      timestamp: new Date(),
      note: `Admin changed suborder status to ${mappedStatus}`
    });

    // Determine parent status automatically based on suborders (if all delivered etc.)
    // For now, let's just let parentStatus compute natively or remain unchanged.
  } else {
    // If no subOrderId is provided, fallback to updating main status
    order.status = status || order.status;
    
    const rootToSubStatusMap = {
      'shipped': 'out_for_delivery',
      'delivered': 'delivered',
      'cancelled': 'cancelled',
      'processing': 'processing',
      'pending': 'pending_acceptance',
      'confirmed': 'accepted'
    };
    
    // Propagate root status update to all suborders so vendors see it
    if (order.subOrders && order.subOrders.length > 0) {
      order.subOrders.forEach(sub => {
        sub.status = rootToSubStatusMap[status] || status || sub.status;
        sub.statusHistory.push({
          status: sub.status,
          changedBy: req.admin._id,
          changedByModel: 'Admin',
          timestamp: new Date(),
          note: `Admin changed parent order status to ${status}`
        });
      });
    }
    
    if (status === 'cancelled' && order.paymentStatus === 'paid') {
      order.awaitingManualRefund = true;
    }
    if (status === 'delivered' && !order.deliveredAt) {
      order.deliveredAt = new Date();
    }
  }

  await order.save();
  const statusFormatted = status?.replace(/_/g, " ")?.replace(/\b\w/g, (char) => char.toUpperCase());

  await createUserNotification(
    order.userId,
    "order_update",
    `Your order #${order.orderNumber || order._id.toString().substring(0, 8)} status was updated to: ${statusFormatted}`,
    order._id,
    "order"
  );

  return res.status(200).json({ success: true, message: `Status updated to "${statusFormatted}"`, order });
});

const updateOrder = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status, shippingAddress, paymentInfo, totalAmount } = req.body;
  const order = await Order.findById(id);
  if (!order) return res.status(404).json({ message: "Order not found" });
  order.status = status || order.status;
  order.shippingAddress = shippingAddress || order.shippingAddress;
  order.paymentInfo = paymentInfo || order.paymentInfo;
  order.totalPrice = totalAmount || order.totalPrice;
  await order.save();
  return res.status(200).json({ success: true, message: "Order updated successfully", order });
});



const getUserOrders = expressAsyncHandler(async (req, res) => {
  const userId = req.params.userId;
  const orders = await Order.find({ user: userId }).populate("user").populate("items.productId");
  return res.status(200).json({ success: true, orders });
});

// ---------- OFFICIAL PRODUCT CREATION (Phase 2) ----------
// When the admin creates a product from the Admin Portal, it is automatically
// stamped as an Official ABUAD Supply product. The admin does NOT select this.
// The storeType query param (default: "abuad_supply") routes the product to the
// correct official university store.
const createProduct = expressAsyncHandler(async (req, res) => {
  try {
    const { name, description, mainCategory, subCategory, subSubCategory, brand, price, compareAtPrice, originalPrice, discountPrice, stock, vendorId, isFeatured, attributes, officialPriority } = req.body;
    
    // Map legacy frontend fields to the new Product schema fields
    const finalPrice = price !== undefined ? price : originalPrice;
    const finalCompareAtPrice = compareAtPrice !== undefined ? compareAtPrice : discountPrice;

    // ── Resolve the owning vendor ─────────────────────────────────────────
    // If vendorId is provided and it is NOT a system vendor, treat as a regular
    // product (backwards-compatible). If no vendorId is given, default to the
    // primary ABUAD Supply official store.
    const storeType = req.query.storeType || req.body.storeType || "abuad_supply";
    let owningVendor;
    let isOfficial = false;

    if (vendorId) {
      owningVendor = await Vendor.findById(vendorId);
      if (!owningVendor) return res.status(400).json({ message: "Invalid vendor ID" });
      // If the supplied vendor is a system vendor, mark the product as official
      if (owningVendor.isSystemVendor) isOfficial = true;
    } else {
      // No vendorId — auto-assign to the official store
      owningVendor = await getSystemVendorByStoreType(storeType);
      if (!owningVendor) return res.status(500).json({ message: `Official store not initialized: ${storeType}` });
      isOfficial = true;
    }

    if (!name || !description || !mainCategory || !subCategory || !subSubCategory || stock == null || finalPrice == null) {
      return res.status(400).json({ message: "Missing required fields." });
    }

    const findCategory = async (model, value) => mongoose.Types.ObjectId.isValid(value)
      ? model.findById(value)
      : model.findOne({ slug: new RegExp(`^${value}$`, "i") });

    const existingMainCategory = await findCategory(MainCategory, mainCategory);
    const existingSubCategory  = await findCategory(SubCategory, subCategory);
    const existingSubSubCategory = await findCategory(SubSubCategory, subSubCategory);
    
    if (!existingMainCategory || !existingSubCategory || !existingSubSubCategory) {
      return res.status(400).json({ message: "Invalid category provided" });
    }

    let uploadedImages = [];
    if (req.files?.length > 0) {
      uploadedImages = await uploadImages(req.files);
    } else if (req.body.images) {
      let rawImages = req.body.images;
      if (typeof rawImages === "string") rawImages = JSON.parse(rawImages);
      if (Array.isArray(rawImages)) uploadedImages = rawImages.map(url => ({ url }));
    }

    // ── Generate SKU ────────────────────────────────────────────────────────
    // Official products get an ABD- (or store-specific) prefixed SKU.
    // Regular vendor products keep the existing generate() path.
    const sku = isOfficial
      ? skuGenerator.generateOfficial(owningVendor.storeType || storeType, existingSubCategory)
      : skuGenerator.generate(owningVendor, existingSubCategory, {});
    const barcode = skuGenerator.generateBarcode();

    const parsedAttributes = typeof attributes === "string" ? JSON.parse(attributes) : attributes;

    const productData = {
      name,
      description,
      sku,
      barcode,
      mainCategory: existingMainCategory._id,
      subCategory: existingSubCategory._id,
      subSubCategory: existingSubSubCategory._id,
      brand: brand || "",
      price: Number(finalPrice),
      compareAtPrice: finalCompareAtPrice ? Number(finalCompareAtPrice) : undefined,
      stock,
      vendorId: owningVendor._id,
      vendor: {
        name: owningVendor.name,
        avatar: owningVendor.avatar,
        createdAt: owningVendor.createdAt,
        address: owningVendor.address,
        phoneNumber: owningVendor.phoneNumber,
        email: owningVendor.email,
        zipCode: owningVendor.zipCode,
      },
      isFeatured: isFeatured === "true" || isFeatured === true,
      images: uploadedImages,
      attributes: new Map(Object.entries(parsedAttributes || {})),
      isApproved: true, // admin products are always approved
      // ── Official product stamps ─────────────────────────────────────────
      ...(isOfficial && {
        isOfficialProduct: true,
        productSource: "official_store",
        officialStoreId: owningVendor._id,
        officialPriority: officialPriority ? Math.min(100, Math.max(0, Number(officialPriority))) : 0,
        badges: ["official"],
        createdByAdmin: {
          adminId: req.admin._id,
          adminName: req.admin.name,
          createdAt: new Date(),
        },
      }),
    };

    const createdProduct = await Product.create(productData);
    res.status(201).json({ message: "Product created successfully", product: createdProduct });
  } catch (error) {
    console.error("createProduct error:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

const getAllProducts = expressAsyncHandler(async (req, res) => {
  const products = await Product.find().populate('vendorId', 'name').lean();
  res.json(products);
});

const getProductById = expressAsyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id).populate("vendorId").populate("reviews.user", "name email");
  if (!product) return res.status(404).json({ message: "Product not found" });
  return res.status(200).json({ success: true, product });
});

const ALLOWED_PRODUCT_FIELDS = [
  "name", "description", "shortDescription", "tags", "price", "compareAtPrice",
  "costPrice", "stock", "brand", "isFeatured", "isActive", "isApproved",
  "mainCategory", "subCategory", "subSubCategory", "images", "attributes",
  "weight", "dimensions", "freeShipping", "flatShippingRate",
  "metaTitle", "metaDescription", "metaKeywords",
  // Phase 2: official product management fields
  "officialPriority", "badges",
];

const editProduct = expressAsyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ message: "Product not found" });
  for (const field of ALLOWED_PRODUCT_FIELDS) {
    if (req.body[field] !== undefined) {
      product[field] = req.body[field];
    }
  }
  await product.save();
  res.json({ message: "Product updated successfully", product });
});

// ─── Official Product Management (Phase 2) ───────────────────────────────────

/** PATCH /api/admin/official-products/:id/archive → Sets isActive: false */
const archiveOfficialProduct = expressAsyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ message: "Product not found" });
  if (!product.isOfficialProduct) return res.status(400).json({ message: "Product is not an official product" });
  product.isActive = false;
  product.isApproved = false;
  await product.save();
  res.json({ success: true, message: "Official product archived", product });
});

/** PATCH /api/admin/official-products/:id/publish → Sets isActive: true */
const publishOfficialProduct = expressAsyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ message: "Product not found" });
  if (!product.isOfficialProduct) return res.status(400).json({ message: "Product is not an official product" });
  product.isActive = true;
  product.isApproved = true;
  await product.save();
  res.json({ success: true, message: "Official product published", product });
});

/** POST /api/admin/official-products/:id/duplicate → Clone with new SKU */
const duplicateOfficialProduct = expressAsyncHandler(async (req, res) => {
  const source = await Product.findById(req.params.id).lean();
  if (!source) return res.status(404).json({ message: "Product not found" });
  if (!source.isOfficialProduct) return res.status(400).json({ message: "Product is not an official product" });

  const owningVendor = await Vendor.findById(source.officialStoreId || source.vendorId);
  const storeType = owningVendor?.storeType || "abuad_supply";
  const newSku = skuGenerator.generateOfficial(storeType, source.subCategory);

  const { _id, sku, barcode, slug, createdAt, updatedAt, ...rest } = source;
  const duplicate = await Product.create({
    ...rest,
    name: `Copy of ${source.name}`,
    slug: undefined, // will be auto-generated by pre-save hook
    sku: newSku,
    barcode: skuGenerator.generateBarcode(),
    isActive: false, // start as draft
    isApproved: false,
    totalSales: 0,
    totalRevenue: 0,
    viewCount: 0,
    numReviews: 0,
    rating: 0,
    reviews: [],
    createdByAdmin: {
      adminId: req.admin._id,
      adminName: req.admin.name,
      createdAt: new Date(),
    },
  });
  res.status(201).json({ success: true, message: "Product duplicated", product: duplicate });
});

/** GET /api/admin/official-products/analytics → Official product analytics */
const getOfficialProductAnalytics = expressAsyncHandler(async (req, res) => {
  const officialProductIds = await Product.find({ isOfficialProduct: true }).distinct("_id");
  const officialIdSet = new Set(officialProductIds.map(id => id.toString()));

  const allOrders = await Order.find({}).lean();

  let officialRevenue = 0, officialOrders = 0, officialUnits = 0;
  let vendorRevenue = 0, vendorOrders = 0, vendorUnits = 0;

  const officialProductSales = {};

  for (const order of allOrders) {
    let hasOfficial = false;
    for (const item of order.items || []) {
      const pid = item.productId?.toString();
      const isOfficialItem = officialIdSet.has(pid);
      const itemRevenue = (item.price || 0) * (item.quantity || 1);

      if (isOfficialItem) {
        officialUnits += item.quantity || 1;
        officialRevenue += itemRevenue;
        hasOfficial = true;
        officialProductSales[pid] = (officialProductSales[pid] || 0) + (item.quantity || 1);
      } else {
        vendorUnits += item.quantity || 1;
        vendorRevenue += itemRevenue;
      }
    }
    if (hasOfficial) officialOrders++;
    else vendorOrders++;
  }

  // Top 5 official products by units sold
  const topEntries = Object.entries(officialProductSales)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  const topProducts = await Promise.all(
    topEntries.map(async ([id, units]) => {
      const p = await Product.findById(id).select("name price images officialStoreId").lean();
      return p ? { ...p, unitsSold: units } : null;
    })
  );

  res.status(200).json({
    success: true,
    analytics: {
      official: {
        revenue: officialRevenue,
        orders: officialOrders,
        unitsSold: officialUnits,
        topProducts: topProducts.filter(Boolean),
      },
      vendor: {
        revenue: vendorRevenue,
        orders: vendorOrders,
        unitsSold: vendorUnits,
      },
    },
  });
});

const deleteProduct = expressAsyncHandler(async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) return res.status(404).json({ message: "Product not found" });
  res.json({ message: "Product deleted successfully" });
});

// ---------- CATEGORY MANAGEMENT ----------
const getAllCategories = expressAsyncHandler(async (req, res) => {
  try {
    const categories = await MainCategory.find().populate({ path: "subcategories", populate: { path: "subsubcategories" } }).lean();
    res.status(200).json(categories);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch categories" });
  }
});
const addCategory = expressAsyncHandler(async (req, res) => {
  try {
    const { name, slug, imageUrl } = req.body;
    const existingCategory = await MainCategory.findOne({ name });
    if (existingCategory) return res.status(400).json({ message: "Category already exists" });
    const category = new MainCategory({ name, slug, imageUrl });
    await category.save();
    res.status(201).json({ message: "Category added successfully", category });
  } catch (error) {
    res.status(500).json({ message: "Failed to add category" });
  }
});
const getCategoryById = expressAsyncHandler(async (req, res) => {
  try {
    const category = await MainCategory.findById(req.params.id).populate("subcategories");
    if (!category) return res.status(404).json({ message: "Category not found" });
    res.status(200).json(category);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch category" });
  }
});
const editCategory = expressAsyncHandler(async (req, res) => {
  try {
    const category = await MainCategory.findById(req.params.id);
    if (!category) return res.status(404).json({ message: "Category not found" });
    category.name = req.body.name || category.name;
    category.slug = req.body.slug || category.slug;
    category.imageUrl = req.body.imageUrl || category.imageUrl;
    await category.save();
    res.status(200).json({ message: "Category updated successfully", category });
  } catch (error) {
    res.status(500).json({ message: "Failed to update category" });
  }
});
const deleteCategory = expressAsyncHandler(async (req, res) => {
  try {
    const category = await MainCategory.findByIdAndDelete(req.params.id);
    if (!category) return res.status(404).json({ message: "Category not found" });
    res.status(200).json({ message: "Category deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Failed to delete category" });
  }
});

// ---------- SUBCATEGORY MANAGEMENT ----------
const getAllSubCategories = expressAsyncHandler(async (req, res) => {
  try {
    const { mainCategoryId } = req.query;
    let subcategories = [];
    if (mainCategoryId) {
      const mainCategory = await MainCategory.findById(mainCategoryId);
      if (!mainCategory) return res.status(404).json({ message: "Main category not found" });
      subcategories = await SubCategory.find({ mainCategory: mainCategory._id }).populate({ path: 'mainCategory', select: 'name slug imageUrl' }).populate('subsubcategories').lean();
    } else {
      subcategories = await SubCategory.find().populate({ path: 'mainCategory', select: 'name slug imageUrl' }).populate('subsubcategories').lean();
    }
    res.status(200).json({ subcategories, message: "Subcategories fetched successfully!" });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch subcategories" });
  }
});
const createSubCategory = expressAsyncHandler(async (req, res) => {
  const { name, slug, imageUrl, mainCategory } = req.body;
  const exists = await SubCategory.findOne({ slug });
  if (exists) return res.status(400).json({ message: "Subcategory already exists" });
  const createdsubCat = await SubCategory.create({ name, slug, imageUrl, mainCategory });
  await MainCategory.findByIdAndUpdate(mainCategory, { $push: { subcategories: createdsubCat._id } });
  const populated = await SubCategory.findById(createdsubCat._id).populate({ path: "mainCategory", select: "name slug imageUrl" }).populate("subsubcategories");
  res.status(201).json({ message: "Subcategory added successfully", subCategory: populated });
});
const getSubCategoryById = expressAsyncHandler(async (req, res) => {
  const subCategory = await SubCategory.findById(req.params.id).populate("mainCategory").populate("subsubcategories");
  if (!subCategory) return res.status(404).json({ message: "Subcategory not found" });
  res.status(200).json(subCategory);
});
const updateSubCategory = expressAsyncHandler(async (req, res) => {
  const id = req.params.id;
  const sub = await SubCategory.findById(id);
  if (!sub) return res.status(404).json({ message: "Subcategory not found" });
  sub.name = req.body.name ?? sub.name;
  sub.slug = req.body.slug ?? sub.slug;
  sub.imageUrl = req.body.imageUrl ?? sub.imageUrl;
  sub.mainCategory = req.body.mainCategory ?? sub.mainCategory;
  await sub.save();
  const populated = await SubCategory.findById(sub._id).populate({ path: "mainCategory", select: "name slug imageUrl" }).populate("subsubcategories");
  res.status(200).json({ message: "Subcategory updated successfully", subCategory: populated });
});
const deleteSubCategory = expressAsyncHandler(async (req, res) => {
  const subCategoryId = req.params.id;
  const subCategory = await SubCategory.findByIdAndDelete(subCategoryId);
  if (!subCategory) return res.status(404).json({ message: "Subcategory not found" });
  await MainCategory.findByIdAndUpdate(subCategory.mainCategory, { $pull: { subcategories: subCategory._id } });
  res.status(200).json({ message: "Subcategory deleted successfully", subCategoryId: subCategory._id });
});

// ---------- SUB-SUBCATEGORY MANAGEMENT ----------
const getAllSubSubCategories = expressAsyncHandler(async (req, res) => {
  try {
    const { subCategoryId } = req.query;
    let subSubcategories = [];
    if (subCategoryId) {
      const subCategory = await SubCategory.findById(subCategoryId);
      if (!subCategory) return res.status(404).json({ message: "Subcategory not found" });
      subSubcategories = await SubSubCategory.find({ subCategory: subCategory._id }).populate({ path: 'subCategory', select: 'name slug imageUrl mainCategory' }).lean();
    } else {
      subSubcategories = await SubSubCategory.find().populate('subCategory').lean();
    }
    res.status(200).json({ subSubcategories, message: 'Sub-subcategories fetched successfully!' });
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
});
const createSubSubCategory = expressAsyncHandler(async (req, res) => {
  const { name, slug, imageUrl, subCategory } = req.body;
  const createdSubSubCat = await SubSubCategory.create({ name, slug, imageUrl, subCategory });
  await SubCategory.findByIdAndUpdate(subCategory, { $push: { subsubcategories: createdSubSubCat._id } });
  const populated = await SubSubCategory.findById(createdSubSubCat._id).populate({ path: "subCategory", select: "name slug imageUrl mainCategory" });
  res.status(201).json({ message: "SubSubCategory created successfully", subSubCategory: populated });
});
const getSubSubCategoryById = expressAsyncHandler(async (req, res) => {
  const subSubCategory = await SubSubCategory.findById(req.params.id).populate("subCategory");
  if (!subSubCategory) return res.status(404).json({ message: "Sub-subcategory not found" });
  res.status(200).json(subSubCategory);
});
const updateSubSubCategory = expressAsyncHandler(async (req, res) => {
  const id = req.params.id;
  const ssc = await SubSubCategory.findById(id);
  if (!ssc) return res.status(404).json({ message: "Sub-subcategory not found" });
  ssc.name = req.body.name ?? ssc.name;
  ssc.slug = req.body.slug ?? ssc.slug;
  ssc.imageUrl = req.body.imageUrl ?? ssc.imageUrl;
  ssc.subCategory = req.body.subCategory ?? ssc.subCategory;
  await ssc.save();
  const populated = await SubSubCategory.findById(ssc._id).populate({ path: "subCategory", select: "name slug imageUrl mainCategory" });
  res.status(200).json({ message: "Sub-subcategory updated successfully", subSubCategory: populated });
});
const deleteSubSubCategory = expressAsyncHandler(async (req, res) => {
  const subSubCategoryId = req.params.id;
  const subSubCategory = await SubSubCategory.findByIdAndDelete(subSubCategoryId);
  if (!subSubCategory) return res.status(404).json({ message: "Sub-subcategory not found" });
  await SubCategory.findByIdAndUpdate(subSubCategory.subCategory, { $pull: { subsubcategories: subSubCategory._id } });
  res.status(200).json({ message: "Sub-subcategory deleted successfully", subSubCategoryId: subSubCategory._id });
});

// ---------- COUPON MANAGEMENT ----------
const getAllCoupons = expressAsyncHandler(async (req, res) => {
  const coupons = await CouponCode.find().populate("vendorId").populate("selectedProducts").lean();
  res.status(200).json({ message: "Coupons fetched successfully", coupons });
});
const getCouponById = expressAsyncHandler(async (req, res) => {
  const coupon = await CouponCode.findById(req.params.id).populate("vendorId").populate("selectedProducts");
  if (!coupon) return res.status(404).json({ message: "Coupon not found" });
  res.status(200).json(coupon);
});
const addCoupon = expressAsyncHandler(async (req, res) => {
  const { code, discount, type, validityStart, validityEnd, status, vendorId } = req.body;
  const existingCoupon = await CouponCode.findOne({ name: code });
  if (existingCoupon) return res.status(400).json({ message: "Coupon code already exists" });
  const coupon = new CouponCode({ name: code, value: discount, type, validityStart, validityEnd, status, vendorId });
  await coupon.save();
  res.status(201).json({ message: "Coupon added successfully", coupon });
});
const updateCoupon = expressAsyncHandler(async (req, res) => {
  const coupon = await CouponCode.findById(req.params.id);
  if (!coupon) return res.status(404).json({ message: "Coupon not found" });
  coupon.name = req.body.name || coupon.name;
  coupon.status = req.body.status ?? coupon.status;
  coupon.value = req.body.value ?? coupon.value;
  coupon.type = req.body.type || coupon.type;
  coupon.validityStart = req.body.validityStart || coupon.validityStart;
  coupon.validityEnd = req.body.validityEnd || coupon.validityEnd;
  const updatedCoupon = await coupon.save();
  return res.status(200).json({ message: "Coupon updated successfully", coupon: updatedCoupon });
});
const deleteCoupon = expressAsyncHandler(async (req, res) => {
  const coupon = await CouponCode.findByIdAndDelete(req.params.id);
  if (!coupon) return res.status(404).json({ message: "Coupon not found" });
  res.status(200).json({ message: "Coupon deleted successfully" });
});

// ---------- SALES MANAGEMENT ----------
const createSale = expressAsyncHandler(async (req, res) => {
  const { name, description, mainCategory, subCategory, subSubCategory, brand, originalPrice, discountPrice, stock, vendorId, saleStart, saleEnd, isFeatured, attributes } = req.body;
  if (!name || !description || !mainCategory || !subCategory || !subSubCategory || stock == null || discountPrice == null || !vendorId) {
    return res.status(400).json({ message: "Missing required fields." });
  }
  const vendor = await Vendor.findById(vendorId);
  if (!vendor) return res.status(400).json({ message: "Invalid vendor ID" });
  const findCategory = async (model, value) => mongoose.Types.ObjectId.isValid(value) ? model.findById(value) : model.findOne({ slug: new RegExp(`^${value}$`, "i") });
  const existingMainCategory = await findCategory(MainCategory, mainCategory);
  const existingSubCategory = await findCategory(SubCategory, subCategory);
  const existingSubSubCategory = await findCategory(SubSubCategory, subSubCategory);
  if (!existingMainCategory || !existingSubCategory || !existingSubSubCategory) return res.status(400).json({ message: "Invalid category references" });
  let uploadedImages = [];
  if (req.files?.length > 0) {
    uploadedImages = await uploadImages(req.files);
  }
  const parsedAttributes = attributes ? JSON.parse(attributes) : {};
  const sale = await Sale.create({
    name, description, brand: brand || "", mainCategory: existingMainCategory.slug, subCategory: existingSubCategory.slug, subSubCategory: existingSubSubCategory.slug,
    originalPrice: originalPrice || 0, discountPrice, stock, saleStart, saleEnd, isFeatured: isFeatured || false, vendorId, images: uploadedImages,
    attributes: new Map(Object.entries(parsedAttributes)), vendor: { name: vendor.name, avatar: vendor.avatar, createdAt: vendor.createdAt, address: vendor.address, phoneNumber: vendor.phoneNumber, email: vendor.email, zipCode: vendor.zipCode, reviews: vendor.reviews }
  });
  res.status(201).json({ message: "Sale created successfully", sale });
});
const getAllSales = expressAsyncHandler(async (req, res) => {
  const sales = await Sale.find().lean();
  res.status(200).json({ message: "Sales fetched successfully", sales });
});
const getSaleById = expressAsyncHandler(async (req, res) => {
  const sale = await Sale.findById(req.params.id);
  if (!sale) return res.status(404).json({ message: "Sale not found" });
  res.status(200).json(sale);
});
const updateSale = expressAsyncHandler(async (req, res) => {
  const sale = await Sale.findById(req.params.id);
  if (!sale) return res.status(404).json({ message: "Sale not found" });
  Object.assign(sale, req.body);
  await sale.save();
  let message = "Sale updated successfully";
  if (req.body.status) {
    const statusFormatted = req.body.status.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());
    message = `Sale status updated to "${statusFormatted}"`;
  }
  res.status(200).json({ message, sale });
});
const deleteSale = expressAsyncHandler(async (req, res) => {
  const sale = await Sale.findByIdAndDelete(req.params.id);
  if (!sale) return res.status(404).json({ message: "Sale not found" });
  res.status(200).json({ message: "Sale deleted successfully" });
});

// ---------- BRAND MANAGEMENT ----------
const createBrand = expressAsyncHandler(async (req, res) => {
  const { name, description, logo } = req.body;
  const existingBrand = await Brand.findOne({ name });
  if (existingBrand) return res.status(400).json({ message: 'Brand already exists' });
  const brand = await Brand.create({ name, description, logo });
  res.status(201).json({ success: true, brand });
});
const getAllBrands = expressAsyncHandler(async (req, res) => {
  const brands = await Brand.find().sort({ createdAt: -1 }).lean();
  res.status(200).json({ success: true, brands });
});
const getBrandById = expressAsyncHandler(async (req, res) => {
  const brand = await Brand.findById(req.params.id);
  if (!brand) return res.status(404).json({ message: 'Brand not found' });
  res.status(200).json({ success: true, brand });
});
const updateBrand = expressAsyncHandler(async (req, res) => {
  const { name, description, logo } = req.body;
  const brand = await Brand.findById(req.params.id);
  if (!brand) return res.status(404).json({ message: 'Brand not found' });
  brand.name = name || brand.name;
  brand.description = description || brand.description;
  brand.logo = logo || brand.logo;
  const updatedBrand = await brand.save();
  res.status(200).json({ success: true, brand: updatedBrand });
});
const deleteBrand = expressAsyncHandler(async (req, res) => {
  const brand = await Brand.findById(req.params.id);
  if (!brand) return res.status(404).json({ message: 'Brand not found' });
  await brand.deleteOne();
  res.status(200).json({ success: true, message: 'Brand deleted successfully' });
});

// ---------- REFUND ORDER MANAGEMENT ----------

// Update Admin Security
const updateAdminSecurity = expressAsyncHandler(async (req, res) => {
  const admin = await Admin.findById(req.admin._id);
  if (!admin) return res.status(404).json({ message: "Admin not found" });
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) return res.status(400).json({ message: "Please provide current and new passwords" });
  const isMatch = await bcrypt.compare(currentPassword, admin.password);
  if (!isMatch) return res.status(400).json({ message: "Current password is incorrect" });
  admin.password = newPassword;
  const updatedAdmin = await admin.save();
  res.status(200).json({ success: true, message: "Password updated successfully", admin: updatedAdmin });
});

const getAdminDashboardStats = expressAsyncHandler(async (req, res) => {
  const today = new Date(); today.setHours(0,0,0,0);
  const orders = await Order.find({});
  const todayOrders = orders.filter(order => new Date(order.createdAt) >= today);
  const yesterday = new Date(today); yesterday.setDate(yesterday.getDate()-1);
  const yesterdayOrders = orders.filter(order => new Date(order.createdAt) >= yesterday && new Date(order.createdAt) < today);
  const deliveredOrders = orders.filter(order => 
    order.status === "delivered" || 
    ["completed", "partially_delivered"].includes(order.parentStatus) ||
    (order.subOrders && order.subOrders.some(sub => ["delivered", "completed"].includes(sub.status)))
  ).length;

  const canceledOrders = orders.filter(order => 
    ["cancelled", "failed"].includes(order.status) || 
    ["cancelled", "payment_failed"].includes(order.parentStatus)
  ).length;

  const pendingOrders = orders.filter(order => {
    // Exclude if clearly delivered or cancelled
    if (["delivered", "cancelled", "failed"].includes(order.status)) return false;
    if (["completed", "partially_delivered", "cancelled", "payment_failed"].includes(order.parentStatus)) return false;
    
    // Include if pending/processing in any of the legacy/new status fields
    if (["pending", "confirmed", "processing", "shipped", "in_transit", "on_hold"].includes(order.status)) return true;
    if (["paid", "in_fulfillment", "awaiting_payment"].includes(order.parentStatus)) return true;
    if (order.subOrders && order.subOrders.some(sub => ["pending_acceptance", "accepted", "processing", "out_for_delivery"].includes(sub.status))) return true;

    return false;
  }).length;
  const validRevenueOrders = orders.filter(order => 
    !["cancelled", "failed", "payment_pending"].includes(order.status) && 
    !["cancelled", "payment_failed"].includes(order.parentStatus)
  );

  const todaySales = validRevenueOrders.filter(order => new Date(order.createdAt) >= today).reduce((sum,o)=> sum+o.totalPrice,0);
  const yesterdaySales = validRevenueOrders.filter(order => new Date(order.createdAt) >= yesterday && new Date(order.createdAt) < today).reduce((sum,o)=> sum+o.totalPrice,0);
  const thisMonthSales = validRevenueOrders.filter(o=> new Date(o.createdAt).getMonth() === new Date().getMonth()).reduce((sum,o)=> sum+o.totalPrice,0);
  const allTimeSales = validRevenueOrders.reduce((sum,o)=> sum+o.totalPrice,0);
  const totalDeliveryFees = validRevenueOrders.reduce((sum,o)=> sum+(o.shippingCost || 0),0);
  const avgOrderValue = validRevenueOrders.length ? (allTimeSales/validRevenueOrders.length).toFixed(2) : 0;
  
  const validProductIds = await Product.find().distinct("_id");
  const Sale = require("../models/saleModel");
  const validSaleIds = await Sale.find().distinct("_id");
  
  const validProductIdSet = new Set([...validProductIds, ...validSaleIds].map(id=>id.toString()));
  const productCountMap = {};
  for (const order of validRevenueOrders) {
    for (const item of order.items) {
      const productIdStr = item.productId?.toString();
      if (productIdStr && validProductIdSet.has(productIdStr)) productCountMap[productIdStr] = (productCountMap[productIdStr]||0)+item.quantity;
    }
  }
  let bestProductId=null, maxCount=0;
  for (const id in productCountMap) if (productCountMap[id]>maxCount) { bestProductId=id; maxCount=productCountMap[id]; }
  let bestSellingProductName="N/A";
  if (bestProductId) { 
    let product = await Product.findById(bestProductId).select("name"); 
    if(!product) product = await Sale.findById(bestProductId).select("name");
    if(product) bestSellingProductName=product.name; 
  }
  const officialProductCount = await Product.countDocuments({ isOfficialProduct: true, isActive: true });
  const officialRevenuePipeline = await Order.aggregate([
    { 
      $match: {
        status: { $nin: ["cancelled", "failed", "payment_pending"] },
        parentStatus: { $nin: ["cancelled", "payment_failed"] }
      }
    },
    { $unwind: "$items" },
    { $lookup: { from: "products", localField: "items.productId", foreignField: "_id", as: "prod" } },
    { $unwind: "$prod" },
    { $match: { "prod.isOfficialProduct": true } },
    { $group: { _id: null, revenue: { $sum: { $multiply: ["$items.price", "$items.quantity"] } } } },
  ]);
  const officialMonthlyRevenue = officialRevenuePipeline[0]?.revenue || 0;

  const activeDisputesList = await Dispute.find({ 
    status: { $in: ['open', 'vendor_response_pending', 'under_review', 'escalated'] } 
  }).populate('orderId', 'orderNumber paymentReference').sort({ createdAt: -1 }).limit(5).lean();

  const totalCampusOrders = await Order.countDocuments({ deliveryType: 'campus', hostelName: { $exists: true, $ne: "" } });
  const topHostelsAggregate = await Order.aggregate([
    { $match: { deliveryType: 'campus', hostelName: { $exists: true, $ne: "" } } },
    { $group: { _id: "$hostelName", count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: 3 }
  ]);
  const topHostels = topHostelsAggregate.map(h => ({ 
    name: h._id, 
    percentage: totalCampusOrders > 0 ? Math.round((h.count / totalCampusOrders) * 100) : 0 
  }));

  const legacyVendors = await Order.aggregate([
    { $match: { 
        vendorId: { $exists: true, $ne: null }, 
        status: { $nin: ["cancelled", "failed"] },
        $or: [
          { subOrders: { $exists: false } },
          { subOrders: { $size: 0 } }
        ]
    } },
    { $group: { 
        _id: "$vendorId", 
        totalRevenue: { $sum: "$totalPrice" }, 
        totalOrders: { $sum: 1 } 
    } },
    { $lookup: { from: "vendors", localField: "_id", foreignField: "_id", as: "vendorInfo" } },
    { $unwind: { path: "$vendorInfo", preserveNullAndEmptyArrays: true } }
  ]);

  const subOrderVendors = await Order.aggregate([
    { $unwind: "$subOrders" },
    { $match: { "subOrders.status": { $nin: ["rejected_by_vendor", "cancelled"] } } },
    { $group: { 
        _id: "$subOrders.vendorId", 
        name: { $first: "$subOrders.vendorName" }, 
        totalRevenue: { $sum: "$subOrders.subtotal" }, 
        totalOrders: { $sum: 1 } 
    } },
    { $lookup: { from: "vendors", localField: "_id", foreignField: "_id", as: "vendorInfo" } },
    { $unwind: { path: "$vendorInfo", preserveNullAndEmptyArrays: true } }
  ]);

  const vendorMap = {};
  for (const v of legacyVendors) {
    if (!v._id) continue;
    const id = v._id.toString();
    vendorMap[id] = { id, name: v.vendorInfo?.storeName || v.vendorInfo?.name || "Unknown Vendor", revenue: v.totalRevenue || 0, orders: v.totalOrders || 0 };
  }
  for (const v of subOrderVendors) {
    if (!v._id) continue;
    const id = v._id.toString();
    const realName = v.vendorInfo?.storeName || v.vendorInfo?.name || v.name || "Unknown Vendor";
    if (vendorMap[id]) {
      vendorMap[id].revenue += (v.totalRevenue || 0);
      vendorMap[id].orders += (v.totalOrders || 0);
      if (realName && realName !== "Vendor" && vendorMap[id].name === "Unknown Vendor" || vendorMap[id].name === "Vendor") {
        vendorMap[id].name = realName;
      }
    } else {
      vendorMap[id] = { id, name: realName === "Vendor" ? "Unknown Vendor" : realName, revenue: v.totalRevenue || 0, orders: v.totalOrders || 0 };
    }
  }

  const topVendors = Object.values(vendorMap).sort((a, b) => b.revenue - a.revenue).slice(0, 3);

  const productBoosts = await ProductBoost.find({ paidWith: 'paystack' }).lean();
  const totalBoostRevenue = productBoosts.reduce((sum, boost) => sum + (boost.pricePaid || 0), 0);

  res.status(200).json({
    ordersToday: todayOrders.length,
    deliveredOrders,
    pendingOrders,
    canceledOrders,
    todaySales,
    yesterdaySales,
    thisMonthSales,
    allTimeSales,
    avgOrderValue,
    bestSellingProduct: bestSellingProductName,
    // Phase 2: official vs vendor breakdown
    officialProducts: {
      count: officialProductCount,
      monthlyRevenue: officialMonthlyRevenue,
    },
    activeDisputes: activeDisputesList,
    topHostels,
    topVendors,
    totalDeliveryFees,
    totalBoostRevenue
  });
});

const getWeeklyTrends = expressAsyncHandler(async (req, res) => {
  const today = new Date();
  const last7Days = [];
  for (let i=6; i>=0; i--) { const date = new Date(today); date.setDate(today.getDate()-i); last7Days.push(date.toISOString().split("T")[0]); }
  const trends = await Promise.all(last7Days.map(async (dateStr) => {
    const start = new Date(dateStr); const end = new Date(start); end.setDate(end.getDate()+1);
    const orders = await Order.find({ createdAt: { $gte: start, $lt: end } });
    const totalSales = orders.reduce((sum,order)=> sum+order.totalPrice,0);
    return { date: dateStr, orders: orders.length, sales: totalSales };
  }));
  res.status(200).json({ trends });
});

// ========== APPROVE VENDOR (with payment check and subscription activation) ==========
const subscriptionService = require("../services/subscriptionService");

const approveVendor = expressAsyncHandler(async (req, res) => {
  console.log("\n========== APPROVE VENDOR ==========");
  console.log("Vendor ID:", req.params.id);
  try {
    const VendorPayment = require('../models/vendorPaymentModel');
    const VendorNotification = require('../models/vendorNotificationModel');
    const Notification = require('../models/notificationModel');
    const vendor = await Vendor.findById(req.params.id);
    if (!vendor) { console.log("❌ Vendor not found"); return res.status(404).json({ error: "Vendor not found" }); }
    console.log("✅ Vendor found:", vendor.email);
    const payment = await VendorPayment.findOne({ vendor: vendor._id, type: 'registration_fee', paymentStatus: 'completed' });
    const hasPaid = vendor.registrationFeePaid === true || (payment && payment.paymentStatus === 'completed');
    if (!hasPaid) { console.log("❌ Payment not completed"); return res.status(400).json({ error: "Registration fee not paid" }); }
    console.log("✅ Payment verified");
    vendor.status = "approved";
    await vendor.save();

    // Assign FREE subscription plan (vendor can upgrade from here)
    await subscriptionService.ensureFreeSubscription(vendor._id);

    if (payment && payment.approvalStatus === 'pending') {
      payment.approvalStatus = 'approved'; payment.approvedBy = req.admin?._id || null; payment.approvedAt = new Date();
      await payment.save();
      console.log("✅ Payment record approved");
    }
    try { await VendorNotification.create({ vendor: vendor._id, type: "account_approved", message: "✅ Account approved! You can now upgrade your subscription to start selling." }); } catch(e) { console.log("VendorNotification error:", e.message); }
    try { await Notification.create({ type: "vendor_approved", message: `${vendor.name} approved — FREE subscription assigned` }); } catch(e) { console.log("Notification error:", e.message); }

    // --- NEW: Send Vendor Approved Email ---
    sendVendorApprovedEmail(vendor.email, vendor.name).catch(err => console.error(err));

    res.status(200).json({ success: true, message: "Vendor approved with FREE plan", vendor: { _id: vendor._id, status: vendor.status } });
  } catch (error) { console.error("🔥 approveVendor CRASH:", error); res.status(500).json({ success: false, error: error.message }); }
});

// ========== APPROVE VENDOR PAYMENT (for /vendor-payments/:id/approve) ==========
const approveVendorPayment = expressAsyncHandler(async (req, res) => {
  const VendorPayment = require('../models/vendorPaymentModel');
  const payment = await VendorPayment.findById(req.params.id);
  if (!payment) return res.status(404).json({ error: 'Vendor payment not found' });
  if (payment.approvalStatus !== 'pending') return res.status(400).json({ error: `Payment is already ${payment.approvalStatus}` });
  // Re-use the same logic as approveVendor by calling it with the vendor ID from payment
  req.params.id = payment.vendor.toString();
  return approveVendor(req, res);
});

// ========== REJECT VENDOR ==========
const rejectVendor = expressAsyncHandler(async (req, res) => {
  const { reason } = req.body;
  const vendor = await Vendor.findByIdAndUpdate(req.params.id, { status: "rejected", rejectionReason: reason }, { new: true });
  if (!vendor) return res.status(404).json({ error: "Vendor not found" });
  await sendEmail({ to: vendor.email, subject: "Vendor Application Update", text: `Hi ${vendor.name}, your application was not approved. Reason: ${reason}` });
  res.status(200).json({ success: true, message: "Vendor rejected", vendor });
});

// ---------- NOTIFICATIONS ----------
const getAdminNotificationCount = expressAsyncHandler(async (req, res) => {
  const count = await Notification.countDocuments({ isRead: false });
  res.status(200).json({ count });
});
const getAdminNotifications = expressAsyncHandler(async (req, res) => {
  const notifications = await Notification.find().sort({ createdAt: -1 }).limit(20).lean();
  res.status(200).json(notifications);
});
const markNotificationAsRead = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;
  await Notification.findByIdAndUpdate(id, { isRead: true });
  res.status(200).json({ message: "Marked as read" });
});
const deleteAdminNotification = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;
  const deleted = await Notification.findByIdAndDelete(id);
  if (!deleted) return res.status(404).json({ message: "Notification not found" });
  res.status(200).json({ message: "Notification deleted successfully" });
});

// ---------- VENDOR PAYMENT MANAGEMENT ----------
const getPendingVendorPayments = expressAsyncHandler(async (req, res) => {
  const VendorPayment = require('../models/vendorPaymentModel');
  const payments = await VendorPayment.find({ approvalStatus: 'pending' }).populate('vendor', 'name email phoneNumber department matricNumber avatar').sort({ createdAt: -1 }).lean();
  res.status(200).json({ success: true, count: payments.length, payments });
});
const getAllVendorPayments = expressAsyncHandler(async (req, res) => {
  const VendorPayment = require('../models/vendorPaymentModel');
  const { status, approvalStatus, type } = req.query;
  let filter = {};
  if (status) filter.paymentStatus = status;
  if (approvalStatus) filter.approvalStatus = approvalStatus;
  if (type) filter.type = type;
  const payments = await VendorPayment.find(filter).populate('vendor', 'name email phoneNumber department matricNumber avatar status').sort({ createdAt: -1 }).lean();
  res.status(200).json({ success: true, count: payments.length, payments });
});
const getVendorPaymentById = expressAsyncHandler(async (req, res) => {
  const VendorPayment = require('../models/vendorPaymentModel');
  const payment = await VendorPayment.findById(req.params.id).populate('vendor').populate('approvedBy', 'name email');
  if (!payment) return res.status(404).json({ message: 'Vendor payment not found' });
  res.status(200).json({ success: true, payment });
});
const rejectVendorPayment = expressAsyncHandler(async (req, res) => {
  const VendorPayment = require('../models/vendorPaymentModel');
  const { reason } = req.body;
  if (!reason) return res.status(400).json({ error: 'Rejection reason is required' });
  const payment = await VendorPayment.findById(req.params.id);
  if (!payment) return res.status(404).json({ error: 'Vendor payment not found' });
  if (payment.approvalStatus !== 'pending') return res.status(400).json({ error: `Payment is already ${payment.approvalStatus}` });
  payment.approvalStatus = 'rejected';
  payment.rejectionReason = reason;
  payment.approvedBy = req.admin._id;
  await payment.save();
  const vendor = await Vendor.findById(payment.vendor);
  await VendorNotification.create({ vendor: payment.vendor, type: 'payment_rejected', message: `❌ Your registration fee payment was rejected. Reason: ${reason}\n\nPlease contact support for more information.` });
  await sendEmail({ to: vendor.email, subject: 'Vendor Registration Fee - Under Review', text: `Hi ${vendor.name},\n\nWe have reviewed your vendor registration fee payment and decided to reject it for the following reason:\n\n${reason}\n\nIf you believe this is an error or would like to dispute this decision, please contact our support team.\n\nBest regards,\nHaad Marketplace Admin` });
  await Notification.create({ type: 'vendor_rejected', message: `❌ Vendor ${vendor.name} payment was rejected. Reason: ${reason}` });
  res.status(200).json({ success: true, message: 'Vendor payment rejected', payment });
});
const getVendorPaymentStats = expressAsyncHandler(async (req, res) => {
  const VendorPayment = require('../models/vendorPaymentModel');
  const totalPayments = await VendorPayment.countDocuments();
  const completedPayments = await VendorPayment.countDocuments({ paymentStatus: 'completed' });
  const pendingApproval = await VendorPayment.countDocuments({ approvalStatus: 'pending' });
  const approvedPayments = await VendorPayment.countDocuments({ approvalStatus: 'approved' });
  const rejectedPayments = await VendorPayment.countDocuments({ approvalStatus: 'rejected' });
  const totalAmount = await VendorPayment.aggregate([{ $match: { paymentStatus: 'completed' } }, { $group: { _id: null, total: { $sum: '$amount' } } }]);
  res.status(200).json({ success: true, stats: { totalPayments, completedPayments, pendingApproval, approvedPayments, rejectedPayments, totalAmount: totalAmount[0]?.total || 0 } });
});
const getVendorsPendingApproval = expressAsyncHandler(async (req, res) => {
  const VendorPayment = require('../models/vendorPaymentModel');
  const payments = await VendorPayment.find({ paymentStatus: 'completed', approvalStatus: 'pending' }).populate('vendor', 'name email phoneNumber department matricNumber avatar status registrationFeePaid').sort({ createdAt: -1 }).lean();
  const vendorsData = payments.map(payment => ({ vendorId: payment.vendor._id, vendorName: payment.vendor.name, vendorEmail: payment.vendor.email, vendorPhone: payment.vendor.phoneNumber, vendorDepartment: payment.vendor.department, vendorMatricNumber: payment.vendor.matricNumber, vendorAvatar: payment.vendor.avatar, vendorStatus: payment.vendor.status, paymentId: payment._id, paymentAmount: payment.amount, paymentDate: payment.createdAt, paymentReference: payment.paystackReference }));
  res.status(200).json({ success: true, count: vendorsData.length, vendors: vendorsData });
});

// ========== EXPORTS ==========
// ─── Clerk-Synced Admin Endpoint ─────────────────────────────────────────────

/**
 * GET /api/admin/me
 * Returns the full admin profile for the currently authenticated Clerk user.
 * Admin accounts must be PRE-CREATED by a super-admin — auto-creation is intentionally
 * disabled for security. Only Clerk users whose email matches an existing Admin
 * record (with clerkUserId bound) can access the admin panel.
 * Protected by isAdmin middleware.
 */
const getCurrentAdmin = expressAsyncHandler(async (req, res) => {
  const admin = req.admin; // set by isAdmin middleware

  if (!admin) {
    return res.status(404).json({ error: "Admin not found" });
  }

  res.status(200).json({
    success: true,
    admin: {
      _id: admin._id,
      clerkId: admin.clerkUserId,
      name: admin.name,
      email: admin.email,
      avatar: admin.avatar,
      role: admin.role,
      phoneNumber: admin.phoneNumber,
      createdAt: admin.createdAt,
    },
  });
});

/**
 * POST /api/admin/link-clerk
 * Links a Clerk userId to an existing admin account (by email).
 * Called once when an existing admin first logs in via Clerk.
 * This is NOT auto-called — requires the admin to exist in MongoDB first.
 */
const linkAdminClerkId = expressAsyncHandler(async (req, res) => {
  const clerkUserId = req.auth?.userId;
  if (!clerkUserId) {
    return res.status(401).json({ error: "Clerk user ID missing" });
  }

  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ error: "Email is required" });
  }

  const admin = await Admin.findOne({ email });
  if (!admin) {
    return res.status(404).json({
      error: "No admin account found with this email. Contact your super-admin.",
    });
  }

  if (admin.clerkUserId && admin.clerkUserId !== clerkUserId) {
    return res.status(409).json({ error: "This admin account is already linked to a different Clerk user." });
  }

  admin.clerkUserId = clerkUserId;
  await admin.save();

  res.status(200).json({
    success: true,
    message: "Admin account linked to Clerk successfully",
    admin: {
      _id: admin._id,
      clerkId: admin.clerkUserId,
      name: admin.name,
      email: admin.email,
      role: admin.role,
    },
  });
});

// Analytics Overview
const getAnalyticsOverview = expressAsyncHandler(async (req, res) => {
  try {
    // 1. Sales Data (Last 6 Months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1);
    sixMonthsAgo.setHours(0,0,0,0);

    const salesAggr = await Order.aggregate([
      { $match: { createdAt: { $gte: sixMonthsAgo }, status: { $nin: ['cancelled', 'failed', 'refunded', 'returned'] } } },
      { $group: {
          _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
          sales: { $sum: '$totalPrice' },
          orders: { $sum: 1 }
      }},
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const salesData = salesAggr.map(item => ({
      name: monthNames[item._id.month - 1],
      sales: item.sales,
      orders: item.orders
    }));

    // 2. Categories Data (Top 4 by Revenue)
    const categoryAggr = await Order.aggregate([
      { $match: { status: { $nin: ['cancelled', 'failed', 'refunded', 'returned'] } } },
      { $unwind: "$items" },
      { $lookup: {
          from: "products",
          localField: "items.productId",
          foreignField: "_id",
          as: "product"
      }},
      { $unwind: "$product" },
      { $lookup: {
          from: "maincategories",
          localField: "product.mainCategory",
          foreignField: "_id",
          as: "category"
      }},
      { $unwind: "$category" },
      { $group: {
          _id: "$category.name",
          value: { $sum: { $multiply: ["$items.price", "$items.quantity"] } }
      }},
      { $sort: { value: -1 } },
      { $limit: 4 }
    ]);

    const categoriesData = categoryAggr.map(item => ({
      name: item._id,
      value: item.value
    }));

    // 3. User Growth (Last 4 Weeks)
    const fourWeeksAgo = new Date();
    fourWeeksAgo.setDate(fourWeeksAgo.getDate() - 28);
    fourWeeksAgo.setHours(0,0,0,0);

    const getWeekIndex = (date) => {
      const diffTime = Math.abs(date - fourWeeksAgo);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
      const week = Math.floor(diffDays / 7) + 1;
      return week > 4 ? 4 : week; // clamp to week 4
    };

    const newUsers = await User.find({ createdAt: { $gte: fourWeeksAgo } }).select("createdAt");
    const newVendors = await Vendor.find({ createdAt: { $gte: fourWeeksAgo } }).select("createdAt");
    
    // Check if DeliveryPerson exists since it's not imported at the top
    let newDrivers = [];
    try {
      const DeliveryPerson = require('../models/deliveryPersonModel');
      newDrivers = await DeliveryPerson.find({ createdAt: { $gte: fourWeeksAgo } }).select("createdAt");
    } catch (err) {
      console.log("DeliveryPerson model not found or error fetching", err.message);
    }

    const growthMap = {
      1: { buyers: 0, vendors: 0, drivers: 0 },
      2: { buyers: 0, vendors: 0, drivers: 0 },
      3: { buyers: 0, vendors: 0, drivers: 0 },
      4: { buyers: 0, vendors: 0, drivers: 0 }
    };

    newUsers.forEach(u => {
      const w = getWeekIndex(new Date(u.createdAt));
      if (growthMap[w]) growthMap[w].buyers++;
    });
    newVendors.forEach(v => {
      const w = getWeekIndex(new Date(v.createdAt));
      if (growthMap[w]) growthMap[w].vendors++;
    });
    newDrivers.forEach(d => {
      const w = getWeekIndex(new Date(d.createdAt));
      if (growthMap[w]) growthMap[w].drivers++;
    });

    const userGrowthData = [
      { name: 'Week 1', ...growthMap[1] },
      { name: 'Week 2', ...growthMap[2] },
      { name: 'Week 3', ...growthMap[3] },
      { name: 'Week 4', ...growthMap[4] },
    ];

    res.status(200).json({
      success: true,
      data: {
        salesData,
        categoriesData,
        userGrowthData
      }
    });

  } catch (error) {
    console.error("Error in getAnalyticsOverview:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = {
    registerAdmin, loginAdmin, logoutAdmin,
    forgotPasswordAdmin, resetPasswordAdmin,
    getAdminProfile, updateAdminProfile,
    getAllUsers, getUserById, updateUser, deleteUser,
    getAllVendors, getVendorById, updateVendor, deleteVendor, blockVendor, unblockVendor,
    getAllOrders, getOrderById, deleteOrder, updateOrderStatus, updateOrder, getUserOrders,
    createProduct, getAllProducts, getProductById, editProduct, deleteProduct,
    archiveOfficialProduct, publishOfficialProduct, duplicateOfficialProduct, getOfficialProductAnalytics,
    getAllCategories, addCategory, getCategoryById, editCategory, deleteCategory,
    getAllSubCategories, createSubCategory, getSubCategoryById, updateSubCategory, deleteSubCategory,
    getAllSubSubCategories, createSubSubCategory, getSubSubCategoryById, updateSubSubCategory, deleteSubSubCategory,
    getAllCoupons, getCouponById, addCoupon, updateCoupon, deleteCoupon,
    getAllSales, getSaleById, createSale, updateSale, deleteSale,
    createBrand, getAllBrands, getBrandById, updateBrand, deleteBrand,
    updateAdminSecurity, getAdminDashboardStats, getWeeklyTrends, getAnalyticsOverview,
    getAdminNotificationCount, getAdminNotifications, markNotificationAsRead, deleteAdminNotification,
    approveVendor, rejectVendor,
    getPendingVendorPayments, getAllVendorPayments, getVendorPaymentById, approveVendorPayment, rejectVendorPayment,
    getVendorPaymentStats, getVendorsPendingApproval,
    getCurrentAdmin, linkAdminClerkId,
};


`


# FILE: controllers\adminFinanceController.js

`javascript
const expressAsyncHandler = require("express-async-handler");
const Wallet = require("../models/walletModel");
const WalletTransaction = require("../models/walletTransactionModel");
const WithdrawalRequest = require("../models/withdrawalRequestModel");
const Order = require("../models/orderModel");
const { initiateTransfer } = require("../utils/paystack"); // We'll create this next

// @desc    Get finance summary stats
// @route   GET /api/admin/finance/summary
// @access  Private/Admin
const getFinanceSummary = expressAsyncHandler(async (req, res) => {
  // Aggregate from wallets
  const wallets = await Wallet.find({});
  let totalPendingPayouts = 0;
  let totalCommissionDeducted = 0;
  
  wallets.forEach(w => {
    totalPendingPayouts += w.balance;
    totalCommissionDeducted += w.totalCommissionDeducted;
  });

  const availablePlatformBalance = totalCommissionDeducted; // Simple assumption for now

  res.status(200).json({
    success: true,
    data: {
      totalRevenue: totalCommissionDeducted,
      pendingPayouts: totalPendingPayouts,
      availablePlatformBalance,
    }
  });
});

// @desc    Get withdrawal requests
// @route   GET /api/admin/finance/withdrawal-requests
// @access  Private/Admin
const getWithdrawalRequests = expressAsyncHandler(async (req, res) => {
  const { status, limit = 50, page = 1 } = req.query;
  const query = {};
  if (status) query.status = status;

  const requests = await WithdrawalRequest.find(query)
    .populate("vendorId", "name email")
    .sort({ createdAt: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);

  const count = await WithdrawalRequest.countDocuments(query);

  res.status(200).json({
    success: true,
    data: requests,
    totalPages: Math.ceil(count / limit),
    currentPage: page
  });
});

// @desc    Get all wallet transactions (ledger)
// @route   GET /api/admin/finance/transactions
// @access  Private/Admin
const getLedger = expressAsyncHandler(async (req, res) => {
  const { limit = 100, page = 1 } = req.query;
  
  const transactions = await WalletTransaction.find({})
    .populate("walletId")
    .sort({ createdAt: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);

  const count = await WalletTransaction.countDocuments({});

  res.status(200).json({
    success: true,
    data: transactions,
    totalPages: Math.ceil(count / limit),
    currentPage: page
  });
});

// @desc    Approve a single withdrawal
// @route   POST /api/admin/finance/withdrawals/:id/approve
// @access  Private/Admin
const approveWithdrawal = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;
  
  const request = await WithdrawalRequest.findById(id);
  if (!request) return res.status(404).json({ message: "Withdrawal not found" });
  if (request.status !== "pending") {
    return res.status(400).json({ message: "Withdrawal is not pending" });
  }

  // Find transaction to update status
  const transaction = await WalletTransaction.findOne({ referenceId: request._id.toString() });

  try {
    // Attempt Paystack Transfer
    const transfer = await initiateTransfer({
      amount: request.amount,
      recipientCode: request.bankAccountDetails.recipientCode,
      reason: `AbuadSupply Payout ${request.reference}`,
      reference: request.reference,
    });

    request.status = "processing"; // Webhook will set to paid
    request.paystackTransferId = transfer.transfer_code;
    request.processedBy = req.admin._id;
    request.processedAt = new Date();
    await request.save();

    res.status(200).json({ success: true, message: "Transfer initiated successfully", data: request });
  } catch (error) {
    console.error("Transfer error:", error);
    request.status = "failed";
    request.adminNotes = `Transfer failed: ${error.message}`;
    await request.save();

    if (transaction) {
      transaction.status = "failed";
      await transaction.save();
    }

    // Refund wallet
    const wallet = await Wallet.findOne({ vendor: request.vendorId });
    if (wallet) {
      wallet.balance += request.amount;
      wallet.totalWithdrawn -= request.amount;
      await wallet.save();
    }

    res.status(500).json({ success: false, message: "Failed to initiate transfer", error: error.message });
  }
});

// @desc    Reject a withdrawal
// @route   POST /api/admin/finance/withdrawals/:id/reject
// @access  Private/Admin
const rejectWithdrawal = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;
  const { reason } = req.body;
  
  const request = await WithdrawalRequest.findById(id);
  if (!request) return res.status(404).json({ message: "Withdrawal not found" });
  if (request.status !== "pending") {
    return res.status(400).json({ message: "Withdrawal is not pending" });
  }

  request.status = "cancelled";
  request.adminNotes = `Rejected by Admin: ${reason}`;
  request.processedBy = req.admin._id;
  request.processedAt = new Date();
  await request.save();

  // Find transaction to update status
  const transaction = await WalletTransaction.findOne({ referenceId: request._id.toString() });
  if (transaction) {
    transaction.status = "cancelled";
    await transaction.save();
  }

  // Refund wallet
  const wallet = await Wallet.findOne({ vendor: request.vendorId });
  if (wallet) {
    wallet.balance += request.amount;
    wallet.totalWithdrawn -= request.amount;
    await wallet.save();
  }

  res.status(200).json({ success: true, message: "Withdrawal rejected and refunded to wallet" });
});

// @desc    Bulk approve withdrawals
// @route   POST /api/admin/finance/withdrawals/bulk-approve
// @access  Private/Admin
const bulkApproveWithdrawals = expressAsyncHandler(async (req, res) => {
  const { ids } = req.body;
  if (!ids || !Array.isArray(ids)) {
    return res.status(400).json({ message: "Provide an array of IDs" });
  }

  const results = { successCount: 0, failCount: 0, errors: [] };

  for (const id of ids) {
    try {
      const request = await WithdrawalRequest.findById(id);
      if (request && request.status === "pending") {
        const transfer = await initiateTransfer({
          amount: request.amount,
          recipientCode: request.bankAccountDetails.recipientCode,
          reason: `AbuadSupply Payout ${request.reference}`,
          reference: request.reference,
        });

        request.status = "processing";
        request.paystackTransferId = transfer.transfer_code;
        request.processedBy = req.admin._id;
        request.processedAt = new Date();
        await request.save();
        
        results.successCount++;
      } else {
        results.failCount++;
        results.errors.push(`ID ${id}: Not found or not pending`);
      }
    } catch (err) {
      results.failCount++;
      results.errors.push(`ID ${id}: ${err.message}`);
    }
  }

  res.status(200).json({ success: true, message: "Bulk approval complete", results });
});

// @desc    Force reverse a cleared transaction
// @route   POST /api/admin/finance/transactions/:id/force-reverse
// @access  Private/SuperAdmin
const forceReverseTransaction = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;
  const { reason } = req.body;

  const transaction = await WalletTransaction.findById(id);
  if (!transaction) return res.status(404).json({ message: "Transaction not found" });

  if (transaction.type !== "sale" || transaction.status !== "cleared") {
    return res.status(400).json({ message: "Can only reverse cleared sale transactions" });
  }

  const wallet = await Wallet.findById(transaction.walletId);
  if (!wallet) return res.status(404).json({ message: "Wallet not found" });

  // Reverse logic
  wallet.balance -= transaction.netAmount; // This could go negative, which is correct for a chargeback
  wallet.totalEarned -= transaction.netAmount;
  await wallet.save();

  transaction.status = "cancelled";
  transaction.description += ` | FORCE REVERSED: ${reason}`;
  await transaction.save();

  // Create adjustment transaction for ledger history
  await WalletTransaction.create({
    walletId: wallet._id,
    type: "adjustment",
    amount: -transaction.netAmount,
    netAmount: -transaction.netAmount,
    referenceId: transaction.referenceId,
    description: `Force reversal of tx ${transaction._id}: ${reason}`,
    status: "completed",
    balanceAfter: wallet.balance,
  });

  res.status(200).json({ success: true, message: "Transaction reversed successfully" });
});

module.exports = {
  getFinanceSummary,
  getWithdrawalRequests,
  getLedger,
  approveWithdrawal,
  rejectWithdrawal,
  bulkApproveWithdrawals,
  forceReverseTransaction
};

`


# FILE: controllers\adminServiceController.js

`javascript
const asyncHandler = require('express-async-handler');
const Service = require('../models/serviceModel');
const uploadImages = require('../utils/uploadImages');
const cloudinary = require('../utils/cloudinary');

// Helper to normalize phone numbers
const normalizePhoneNumber = (phone) => {
  // Remove all non-digit characters
  let digits = phone.replace(/\D/g, '');
  
  // If it's a Nigerian local number starting with 0, replace with 234
  if (digits.length === 11 && digits.startsWith('0')) {
    digits = '234' + digits.substring(1);
  }
  
  return digits;
};

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN: Create a new service
// POST /api/admin/services
// ─────────────────────────────────────────────────────────────────────────────
const createService = asyncHandler(async (req, res) => {
  const { title, category, description, phoneNumber, startingPrice, isActive } = req.body;

  if (!title || !category || !description || !phoneNumber || !startingPrice) {
    res.status(400);
    throw new Error('Title, category, description, phoneNumber, and startingPrice are required');
  }

  // Handle single image upload
  const imageFiles = req.files || [];
  if (imageFiles.length === 0) {
    res.status(400);
    throw new Error('An image is required for a service.');
  }

  const uploadedImages = await uploadImages(imageFiles);

  const service = await Service.create({
    title,
    category,
    description,
    phoneNumber: normalizePhoneNumber(phoneNumber),
    startingPrice: Number(startingPrice),
    isActive: isActive !== undefined ? isActive : true,
    image: {
      url: uploadedImages[0].url,
      publicId: uploadedImages[0].public_id,
    },
    createdBy: req.admin?._id,
  });

  res.status(201).json({ success: true, service });
});

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN: Update an existing service
// PUT /api/admin/services/:id
// ─────────────────────────────────────────────────────────────────────────────
const updateService = asyncHandler(async (req, res) => {
  const serviceId = req.params.id;
  const service = await Service.findById(serviceId);

  if (!service) {
    res.status(404);
    throw new Error('Service not found');
  }

  const { title, category, description, phoneNumber, startingPrice, isActive } = req.body;

  if (title) service.title = title;
  if (category) service.category = category;
  if (description) service.description = description;
  if (phoneNumber) service.phoneNumber = normalizePhoneNumber(phoneNumber);
  if (startingPrice) service.startingPrice = Number(startingPrice);
  if (isActive !== undefined) service.isActive = isActive;

  // Handle new image upload
  const imageFiles = req.files || [];
  if (imageFiles.length > 0) {
    // Delete old image from Cloudinary
    if (service.image && service.image.publicId) {
      await cloudinary.uploader.destroy(service.image.publicId);
    }
    const uploadedImages = await uploadImages(imageFiles);
    service.image = {
      url: uploadedImages[0].url,
      publicId: uploadedImages[0].public_id,
    };
  }

  const updatedService = await service.save();

  res.status(200).json({ success: true, service: updatedService });
});

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN: Delete a service
// DELETE /api/admin/services/:id
// ─────────────────────────────────────────────────────────────────────────────
const deleteService = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id);

  if (!service) {
    res.status(404);
    throw new Error('Service not found');
  }

  // Delete image from Cloudinary
  if (service.image && service.image.publicId) {
    await cloudinary.uploader.destroy(service.image.publicId);
  }

  await Service.findByIdAndDelete(req.params.id);

  res.status(200).json({ success: true, message: 'Service deleted successfully' });
});

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN: Toggle service status (isActive)
// PATCH /api/admin/services/:id/toggle
// ─────────────────────────────────────────────────────────────────────────────
const toggleServiceStatus = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id);

  if (!service) {
    res.status(404);
    throw new Error('Service not found');
  }

  service.isActive = !service.isActive;
  await service.save();

  res.status(200).json({ success: true, isActive: service.isActive, message: `Service ${service.isActive ? 'activated' : 'deactivated'}` });
});

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN: Get all services (includes inactive)
// GET /api/admin/services
// ─────────────────────────────────────────────────────────────────────────────
const getAllServicesAdmin = asyncHandler(async (req, res) => {
  const services = await Service.find().sort('-createdAt').populate('createdBy', 'name email');
  res.status(200).json({ success: true, services });
});

module.exports = {
  createService,
  updateService,
  deleteService,
  toggleServiceStatus,
  getAllServicesAdmin,
};

`


# FILE: controllers\adminSubscriptionController.js

`javascript
const expressAsyncHandler = require("express-async-handler");
const mongoose = require("mongoose");
const SubscriptionPlan = require("../models/subscriptionPlanModel");
const VendorSubscription = require("../models/vendorSubscriptionModel");
const SubscriptionPayment = require("../models/subscriptionPaymentModel");
const SubscriptionHistory = require("../models/subscriptionHistoryModel");
const Vendor = require("../models/vendorModel");
const subscriptionService = require("../services/subscriptionService");

// ─── CRUD Subscription Plans ─────────────────────────────────
const getAllPlans = expressAsyncHandler(async (req, res) => {
  const plans = await SubscriptionPlan.find().sort({ sortOrder: 1 });
  res.status(200).json({ success: true, plans });
});

const createPlan = expressAsyncHandler(async (req, res) => {
  const plan = await SubscriptionPlan.create(req.body);
  res.status(201).json({ success: true, plan });
});

const updatePlan = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;
  const plan = await SubscriptionPlan.findByIdAndUpdate(id, req.body, { new: true, runValidators: true });
  if (!plan) return res.status(404).json({ error: "Plan not found" });
  res.status(200).json({ success: true, plan });
});

const deletePlan = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;
  const plan = await SubscriptionPlan.findByIdAndDelete(id);
  if (!plan) return res.status(404).json({ error: "Plan not found" });
  // Downgrade all vendors on this plan to FREE
  const freePlan = await SubscriptionPlan.findOne({ slug: "free" });
  if (freePlan) {
    const affected = await VendorSubscription.updateMany(
      { plan: id },
      { plan: freePlan._id, planSlug: "free" }
    );
    console.log(`Downgraded ${affected.modifiedCount} vendors to FREE after plan deletion`);
  }
  res.status(200).json({ success: true, message: "Plan deleted" });
});

// ─── Vendor Subscription Management ─────────────────────────
const getAllVendorSubscriptions = expressAsyncHandler(async (req, res) => {
  const { status, planSlug, page = 1, limit = 50 } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (planSlug) filter.planSlug = planSlug;

  const skip = (page - 1) * limit;
  const [subscriptions, total] = await Promise.all([
    VendorSubscription.find(filter)
      .populate("vendor", "name email phoneNumber avatar status")
      .populate("plan", "name monthlyPrice rankingMultiplier")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit))
      .lean(),
    VendorSubscription.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    subscriptions,
    pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / limit) },
  });
});

const getVendorSubscriptionById = expressAsyncHandler(async (req, res) => {
  const sub = await VendorSubscription.findById(req.params.id)
    .populate("vendor", "name email phoneNumber avatar status")
    .populate("plan", "name monthlyPrice yearlyPrice rankingMultiplier");
  if (!sub) return res.status(404).json({ error: "Subscription not found" });
  res.status(200).json({ success: true, subscription: sub });
});

const adminUpdateVendorSubscription = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;
  const { planSlug, status, billingCycle, autoRenew } = req.body;

  const sub = await VendorSubscription.findById(id);
  if (!sub) return res.status(404).json({ error: "Subscription not found" });

  if (planSlug && planSlug !== sub.planSlug) {
    const plan = await SubscriptionPlan.findOne({ slug: planSlug });
    if (!plan) return res.status(400).json({ error: "Invalid plan" });
    sub.plan = plan._id;
    sub.planSlug = plan.slug;
    sub.productLimits = {
      maxProducts: plan.productLimit,
      maxSponsoredSlots: plan.maxSponsoredSlots,
    };
    sub.features = {
      sponsoredEligibility: plan.sponsoredEligibility,
      homepageVisibility: plan.homepageVisibility,
      advancedAnalytics: plan.advancedAnalytics,
      prioritySearch: plan.prioritySearch,
      dedicatedSupport: plan.dedicatedSupport,
      earlyAccess: plan.earlyAccess,
      featuredSlotGuaranteed: plan.featuredSlotGuaranteed,
      permanentSponsored: plan.permanentSponsored,
    };
    await subscriptionService.recordHistory(sub.vendor, sub._id, {
      action: "plan_updated_by_admin",
      fromPlan: { slug: sub.planSlug, name: sub.planSlug.toUpperCase() },
      toPlan: { slug: plan.slug, name: plan.name },
      fromStatus: sub.status,
      toStatus: status || sub.status,
      changedBy: "admin",
      adminId: req.admin._id,
    });
    // Update vendor model
    await Vendor.findByIdAndUpdate(sub.vendor, { "subscription.plan": plan.slug });
  }

  if (status) sub.status = status;
  if (billingCycle) sub.billingCycle = billingCycle;
  if (autoRenew !== undefined) sub.autoRenew = autoRenew;

  await sub.save();
  res.status(200).json({ success: true, subscription: sub });
});

const forceDowngrade = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;
  const sub = await VendorSubscription.findById(id);
  if (!sub) return res.status(404).json({ error: "Subscription not found" });
  await subscriptionService.handleExpiry(sub);
  res.status(200).json({ success: true, message: `Vendor ${sub.vendor} downgraded to FREE` });
});

const suspendSubscription = expressAsyncHandler(async ( req, res) => {
  const { id } = req.params;
  const sub = await VendorSubscription.findById(id);
  if (!sub) return res.status(404).json({ error: "Subscription not found" });
  sub.status = "suspended";
  await sub.save();
  await subscriptionService.recordHistory(sub.vendor, sub._id, {
    action: "suspended",
    fromStatus: "active",
    toStatus: "suspended",
    changedBy: "admin",
    adminId: req.admin._id,
  });
  res.status(200).json({ success: true, message: "Subscription suspended", subscription: sub });
});

// ─── Revenue Analytics ───────────────────────────────────────
const getRevenueAnalytics = expressAsyncHandler(async (req, res) => {
  const { startDate, endDate } = req.query;
  const start = startDate ? new Date(startDate) : new Date(new Date().setMonth(new Date().getMonth() - 1));
  const end = endDate ? new Date(endDate) : new Date();

  const [revenueByPlan, totalRevenueResult, planDistribution, recentPayments] = await Promise.all([
    SubscriptionPayment.aggregate([
      { $match: { paymentStatus: "completed", paidAt: { $gte: start, $lte: end } } },
      { $group: { _id: "$planSlug", total: { $sum: "$amount" }, count: { $sum: 1 } } },
      { $sort: { total: -1 } },
    ]),
    SubscriptionPayment.aggregate([
      { $match: { paymentStatus: "completed" } },
      { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } },
    ]),
    VendorSubscription.aggregate([
      { $group: { _id: "$planSlug", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    SubscriptionPayment.find({ paymentStatus: "completed" })
      .populate("vendor", "name email")
      .sort({ createdAt: -1 })
      .limit(20)
      .lean(),
  ]);

  const monthlyRevenue = await SubscriptionPayment.aggregate([
    { $match: { paymentStatus: "completed", paidAt: { $type: "date" } } },
    {
      $group: {
        _id: { year: { $year: "$paidAt" }, month: { $month: "$paidAt" } },
        total: { $sum: "$amount" },
        count: { $sum: 1 },
      },
    },
    { $sort: { "_id.year": -1, "_id.month": -1 } },
    { $limit: 12 },
  ]);

  res.status(200).json({
    success: true,
    analytics: {
      totalRevenue: totalRevenueResult[0]?.total || 0,
      totalTransactions: totalRevenueResult[0]?.count || 0,
      revenueByPlan,
      planDistribution,
      monthlyRevenue: monthlyRevenue.map((m) => ({
        month: `${m._id.year}-${String(m._id.month).padStart(2, "0")}`,
        total: m.total,
        count: m.count,
      })),
      recentPayments,
    },
  });
});

// ─── Subscription History Log ────────────────────────────────
const getSubscriptionHistory = expressAsyncHandler(async (req, res) => {
  const { vendorId, limit = 100 } = req.query;
  const filter = {};
  if (vendorId) filter.vendor = vendorId;
  const history = await SubscriptionHistory.find(filter)
    .populate("vendor", "name email")
    .sort({ createdAt: -1 })
    .limit(Number(limit))
    .lean();
  res.status(200).json({ success: true, history });
});

// ─── Dashboard Stats ─────────────────────────────────────────
const getSubscriptionDashboardStats = expressAsyncHandler(async (req, res) => {
  const totalActiveSubscriptions = await VendorSubscription.countDocuments({ status: "active" });
  const totalGracePeriod = await VendorSubscription.countDocuments({ status: "grace_period" });
  const totalExpired = await VendorSubscription.countDocuments({ status: "expired" });
  const vendorsOnPaidPlans = await VendorSubscription.countDocuments({
    planSlug: { $in: ["starter", "growth", "business", "premium"] },
    status: "active",
  });
  const vendorsOnFree = await VendorSubscription.countDocuments({ planSlug: "free", status: "active" });

  const revenueThisMonth = await SubscriptionPayment.aggregate([
    {
      $match: {
        paymentStatus: "completed",
        paidAt: {
          $gte: new Date(new Date().setDate(1)),
          $lte: new Date(),
        },
      },
    },
    { $group: { _id: null, total: { $sum: "$amount" } } },
  ]);

  res.status(200).json({
    success: true,
    stats: {
      totalActiveSubscriptions,
      totalGracePeriod,
      totalExpired,
      vendorsOnPaidPlans,
      vendorsOnFree,
      revenueThisMonth: revenueThisMonth[0]?.total || 0,
      totalPlans: await SubscriptionPlan.countDocuments(),
    },
  });
});

module.exports = {
  getAllPlans,
  createPlan,
  updatePlan,
  deletePlan,
  getAllVendorSubscriptions,
  getVendorSubscriptionById,
  adminUpdateVendorSubscription,
  forceDowngrade,
  suspendSubscription,
  getRevenueAnalytics,
  getSubscriptionHistory,
  getSubscriptionDashboardStats,
};

`


# FILE: controllers\boostController.js

`javascript
const asyncHandler = require("express-async-handler");
const axios = require("axios");
const Vendor = require("../models/vendorModel");
const Product = require("../models/productModel");
const ProductBoost = require("../models/productBoostModel");
const SiteSetting = require("../models/siteSettingModel");
const Sale = require("../models/saleModel");

// Helper to get boost tiers
const getBoostTiers = async () => {
  const settings = await SiteSetting.findOne();
  return settings?.boostTiers || {
    basic: { price: 1000, durationDays: 7, rankingBonus: 25000, label: "Boosted" },
    standard: { price: 1800, durationDays: 14, rankingBonus: 50000, label: "Popular" },
    premium: { price: 3500, durationDays: 30, rankingBonus: 100000, label: "Featured" }
  };
};

/**
 * Initiate Paystack payment for a product boost
 * Route: POST /api/boosts/initiate
 * Access: Private (Vendor)
 */
const initiateBoostPayment = asyncHandler(async (req, res) => {
  const { productId, tier } = req.body;
  const vendorId = req.vendor._id;

  if (!productId) {
    res.status(400);
    throw new Error("Product ID is required");
  }

  let product = await Product.findOne({ _id: productId, vendorId });
  let isSale = false;
  if (!product) {
    product = await Sale.findOne({ _id: productId, vendorId });
    if (product) {
      isSale = true;
    }
  }

  if (!product) {
    res.status(404);
    throw new Error(`Product or Sale not found or doesn't belong to you. productId: ${productId}, vendorId: ${vendorId}`);
  }

  // Prevent double initiation if already actively boosted
  if (product.activeBoost && product.activeBoost.status === 'active' && new Date(product.activeBoost.expiresAt) > new Date()) {
    res.status(400);
    throw new Error("Item is already boosted. Please wait for current boost to expire.");
  }

  const boostTiers = await getBoostTiers();
  const selectedTier = boostTiers[tier];
  if (!selectedTier) {
    res.status(400);
    throw new Error("Invalid boost tier selected");
  }

  const vendor = await Vendor.findById(vendorId);

  // Initialize Paystack
  const amountInKobo = selectedTier.price * 100;
  
  try {
    const response = await axios.post(
      "https://api.paystack.co/transaction/initialize",
      {
        email: vendor.email,
        amount: amountInKobo,
        callback_url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/vendor/promotions`,
        metadata: {
          paymentType: "product_boost",
          vendorId: vendor._id.toString(),
          productId: product._id.toString(),
          itemType: isSale ? "sale" : "product",
          tier,
          pricePaid: selectedTier.price,
          rankingBonus: selectedTier.rankingBonus,
          durationDays: selectedTier.durationDays,
          label: selectedTier.label
        }
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
          "Content-Type": "application/json"
        }
      }
    );

    res.status(200).json({
      success: true,
      authorizationUrl: response.data.data.authorization_url,
      reference: response.data.data.reference
    });
  } catch (error) {
    console.error("Paystack Init Error:", error.response?.data || error.message);
    res.status(500);
    throw new Error("Payment gateway error");
  }
});

/**
 * Purchase a product boost using a Promo Credit
 * Route: POST /api/boosts/credit
 * Access: Private (Vendor)
 */
const purchaseBoostWithCredit = asyncHandler(async (req, res) => {
  const { productId } = req.body;
  const vendorId = req.vendor._id;
  const tier = "basic"; // Credits are strictly for the basic tier

  let product = await Product.findOne({ _id: productId, vendorId });
  let isSale = false;
  if (!product) {
    product = await Sale.findOne({ _id: productId, vendorId });
    if (product) {
      isSale = true;
    }
  }

  if (!product) {
    res.status(404);
    throw new Error("Product or Sale not found or doesn't belong to you");
  }

  // Prevent double initiation if already actively boosted
  if (product.activeBoost && product.activeBoost.status === 'active' && new Date(product.activeBoost.expiresAt) > new Date()) {
    res.status(400);
    throw new Error("Item is already boosted.");
  }

  const boostTiers = await getBoostTiers();
  const selectedTier = boostTiers[tier];

  // ATOMIC DEDUCTION to prevent double-spending
  const vendor = await Vendor.findOneAndUpdate(
    { _id: vendorId, promoCredits: { $gte: 1 } },
    { $inc: { promoCredits: -1 } },
    { new: true }
  );

  if (!vendor) {
    res.status(400);
    throw new Error("Insufficient promo credits or concurrent transaction error");
  }

  // Calculate expiration
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + selectedTier.durationDays);

  // Log the boost
  await ProductBoost.create({
    vendorId,
    productId,
    tier,
    pricePaid: 0,
    rankingBonus: selectedTier.rankingBonus,
    paidWith: 'promo_credit',
    expiresAt,
    status: 'active'
  });

  // Update product activeBoost
  product.activeBoost = {
    tier,
    label: selectedTier.label,
    rankingBonus: selectedTier.rankingBonus,
    expiresAt,
    status: 'active'
  };
  await product.save();

  res.status(200).json({
    success: true,
    message: "Boost activated using promo credit!",
    promoCreditsRemaining: vendor.promoCredits,
    product
  });
});

/**
 * Admin: Cancel an active boost
 * Route: POST /api/boosts/:id/cancel
 * Access: Private (Admin)
 */
const cancelBoost = asyncHandler(async (req, res) => {
  const boost = await ProductBoost.findById(req.params.id);
  if (!boost) {
    res.status(404);
    throw new Error("Boost not found");
  }

  boost.status = 'cancelled';
  await boost.save();

  const product = await Product.findById(boost.productId);
  if (product && product.activeBoost && product.activeBoost.status === 'active') {
    product.activeBoost.status = 'cancelled';
    await product.save();
  }

  res.status(200).json({ success: true, message: "Boost cancelled successfully" });
});

/**
 * Admin: Get all boosts
 * Route: GET /api/boosts
 * Access: Private (Admin)
 */
const getAdminBoosts = asyncHandler(async (req, res) => {
  const boosts = await ProductBoost.find()
    .populate("vendorId", "name storeName")
    .populate("productId", "name image")
    .sort("-createdAt");

  res.status(200).json({ success: true, boosts });
});

/**
 * Public: Get boosted products for homepage
 * Route: GET /api/boosts/active
 * Access: Public
 */
const getActiveBoosts = asyncHandler(async (req, res) => {
  const limit = parseInt(req.query.limit) || 10;
  
  // Find products that have an active boost in the future
  const products = await Product.find({
    "activeBoost.status": "active",
    "activeBoost.expiresAt": { $gt: new Date() }
  })
  .populate("vendorId", "name storeName")
  .populate("category")
  .limit(limit)
  .sort("-activeBoost.rankingBonus"); // Highest bonus first

  res.status(200).json({ success: true, products });
});

module.exports = {
  initiateBoostPayment,
  purchaseBoostWithCredit,
  cancelBoost,
  getAdminBoosts,
  getActiveBoosts
};

`


# FILE: controllers\brandController.js

`javascript
const Brand = require('../models/brandModel');
const expressAsyncHandler = require("express-async-handler");
const cloudinary = require('cloudinary');

// Get all brands
const getAllBrands = expressAsyncHandler(async (req, res, next) => {
  const brands = await Brand.find();
  res.status(200).json({
    success: true,
    brands,
  });
});

// Create new brand
const createBrand = expressAsyncHandler(async (req, res, next) => {
  const { name, description, logo } = req.body;
  let logoUrl = logo;

  if (logo && logo.startsWith("data:image")) {
    const result = await cloudinary.v2.uploader.upload(logo, {
      folder: "brands",
    });
    logoUrl = result.secure_url;
  }

  const brand = await Brand.create({
    name,
    description,
    logo: logoUrl,
  });

  res.status(201).json({
    success: true,
    brand,
  });
});

// Get single brand by ID
const getBrandById = expressAsyncHandler(async (req, res, next) => {
  const brand = await Brand.findById(req.params.id);

  if (!brand) {
    return res.status(404).json({
      success: false,
      message: 'Brand not found',
    });
  }

  res.status(200).json({
    success: true,
    brand,
  });
});

// Update brand
const updateBrand = expressAsyncHandler(async (req, res, next) => {
  let brand = await Brand.findById(req.params.id);

  if (!brand) {
    return res.status(404).json({
      success: false,
      message: 'Brand not found',
    });
  }

  brand = await Brand.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });

  res.status(200).json({
    success: true,
    brand,
  });
});

// Delete brand
const deleteBrand = expressAsyncHandler(async (req, res, next) => {
  const brand = await Brand.findById(req.params.id);

  if (!brand) {
    return res.status(404).json({
      success: false,
      message: 'Brand not found',
    });
  }

  await brand.remove();

  res.status(200).json({
    success: true,
    message: 'Brand deleted successfully',
  });
});

module.exports = {
  getAllBrands,
  createBrand,
  getBrandById,
  updateBrand,
  deleteBrand,
};

`


# FILE: controllers\clerkWebhookController.js

`javascript
const { Webhook } = require("svix");
const User = require("../models/userModel");
const Vendor = require("../models/vendorModel");
const Admin = require("../models/adminModel");

// Handler for Clerk Webhooks
const clerkWebhookHandler = async (req, res) => {
  try {
    const payloadString = req.body.toString();
    const svixHeaders = req.headers;

    const wh = new Webhook(process.env.CLERK_WEBHOOK_SECRET);
    const evt = wh.verify(payloadString, svixHeaders);

    const { id, email_addresses, first_name, last_name, image_url } = evt.data;
    const email = email_addresses && email_addresses.length > 0 ? email_addresses[0].email_address : null;
    const name = `${first_name || ""} ${last_name || ""}`.trim() || "User";

    if (evt.type === "user.created") {
      if (!email) {
        return res.status(400).json({ success: false, message: "No email provided" });
      }

      // Check if email already exists in User, Vendor, or Admin collections
      let existingUser = await User.findOne({ email });
      let existingVendor = await Vendor.findOne({ email });
      let existingAdmin = await Admin.findOne({ email });

      let linked = false;

      // Link to existing User
      if (existingUser) {
        existingUser.clerkUserId = id;
        await existingUser.save();
        linked = true;
      }

      // Link to existing Vendor
      if (existingVendor) {
        existingVendor.clerkUserId = id;
        await existingVendor.save();
        linked = true;
      }

      // Link to existing Admin
      if (existingAdmin) {
        existingAdmin.clerkUserId = id;
        await existingAdmin.save();
        linked = true;
      }

      // If no existing accounts found, create a new User (Customer)
      if (!linked) {
        await User.create({
          clerkUserId: id,
          name: name,
          email: email,
          avatar: {
            public_id: "clerk_default",
            url: image_url || "https://res.cloudinary.com/dmwdfkksn/image/upload/v1727907572/default-avatar.png"
          }
        });
      }

      return res.status(200).json({ success: true, message: "Webhook processed - user.created" });
    }

    if (evt.type === "user.updated") {
      if (!email) return res.status(400).json({ success: false, message: "No email provided" });

      // Sync data
      const updateData = {
        name: name,
        email: email,
      };

      if (image_url) {
        updateData["avatar.url"] = image_url;
      }

      await User.updateMany({ clerkUserId: id }, { $set: updateData });
      await Vendor.updateMany({ clerkUserId: id }, { $set: updateData });
      await Admin.updateMany({ clerkUserId: id }, { $set: updateData });

      return res.status(200).json({ success: true, message: "Webhook processed - user.updated" });
    }

    if (evt.type === "user.deleted") {
      // Handle deletion.
      await User.updateMany({ clerkUserId: id }, { $unset: { clerkUserId: 1 } });
      await Vendor.updateMany({ clerkUserId: id }, { $unset: { clerkUserId: 1 } });
      await Admin.updateMany({ clerkUserId: id }, { $unset: { clerkUserId: 1 } });
      
      return res.status(200).json({ success: true, message: "Webhook processed - user.deleted" });
    }

    return res.status(200).json({ success: true, message: "Webhook received but unhandled type" });
  } catch (err) {
    console.error("Clerk Webhook Error:", err.message);
    return res.status(400).json({ success: false, message: err.message });
  }
};

module.exports = { clerkWebhookHandler };

`


# FILE: controllers\conversationController.js

`javascript
const mongoose = require("mongoose");
const Conversation = require("../models/conversationModel");
const User = require("../models/userModel");
const Vendor = require("../models/vendorModel");
const Message = require("../models/messageModel");
const Admin = require("../models/adminModel");
const expressAsyncHandler = require("express-async-handler");

// =============================================================================
// CONSTANT: How admin appears to ALL vendors regardless of which admin replies.
// Vendors always talk to one shared inbox — "AbuadSupply Admin".
// Never derive this from req.admin or any per-session account.
// =============================================================================
const ADMIN_DISPLAY_IDENTITY = {
  name: "AbuadSupply Admin",
  avatar: { url: "/logo.png" },
  email: "admin@abuadsupply.com",
  role: "Admin",
  participantType: "Admin",
  online: false, // will be overridden at runtime if admin is connected
};


// ─────────────────────────────────────────────────────────────────────────────
// Helper: resolve a participant's full record from any collection
// Checks Vendor → Admin → User in order (most common first for this app).
// Returns { _id, name, avatar, email, role } or a minimal fallback object.
// ─────────────────────────────────────────────────────────────────────────────
const resolveParticipant = async (idStr) => {
  if (!idStr) return null;

  // Vendor
  const vendor = await Vendor.findById(idStr)
    .select("name avatar email role")
    .lean();
  if (vendor) return { ...vendor, participantType: "Vendor" };

  // Admin
  const admin = await Admin.findById(idStr)
    .select("name avatar email role")
    .lean();
  if (admin) return { ...admin, participantType: "Admin" };

  // User (storefront customer – unlikely in admin↔vendor threads)
  const user = await User.findById(idStr)
    .select("name avatar email role")
    .lean();
  if (user) return { ...user, participantType: "User" };

  return { _id: idStr, name: "Unknown User", participantType: "Unknown" };
};

// ─────────────────────────────────────────────────────────────────────────────
// Helper: determine the ID string of the "other" member in a conversation,
// given the current user's ID.
//
// Strategy (in priority order):
//   1. Use the typed `participants` array if it exists (new documents).
//   2. Fall back to the legacy `members` plain-string array.
// ─────────────────────────────────────────────────────────────────────────────
const getOtherIdStr = (conv, currentUserIdStr) => {
  // 1. New typed participants array
  if (conv.participants && conv.participants.length > 0) {
    const other = conv.participants.find(
      (p) => p.participantId && p.participantId.toString() !== currentUserIdStr
    );
    return other ? other.participantId.toString() : null;
  }

  // 2. Legacy members array (plain strings or ObjectIds)
  if (conv.members && conv.members.length > 0) {
    const other = conv.members.find((m) => {
      const idStr = m && m._id ? m._id.toString() : m ? m.toString() : null;
      return idStr && idStr !== currentUserIdStr;
    });
    if (!other) return null;
    return other._id ? other._id.toString() : other.toString();
  }

  return null;
};

// ─────────────────────────────────────────────────────────────────────────────
// Main enrichment helper.
// Reads the onlineUsers Map exported from server.js (or an empty Map if the
// server module hasn't registered it yet — safe during unit tests / cold start).
// ─────────────────────────────────────────────────────────────────────────────
const enrichConversation = async (conv, currentUserId) => {
  const currentUserIdStr = currentUserId?.toString();

  // Guard: empty conversation
  if (
    (!conv.participants || conv.participants.length === 0) &&
    (!conv.members || conv.members.length === 0)
  ) {
    return {
      _id: conv._id,
      participants: conv.participants || [],
      otherParticipant: null,
      lastMessage: conv.lastMessage || "No messages yet",
      lastMessageTime: conv.updatedAt,
      unreadCount: 0,
      createdAt: conv.createdAt,
      updatedAt: conv.updatedAt,
    };
  }

  // Find the OTHER participant's ID
  const otherId = getOtherIdStr(conv, currentUserIdStr);

  // Resolve their full record
  const otherParticipant = otherId ? await resolveParticipant(otherId) : null;

  // Attach live online status from the socket server's onlineUsers Map
  let onlineUsers = new Map();
  try {
    // server.js exports the live Map once the server is running
    onlineUsers = require("../server").onlineUsers || new Map();
  } catch (_) {
    // Safe fallback during tests or if server module isn't loaded yet
  }
  if (otherParticipant && otherId) {
    otherParticipant.online = onlineUsers.has(otherId);
  }

  // Resolve last message text
  let lastMsgText = conv.lastMessage || "No messages yet";
  let lastMsgTime = conv.updatedAt;
  if (conv.lastMessageId) {
    try {
      const lastMsgObj = await Message.findById(conv.lastMessageId).lean();
      if (lastMsgObj) {
        lastMsgText = lastMsgObj.text || lastMsgText;
        lastMsgTime = lastMsgObj.createdAt || lastMsgTime;
      }
    } catch (_) {}
  }

  // Unread count for current user from the Map field
  let unreadCount = 0;
  if (conv.unreadCounts && currentUserIdStr) {
    const raw = conv.unreadCounts instanceof Map
      ? conv.unreadCounts.get(currentUserIdStr)
      : conv.unreadCounts[currentUserIdStr];
    unreadCount = raw || 0;
  }

  return {
    _id: conv._id,
    participants: conv.participants || [],
    otherParticipant,
    lastMessage: lastMsgText,
    lastMessageTime: lastMsgTime,
    unreadCount,
    createdAt: conv.createdAt,
    updatedAt: conv.updatedAt,
  };
};

// ─────────────────────────────────────────────────────────────────────────────
// Helper: write both `members` (legacy) and `participants` (new) so old vendor-
// portal code keeps working and new admin code gets typed data.
// ─────────────────────────────────────────────────────────────────────────────
const buildConversationPayload = (idA, typeA, idB, typeB) => ({
  // Legacy: sorted string array used by vendor portal
  members: [idA.toString(), idB.toString()].sort(),
  // New: typed array used by admin-side enrichment
  participants: [
    { participantId: idA, participantType: typeA },
    { participantId: idB, participantType: typeB },
  ],
});

// =============================================================================
// 1. CREATE CONVERSATION (generic – vendor/user initiated)
// =============================================================================
const createNewConversation = expressAsyncHandler(async (req, res) => {
  const { participantId } = req.body;
  const currentUserId = req.user?._id || req.vendor?._id || req.admin?._id;

  if (!currentUserId) {
    return res.status(401).json({ success: false, message: "Authenticated user not found" });
  }
  if (!participantId) {
    return res.status(400).json({ success: false, message: "Participant ID required" });
  }
  if (currentUserId.toString() === participantId) {
    return res.status(400).json({ success: false, message: "Cannot create conversation with yourself" });
  }

  const sortedMembers = [currentUserId.toString(), participantId].sort();
  let conversation = await Conversation.findOne({
    members: { $all: sortedMembers, $size: 2 },
  });

  if (!conversation) {
    // Determine current user's type
    const currentType = req.vendor ? "Vendor" : req.admin ? "Admin" : "User";
    // Determine participant type (best-effort: check Vendor first, then Admin)
    let participantType = "User";
    if (await Vendor.exists({ _id: participantId })) participantType = "Vendor";
    else if (await Admin.exists({ _id: participantId })) participantType = "Admin";

    conversation = await Conversation.create({
      ...buildConversationPayload(currentUserId, currentType, participantId, participantType),
      groupTitle: `Conversation between ${currentUserId} and ${participantId}`,
    });
  }

  conversation = await Conversation.findById(conversation._id).lean();
  const enriched = await enrichConversation(conversation, currentUserId);
  res.status(200).json({ success: true, conversation: enriched });
});

// =============================================================================
// 2. GET ALL CONVERSATIONS FOR A STORE (vendor, by ID) — legacy endpoint
// =============================================================================
const getAllStoreAllConversations = expressAsyncHandler(async (req, res) => {
  const vendorId = req.params.id;
  const conversations = await Conversation.find({ members: { $in: [vendorId] } })
    .sort({ updatedAt: -1 })
    .lean();
  const enriched = await Promise.all(
    conversations.map((conv) => enrichConversation(conv, vendorId))
  );
  res.status(200).json({ success: true, conversations: enriched });
});

// =============================================================================
// 3. GET ALL CONVERSATIONS FOR A USER (by ID) — legacy endpoint
// =============================================================================
const getAllUserConversations = expressAsyncHandler(async (req, res) => {
  const userId = req.params.id;
  const conversations = await Conversation.find({ members: { $in: [userId] } })
    .sort({ updatedAt: -1 })
    .lean();
  const enriched = await Promise.all(
    conversations.map((conv) => enrichConversation(conv, userId))
  );
  res.status(200).json({ success: true, conversations: enriched });
});

// =============================================================================
// 4. UPDATE LAST MESSAGE IN A CONVERSATION (called by vendor portal)
// =============================================================================
const updateLastMessage = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;
  const { lastMessage, lastMessageId } = req.body;

  const conversation = await Conversation.findByIdAndUpdate(
    id,
    { lastMessage, lastMessageId },
    { new: true }
  );

  if (!conversation) {
    return res.status(404).json({ success: false, message: "Conversation not found" });
  }
  res.status(200).json({ success: true, conversation });
});

// =============================================================================
// 5. VENDOR SELF CONVERSATIONS  GET /api/vendors/conversations
//    otherParticipant is always overridden with ADMIN_DISPLAY_IDENTITY so
//    vendors always see "AbuadSupply Admin" — never a personal admin name.
// =============================================================================
const getVendorConversations = expressAsyncHandler(async (req, res) => {
  if (!req.vendor?._id) {
    return res.status(401).json({ success: false, message: "Vendor not authenticated" });
  }
  const vendorId = req.vendor._id;
  const conversations = await Conversation.find({
    $or: [
      { members: { $in: [vendorId.toString()] } },
      { "participants.participantId": vendorId },
    ],
  })
    .sort({ updatedAt: -1 })
    .lean();

  // Compute online status of admin from the socket server's onlineUsers Map
  let onlineUsers = new Map();
  try { onlineUsers = require("../server").onlineUsers || new Map(); } catch (_) {}

  const enriched = await Promise.all(
    conversations.map(async (conv) => {
      const base = await enrichConversation(conv, vendorId);
      // Find the admin participant ID (if stored in participants array)
      const adminEntry = (conv.participants || []).find(p => p.participantType === "Admin");
      const adminIdStr = adminEntry?.participantId?.toString();
      const isAdminOnline = adminIdStr ? onlineUsers.has(adminIdStr) : false;

      return {
        ...base,
        otherParticipant: {
          ...ADMIN_DISPLAY_IDENTITY,
          online: isAdminOnline,
          // preserve _id so receiverId resolves correctly on send
          _id: adminIdStr || base.otherParticipant?._id,
        },
      };
    })
  );
  res.status(200).json({ success: true, conversations: enriched });
});

// =============================================================================
// 6. GET CONVERSATION BY ID (vendor version — includes messages)
// =============================================================================
const getConversationById = expressAsyncHandler(async (req, res) => {
  if (!req.vendor?._id) {
    return res.status(401).json({ success: false, message: "Vendor not authenticated" });
  }
  const { id } = req.params;
  const vendorId = req.vendor._id;
  const vendorIdStr = vendorId.toString();

  const conversation = await Conversation.findOne({
    _id: id,
    $or: [
      { members: { $in: [vendorIdStr] } },
      { "participants.participantId": vendorId },
    ],
  }).lean();

  if (!conversation) {
    return res.status(404).json({ success: false, message: "Conversation not found" });
  }

  const messages = await Message.find({ conversationId: id })
    .sort({ createdAt: 1 })
    .lean();

  // Mark all messages as read for this vendor
  await Message.updateMany(
    { conversationId: id, readBy: { $ne: vendorIdStr } },
    { $addToSet: { readBy: vendorIdStr } }
  );
  // Reset vendor's unread count
  await Conversation.findByIdAndUpdate(id, {
    [`unreadCounts.${vendorIdStr}`]: 0,
  });

  // Compute admin online status
  let onlineUsers = new Map();
  try { onlineUsers = require("../server").onlineUsers || new Map(); } catch (_) {}
  const adminEntry = (conversation.participants || []).find(p => p.participantType === "Admin");
  const adminIdStr2 = adminEntry?.participantId?.toString();

  // Always expose admin as ADMIN_DISPLAY_IDENTITY to the vendor
  const adminIdentity = {
    ...ADMIN_DISPLAY_IDENTITY,
    online: adminIdStr2 ? onlineUsers.has(adminIdStr2) : false,
    _id: adminIdStr2 || undefined,
  };

  res.status(200).json({ success: true, conversation: { ...conversation, otherParticipant: adminIdentity }, messages });
});

// =============================================================================
// 7. ADMIN SELF CONVERSATIONS  GET /api/admin/conversations
// =============================================================================
const getAdminConversations = expressAsyncHandler(async (req, res) => {
  if (!req.admin?._id) {
    return res.status(401).json({ success: false, message: "Admin not authenticated" });
  }
  const adminId = req.admin._id;
  const adminIdStr = adminId.toString();

  const conversations = await Conversation.find({
    $or: [
      { members: { $in: [adminIdStr] } },
      { "participants.participantId": adminId },
    ],
  })
    .sort({ updatedAt: -1 })
    .lean();

  const enriched = await Promise.all(
    conversations.map((conv) => enrichConversation(conv, adminId))
  );
  res.status(200).json({ success: true, conversations: enriched });
});

// =============================================================================
// 8. START OR GET CONVERSATION BETWEEN ADMIN AND VENDOR
//    POST /api/admin/conversations/start  { vendorId }
// =============================================================================
const startAdminVendorConversation = expressAsyncHandler(async (req, res) => {
  if (!req.admin?._id) {
    return res.status(401).json({ success: false, message: "Admin not authenticated" });
  }
  const adminId = req.admin._id;
  const adminIdStr = adminId.toString();
  const { vendorId } = req.body;

  if (!vendorId) {
    return res.status(400).json({ success: false, message: "Vendor ID required" });
  }

  // Confirm vendor exists
  const vendor = await Vendor.findById(vendorId).select("name avatar email role").lean();
  if (!vendor) {
    return res.status(404).json({ success: false, message: "Vendor not found" });
  }

  // Find existing or create new — search by both legacy members and typed participants
  let conversation = await Conversation.findOne({
    $or: [
      { members: { $all: [adminIdStr, vendorId.toString()].sort(), $size: 2 } },
      {
        "participants.participantId": { $all: [adminId, new mongoose.Types.ObjectId(vendorId)] },
      },
    ],
  }).lean();

  if (!conversation) {
    const created = await Conversation.create({
      ...buildConversationPayload(adminId, "Admin", vendorId, "Vendor"),
      groupTitle: "Admin-Vendor conversation",
    });
    conversation = await Conversation.findById(created._id).lean();
  } else if (!conversation.participants || conversation.participants.length === 0) {
    // Backfill participants on legacy doc
    await Conversation.findByIdAndUpdate(conversation._id, {
      participants: [
        { participantId: adminId, participantType: "Admin" },
        { participantId: vendorId, participantType: "Vendor" },
      ],
    });
    conversation = await Conversation.findById(conversation._id).lean();
  }

  const enriched = await enrichConversation(conversation, adminId);
  res.status(200).json({ success: true, conversation: enriched });
});

// =============================================================================
// 9. GET CONVERSATION BY ID (admin version — includes messages + marks as read)
//    GET /api/admin/conversations/:id
// =============================================================================
const getAdminConversationById = expressAsyncHandler(async (req, res) => {
  if (!req.admin?._id) {
    return res.status(401).json({ success: false, message: "Admin not authenticated" });
  }
  const { id } = req.params;
  const adminId = req.admin._id;
  const adminIdStr = adminId.toString();

  const conversation = await Conversation.findOne({
    _id: id,
    $or: [
      { members: { $in: [adminIdStr] } },
      { "participants.participantId": adminId },
    ],
  }).lean();

  if (!conversation) {
    return res.status(404).json({ success: false, message: "Conversation not found" });
  }

  const messages = await Message.find({ conversationId: id })
    .sort({ createdAt: 1 })
    .lean();

  // Mark all messages as read for this admin
  await Message.updateMany(
    { conversationId: id, readBy: { $ne: adminIdStr } },
    { $addToSet: { readBy: adminIdStr } }
  );
  // Reset admin's unread count for this conversation
  await Conversation.findByIdAndUpdate(id, {
    [`unreadCounts.${adminIdStr}`]: 0,
  });

  res.status(200).json({ success: true, conversation, messages });
});

// =============================================================================
// 10. HTTP SEND-MESSAGE FALLBACK (when socket is disconnected)
//     POST /api/admin/messages/:conversationId
// =============================================================================
const adminSendMessage = expressAsyncHandler(async (req, res) => {
  if (!req.admin?._id) {
    return res.status(401).json({ success: false, message: "Admin not authenticated" });
  }
  const adminIdStr = req.admin._id.toString();
  const { conversationId } = req.params;
  const { text } = req.body;

  if (!text?.trim()) {
    return res.status(400).json({ success: false, message: "Message text required" });
  }

  const conversation = await Conversation.findOne({
    _id: conversationId,
    $or: [
      { members: { $in: [adminIdStr] } },
      { "participants.participantId": req.admin._id },
    ],
  }).lean();

  if (!conversation) {
    return res.status(404).json({ success: false, message: "Conversation not found" });
  }

  // Resolve receiver (the non-admin participant)
  const receiverId = getOtherIdStr(conversation, adminIdStr);

  const message = await Message.create({
    conversationId,
    text: text.trim(),
    sender: adminIdStr,
    readBy: [adminIdStr], // sender has already "read" their own message
  });

  // Update conversation last message and increment receiver's unread count
  const updatePayload = {
    lastMessage: text.trim(),
    lastMessageId: message._id,
    updatedAt: new Date(),
  };
  if (receiverId) {
    updatePayload[`unreadCounts.${receiverId}`] = (
      (conversation.unreadCounts?.[receiverId] || 0) + 1
    );
  }
  await Conversation.findByIdAndUpdate(conversationId, updatePayload);

  res.status(201).json({ success: true, message });
});

// =============================================================================
// 11. HTTP GET MESSAGES  GET /api/admin/messages/:conversationId
// =============================================================================
const adminGetMessages = expressAsyncHandler(async (req, res) => {
  if (!req.admin?._id) {
    return res.status(401).json({ success: false, message: "Admin not authenticated" });
  }
  const adminIdStr = req.admin._id.toString();
  const { conversationId } = req.params;

  const conversation = await Conversation.findOne({
    _id: conversationId,
    $or: [
      { members: { $in: [adminIdStr] } },
      { "participants.participantId": req.admin._id },
    ],
  }).lean();

  if (!conversation) {
    return res.status(404).json({ success: false, message: "Conversation not found" });
  }

  const messages = await Message.find({ conversationId })
    .sort({ createdAt: 1 })
    .lean();

  // Mark messages as read and reset unread count
  await Message.updateMany(
    { conversationId, readBy: { $ne: adminIdStr } },
    { $addToSet: { readBy: adminIdStr } }
  );
  await Conversation.findByIdAndUpdate(conversationId, {
    [`unreadCounts.${adminIdStr}`]: 0,
  });

  res.status(200).json({ success: true, messages });
});

// =============================================================================
// 12. VENDOR → ADMIN: get-or-create the single persistent conversation thread
//     POST /api/vendors/conversations/ensure-admin
//     Idempotent — always returns the same conversation for this vendor,
//     never creates duplicates. No body params needed; the admin is the platform.
// =============================================================================
const ensureVendorAdminConversation = expressAsyncHandler(async (req, res) => {
  if (!req.vendor?._id) {
    return res.status(401).json({ success: false, message: "Vendor not authenticated" });
  }
  const vendorId = req.vendor._id;
  const vendorIdStr = vendorId.toString();

  // Find all admins to check against legacy members array
  const allAdmins = await Admin.find().select("_id").lean();
  const allAdminIdStrs = allAdmins.map(a => a._id.toString());
  const allAdminIdsObj = allAdmins.map(a => a._id);

  // Search by both legacy members and typed participants — covers all doc formats
  // We search for ANY admin, not a specific one, to avoid duplicate race conditions
  let conversation = await Conversation.findOne({
    $or: [
      {
        $and: [
          // Legacy arrays are untyped, so we must check both String and ObjectId forms
          { members: { $in: [vendorIdStr, vendorId] } },
          { members: { $in: [...allAdminIdStrs, ...allAdminIdsObj] } }
        ]
      },
      {
        $and: [
          { "participants.participantId": vendorId },
          { "participants.participantType": "Admin" },
        ],
      },
    ],
  }).lean();

  if (!conversation) {
    // If we must create one, pick any active admin to bind
    const anyAdmin = allAdmins[0];
    if (!anyAdmin) {
      return res.status(503).json({ success: false, message: "No admin account available" });
    }
    const adminId = anyAdmin._id;

    const created = await Conversation.create({
      ...buildConversationPayload(vendorId, "Vendor", adminId, "Admin"),
      groupTitle: "Vendor-Admin conversation",
    });
    conversation = await Conversation.findById(created._id).lean();
  } else if (!conversation.participants || conversation.participants.length === 0) {
    // Backfill participants on legacy doc
    // Find which admin was in the members array
    const adminIdStr = conversation.members.find(m => allAdminIdStrs.includes(m.toString()));
    const adminId = adminIdStr || allAdmins[0]._id;
    
    await Conversation.findByIdAndUpdate(conversation._id, {
      participants: [
        { participantId: vendorId, participantType: "Vendor" },
        { participantId: adminId, participantType: "Admin" },
      ],
    });
    conversation = await Conversation.findById(conversation._id).lean();
  }

  // Compute admin online status. We display ANY admin as online if AT LEAST ONE admin is online.
  let onlineUsers = new Map();
  try { onlineUsers = require("../server").onlineUsers || new Map(); } catch (_) {}
  const isAnyAdminOnline = allAdminIdStrs.some(id => onlineUsers.has(id));

  const adminIdentity = {
    ...ADMIN_DISPLAY_IDENTITY,
    online: isAnyAdminOnline,
    _id: conversation.participants?.find(p => p.participantType === "Admin")?.participantId || allAdmins[0]._id,
  };

  const unreadRaw = conversation.unreadCounts instanceof Map
    ? conversation.unreadCounts.get(vendorIdStr)
    : conversation.unreadCounts?.[vendorIdStr];

  res.status(200).json({
    success: true,
    conversation: {
      _id: conversation._id,
      participants: conversation.participants || [],
      otherParticipant: adminIdentity,
      lastMessage: conversation.lastMessage || "No messages yet",
      lastMessageTime: conversation.updatedAt,
      unreadCount: unreadRaw || 0,
      createdAt: conversation.createdAt,
      updatedAt: conversation.updatedAt,
    },
  });
});

// =============================================================================
// 13. HTTP SEND MESSAGE (VENDOR)  POST /api/vendors/messages/:conversationId
// =============================================================================
const vendorSendMessage = expressAsyncHandler(async (req, res) => {
  if (!req.vendor?._id) {
    return res.status(401).json({ success: false, message: "Vendor not authenticated" });
  }
  const vendorIdStr = req.vendor._id.toString();
  const { conversationId } = req.params;
  const { text, receiverId } = req.body;

  if (!text?.trim()) {
    return res.status(400).json({ success: false, message: "Message text required" });
  }

  const conversation = await Conversation.findOne({
    _id: conversationId,
    $or: [
      { members: { $in: [vendorIdStr] } },
      { "participants.participantId": req.vendor._id },
    ],
  }).lean();

  if (!conversation) {
    return res.status(404).json({ success: false, message: "Conversation not found" });
  }

  // If receiverId isn't provided, try to find the admin
  const actualReceiverId = receiverId || getOtherIdStr(conversation, vendorIdStr);

  const message = await Message.create({
    conversationId,
    text: text.trim(),
    sender: vendorIdStr,
    readBy: [vendorIdStr], // sender has already "read" their own message
  });

  // Update conversation last message and increment receiver's unread count
  const updatePayload = {
    lastMessage: text.trim(),
    lastMessageId: message._id,
    updatedAt: new Date(),
  };
  if (actualReceiverId) {
    updatePayload[`unreadCounts.${actualReceiverId}`] = (
      (conversation.unreadCounts?.[actualReceiverId] || 0) + 1
    );
  }
  await Conversation.findByIdAndUpdate(conversationId, updatePayload);

  res.status(201).json({ success: true, message });
});

// =============================================================================
// EXPORTS
// =============================================================================
module.exports = {
  createNewConversation,
  getAllStoreAllConversations,
  getAllUserConversations,
  updateLastMessage,
  getVendorConversations,
  getConversationById,
  getAdminConversations,
  startAdminVendorConversation,
  getAdminConversationById,
  adminSendMessage,
  adminGetMessages,
  ensureVendorAdminConversation,
  vendorSendMessage,
};
`


# FILE: controllers\couponCodeController.js

`javascript
const CouponCode = require("../models/couponCodeModel");
const expressAsyncHandler = require("express-async-handler");


// Create a new coupon code
const createCouponCode = expressAsyncHandler(async (req, res) => {
  try {
    const { name, value, type, validityStart, validityEnd, status, selectedProducts, vendorId } = req.body;

    // Validate fields
    if (!name || !value || !type || !validityStart || !validityEnd || !status || !selectedProducts || !vendorId) {
      return res.status(400).json({ message: "All fields are required" });
    }

    // Convert selectedProducts to an array if it's a string
    const selectedProductsArray = Array.isArray(selectedProducts) ? selectedProducts : [selectedProducts];

    // Check if the coupon already exists for the vendor
    const isCouponCodeExists = await CouponCode.findOne({ name, vendorId });
    if (isCouponCodeExists) {
      return res.status(400).json({ message: "Coupon Code already exists!" });
    }

    const couponCode = await CouponCode.create({
      name,
      value: Number(value),
      type,
      validityStart,
      validityEnd,
      status,
      selectedProducts: selectedProductsArray,
      vendorId,
    });

    // Send a response with the created coupon and its _id
    res.status(201).json({
      success: true,
      message: "Coupon Code created successfully",
      couponCode: {
        id: couponCode._id,
        name: couponCode.name,
        value: couponCode.value,
        type: couponCode.type,
        validityStart: couponCode.validityStart,
        validityEnd: couponCode.validityEnd,
        status: couponCode.status,
        selectedProducts: couponCode.selectedProducts,
        vendorId: couponCode.vendorId,
      },
    });
  } catch (error) {
    console.error("Error creating coupon:", error);
    res.status(500).json({ message: "Internal Server Error", error });
  }
});

// Update a coupon code
const updateCouponCode = expressAsyncHandler(async (req, res) => {
  try {
    const { id } = req.params;
    const { name, value, type, validityStart, validityEnd, status, selectedProducts, vendorId } = req.body;

    // Validate fields
    if (!name || !value || !type || !validityStart || !validityEnd || !status || !selectedProducts || !vendorId) {
      return res.status(400).json({ message: "All fields are required" });
    }

    // Convert selectedProducts to an array if it's a string
    const selectedProductsArray = Array.isArray(selectedProducts) ? selectedProducts : [selectedProducts];

    // Find the coupon by ID and vendor
    const couponCode = await CouponCode.findOne({ _id: id, vendorId });
    if (!couponCode) {
      return res.status(404).json({ message: "Coupon code not found" });
    }

    // Update the coupon code
    couponCode.name = name;
    couponCode.value = Number(value);
    couponCode.type = type;
    couponCode.validityStart = validityStart;
    couponCode.validityEnd = validityEnd;
    couponCode.status = status;
    couponCode.selectedProducts = selectedProductsArray;

    // Save the updated coupon
    await couponCode.save();

    res.status(200).json({
      success: true,
      message: "Coupon code updated successfully",
      couponCode: {
        id: couponCode._id,
        name: couponCode.name,
        value: couponCode.value,
        type: couponCode.type,
        validityStart: couponCode.validityStart,
        validityEnd: couponCode.validityEnd,
        status: couponCode.status,
        selectedProducts: couponCode.selectedProducts,
        vendorId: couponCode.vendorId,
      },
    });
  } catch (error) {
    console.error("Error updating coupon:", error);
    res.status(500).json({ message: "Internal Server Error", error });
  }
});

// Get all coupon codes of a store
const getAllCouponCodes = expressAsyncHandler(async (req, res) => {
  try {
    const coupons = await CouponCode.find({ vendorId: req.params.vendorId });
    if (!coupons.length) {
      return res.status(404).json({ success: false, message: "No coupons found for this vendor" });
    }
    res.status(200).json({
      success: true,
      coupons,
    });
  } catch (error) {
    return res.status(400).json(error);
  }
});

// Delete a coupon code
const deleteCouponCode = expressAsyncHandler(async (req, res) => {
  try {
    const coupon = await CouponCode.findByIdAndDelete(req.params.id); // Directly deletes the coupon
    if (coupon) {
      res.status(200).json({
        success: true,
        message: "Coupon code deleted successfully",
        _id: coupon._id, // Include the deleted coupon ID
      });
    } else {
      res.status(404).json({ message: "Coupon code not found" });
    }
  } catch (error) {
    console.error("Error deleting coupon:", error); // Log the error for debugging
    res.status(500).json({ message: "Internal Server Error" });
  }
});

// Get coupon code value by name
const getCouponCodeValue = expressAsyncHandler(async (req, res) => {
  try {
    const couponCode = await CouponCode.findOne({ name: req.params.name });
    if (couponCode) {
      res.status(200).json({
        success: true,
        couponCode,
        message: "Coupon code fetched successfully",
      });
    } else {
      res.status(404).json({ msg: "Coupon code not found!" });
    }
  } catch (error) {
    res.status(500).json({ message: "Internal Server Error" });
  }
});


module.exports = {
  createCouponCode,
  getAllCouponCodes,
  deleteCouponCode,
  updateCouponCode,
  getCouponCodeValue
};

`


# FILE: controllers\customerWalletController.js

`javascript
const expressAsyncHandler = require('express-async-handler');
const CustomerWallet = require('../models/customerWalletModel');

// ─── Internal helper: add credit to a customer wallet ────────────────────────
// Exported so other controllers (returnController, disputeController, etc.) can call it.
const addToCustomerWallet = async (userId, amount, source, relatedOrderId, description) => {
  if (!userId || !amount || amount <= 0) throw new Error('Invalid wallet credit parameters');

  let wallet = await CustomerWallet.findOne({ userId });
  if (!wallet) {
    wallet = await CustomerWallet.create({ userId });
  }

  wallet.balance += amount;
  wallet.totalCredited += amount;
  wallet.lastTransactionAt = new Date();
  wallet.transactions.push({
    type: 'credit',
    source: source || 'refund',
    amount,
    description: description || `Wallet credit`,
    relatedOrderId: relatedOrderId || null,
    balance: wallet.balance,
    status: 'completed',
  });

  await wallet.save();
  return wallet;
};

// ─── Internal helper: deduct from wallet ─────────────────────────────────────
const deductFromWalletInternal = async (userId, amount, relatedOrderId, description) => {
  const wallet = await CustomerWallet.findOne({ userId });
  if (!wallet || wallet.balance < amount) {
    throw new Error('Insufficient wallet balance');
  }

  wallet.balance -= amount;
  wallet.totalDebited += amount;
  wallet.lastTransactionAt = new Date();
  wallet.transactions.push({
    type: 'debit',
    source: 'checkout_payment',
    amount,
    description: description || 'Checkout payment',
    relatedOrderId: relatedOrderId || null,
    balance: wallet.balance,
    status: 'completed',
  });

  await wallet.save();
  return wallet;
};

// ── GET /api/customer-wallet ───────────────────────────────────────────────────
const getCustomerWallet = expressAsyncHandler(async (req, res) => {
  let wallet = await CustomerWallet.findOne({ userId: req.user._id });
  if (!wallet) {
    wallet = await CustomerWallet.create({ userId: req.user._id });
  }
  // Don't send full transaction history in the summary endpoint
  const { transactions, ...walletData } = wallet.toObject();
  res.status(200).json({ success: true, wallet: walletData });
});

// ── GET /api/customer-wallet/transactions ─────────────────────────────────────
const getWalletTransactions = expressAsyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const skip = (Number(page) - 1) * Number(limit);

  const wallet = await CustomerWallet.findOne({ userId: req.user._id });
  if (!wallet) {
    return res.status(200).json({ success: true, transactions: [], total: 0 });
  }

  const allTx = wallet.transactions.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const total = allTx.length;
  const paginated = allTx.slice(skip, skip + Number(limit));

  res.status(200).json({ success: true, transactions: paginated, total, page: Number(page) });
});

// ── POST /api/customer-wallet/pay ─────────────────────────────────────────────
const deductFromWallet = expressAsyncHandler(async (req, res) => {
  const { amount, orderId, description } = req.body;
  if (!amount || amount <= 0) {
    return res.status(400).json({ message: 'A positive amount is required.' });
  }

  try {
    const wallet = await deductFromWalletInternal(req.user._id, amount, orderId, description);
    res.status(200).json({ success: true, message: 'Payment deducted from wallet', balance: wallet.balance });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// ── GET /api/admin/customer-wallets ──────────────────────────────────────────
const adminGetAllCustomerWallets = expressAsyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const skip = (Number(page) - 1) * Number(limit);
  const [wallets, total] = await Promise.all([
    CustomerWallet.find()
      .populate('userId', 'name email')
      .select('-transactions')
      .sort({ balance: -1 })
      .skip(skip)
      .limit(Number(limit)),
    CustomerWallet.countDocuments(),
  ]);
  res.status(200).json({ success: true, wallets, total });
});

// ── PUT /api/admin/customer-wallets/:id/adjust ────────────────────────────────
const adminAdjustCustomerWallet = expressAsyncHandler(async (req, res) => {
  const { amount, type, description } = req.body;
  // type: 'credit' | 'debit'
  if (!amount || amount <= 0 || !['credit', 'debit'].includes(type)) {
    return res.status(400).json({ message: 'Valid amount and type (credit|debit) are required.' });
  }

  const wallet = await CustomerWallet.findById(req.params.id);
  if (!wallet) return res.status(404).json({ message: 'Wallet not found' });

  if (type === 'credit') {
    wallet.balance += amount;
    wallet.totalCredited += amount;
  } else {
    if (wallet.balance < amount) return res.status(400).json({ message: 'Insufficient balance' });
    wallet.balance -= amount;
    wallet.totalDebited += amount;
  }

  wallet.lastTransactionAt = new Date();
  wallet.transactions.push({
    type,
    source: 'manual_adjustment',
    amount,
    description: description || 'Admin manual adjustment',
    balance: wallet.balance,
    status: 'completed',
  });

  await wallet.save();
  res.status(200).json({ success: true, wallet });
});

module.exports = {
  addToCustomerWallet,
  deductFromWalletInternal,
  getCustomerWallet,
  getWalletTransactions,
  deductFromWallet,
  adminGetAllCustomerWallets,
  adminAdjustCustomerWallet,
};

`


# FILE: controllers\deliveryPersonController.js

`javascript
const DeliveryPerson = require('../models/deliveryPersonModel');
const asyncHandler = require('express-async-handler');

// @desc    Get all delivery personnel
// @route   GET /api/delivery-personnel
// @access  Private/Admin
const getDeliveryPersonnel = asyncHandler(async (req, res) => {
  const deliveryPersonnel = await DeliveryPerson.find({}).sort({ createdAt: -1 });
  res.json({ deliveryPersonnel });
});

// @desc    Create a delivery person
// @route   POST /api/delivery-personnel
// @access  Private/Admin
const createDeliveryPerson = asyncHandler(async (req, res) => {
  const { name, email, phoneNumber, vehicleType, licensePlate, status } = req.body;

  const personExists = await DeliveryPerson.findOne({ email });

  if (personExists) {
    res.status(400);
    throw new Error('Delivery person with this email already exists');
  }

  const deliveryPerson = await DeliveryPerson.create({
    name,
    email,
    phoneNumber,
    vehicleType,
    licensePlate,
    status: status || 'Active',
  });

  if (deliveryPerson) {
    res.status(201).json(deliveryPerson);
  } else {
    res.status(400);
    throw new Error('Invalid delivery person data');
  }
});

// @desc    Update a delivery person
// @route   PUT /api/delivery-personnel/:id
// @access  Private/Admin
const updateDeliveryPerson = asyncHandler(async (req, res) => {
  const deliveryPerson = await DeliveryPerson.findById(req.params.id);

  if (deliveryPerson) {
    deliveryPerson.name = req.body.name || deliveryPerson.name;
    deliveryPerson.email = req.body.email || deliveryPerson.email;
    deliveryPerson.phoneNumber = req.body.phoneNumber || deliveryPerson.phoneNumber;
    deliveryPerson.vehicleType = req.body.vehicleType || deliveryPerson.vehicleType;
    deliveryPerson.licensePlate = req.body.licensePlate !== undefined ? req.body.licensePlate : deliveryPerson.licensePlate;
    deliveryPerson.status = req.body.status || deliveryPerson.status;

    const updatedDeliveryPerson = await deliveryPerson.save();
    res.json(updatedDeliveryPerson);
  } else {
    res.status(404);
    throw new Error('Delivery person not found');
  }
});

// @desc    Delete a delivery person
// @route   DELETE /api/delivery-personnel/:id
// @access  Private/Admin
const deleteDeliveryPerson = asyncHandler(async (req, res) => {
  const deliveryPerson = await DeliveryPerson.findById(req.params.id);

  if (deliveryPerson) {
    await deliveryPerson.deleteOne();
    res.json({ message: 'Delivery person removed' });
  } else {
    res.status(404);
    throw new Error('Delivery person not found');
  }
});

module.exports = {
  getDeliveryPersonnel,
  createDeliveryPerson,
  updateDeliveryPerson,
  deleteDeliveryPerson,
};

`


# FILE: controllers\disputeController.js

`javascript
const expressAsyncHandler = require('express-async-handler');
const Dispute = require('../models/disputeModel');
const Order = require('../models/orderModel');
const { Wallet } = require('../models/walletModel');
const { addToCustomerWallet } = require('./customerWalletController');
const { createUserNotification } = require('./userNotificationController');

// ── POST /api/disputes ────────────────────────────────────────────────────────
const createDispute = expressAsyncHandler(async (req, res) => {
  const { orderId, subOrderVendorId, vendorId, reason, description, evidence, claimAmount } = req.body;
  const customerId = req.user._id;

  if (!orderId || !vendorId || !reason || !description) {
    return res.status(400).json({ message: 'orderId, vendorId, reason, and description are required.' });
  }

  const order = await Order.findById(orderId);
  if (!order) return res.status(404).json({ message: 'Order not found.' });
  if (order.user.toString() !== customerId.toString()) {
    return res.status(403).json({ message: 'Unauthorized: this is not your order.' });
  }

  // Check for existing open dispute
  const existing = await Dispute.findOne({ orderId, customerId, vendorId, status: { $nin: ['closed', 'resolved_customer', 'resolved_vendor'] } });
  if (existing) {
    return res.status(409).json({ message: 'An open dispute already exists for this order/vendor.' });
  }

  const dispute = await Dispute.create({
    orderId,
    subOrderVendorId,
    customerId,
    vendorId,
    reason,
    description,
    evidence: evidence || [],
    claimAmount,
    deadlineAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7-day response deadline
  });

  await createUserNotification(customerId, 'dispute_update', `Your dispute for order #${order.orderNumber} has been submitted.`, orderId, 'order');
  res.status(201).json({ success: true, dispute });
});

// ── GET /api/disputes/my ──────────────────────────────────────────────────────
const getCustomerDisputes = expressAsyncHandler(async (req, res) => {
  const disputes = await Dispute.find({ customerId: req.user._id }).sort({ createdAt: -1 }).populate('orderId', 'orderNumber');
  res.status(200).json({ success: true, disputes });
});

// ── GET /api/disputes/vendor ──────────────────────────────────────────────────
const getVendorDisputes = expressAsyncHandler(async (req, res) => {
  const disputes = await Dispute.find({ vendorId: req.vendor._id }).sort({ createdAt: -1 }).populate('orderId', 'orderNumber');
  res.status(200).json({ success: true, disputes });
});

// ── GET /api/disputes/:id ─────────────────────────────────────────────────────
const getDisputeById = expressAsyncHandler(async (req, res) => {
  const dispute = await Dispute.findById(req.params.id).populate('orderId', 'orderNumber totalPrice');
  if (!dispute) return res.status(404).json({ message: 'Dispute not found.' });

  const userId = req.user?._id?.toString();
  const vendorId = req.vendor?._id?.toString();
  const isAdmin = !!req.admin;

  const isCustomer = userId && dispute.customerId.toString() === userId;
  const isVendorOwner = vendorId && dispute.vendorId.toString() === vendorId;

  if (!isCustomer && !isVendorOwner && !isAdmin) {
    return res.status(403).json({ message: 'Unauthorized.' });
  }

  res.status(200).json({ success: true, dispute });
});

// ── POST /api/disputes/:id/message ────────────────────────────────────────────
const addDisputeMessage = expressAsyncHandler(async (req, res) => {
  const { message, attachments } = req.body;
  if (!message) return res.status(400).json({ message: 'message is required.' });

  const dispute = await Dispute.findById(req.params.id);
  if (!dispute) return res.status(404).json({ message: 'Dispute not found.' });

  let senderId, senderModel, senderName;
  if (req.user) {
    senderId = req.user._id;
    senderModel = 'User';
    senderName = req.user.name;
  } else if (req.vendor) {
    senderId = req.vendor._id;
    senderModel = 'Vendor';
    senderName = req.vendor.name;
  } else if (req.admin) {
    senderId = req.admin._id;
    senderModel = 'Admin';
    senderName = req.admin.name;
  } else {
    return res.status(401).json({ message: 'Unauthorized.' });
  }

  dispute.messages.push({ senderId, senderModel, senderName, message, attachments: attachments || [] });

  // Move to under_review if admin posts
  if (senderModel === 'Admin' && dispute.status === 'vendor_response_pending') {
    dispute.status = 'under_review';
  }

  await dispute.save();
  res.status(200).json({ success: true, messages: dispute.messages });
});

// ── PUT /api/disputes/:id/vendor-respond ──────────────────────────────────────
const vendorRespondToDispute = expressAsyncHandler(async (req, res) => {
  const { vendorResponse, vendorEvidence } = req.body;
  if (!vendorResponse) return res.status(400).json({ message: 'vendorResponse is required.' });

  const dispute = await Dispute.findById(req.params.id);
  if (!dispute) return res.status(404).json({ message: 'Dispute not found.' });
  if (dispute.vendorId.toString() !== req.vendor._id.toString()) {
    return res.status(403).json({ message: 'Unauthorized.' });
  }

  dispute.vendorResponse = vendorResponse;
  if (vendorEvidence) dispute.vendorEvidence = vendorEvidence;
  dispute.status = 'under_review';

  dispute.messages.push({
    senderId: req.vendor._id,
    senderModel: 'Vendor',
    senderName: req.vendor.name,
    message: vendorResponse,
  });

  await dispute.save();
  await createUserNotification(dispute.customerId, 'dispute_update', 'The vendor has responded to your dispute. An admin will review shortly.', dispute.orderId, 'order');
  res.status(200).json({ success: true, dispute });
});

// ── PUT /api/admin/disputes/:id/decide ────────────────────────────────────────
const adminDecideDispute = expressAsyncHandler(async (req, res) => {
  const { decision, reasoning, refundAmount } = req.body;
  const validDecisions = ['favor_customer', 'favor_vendor', 'split', 'no_action'];
  if (!decision || !validDecisions.includes(decision)) {
    return res.status(400).json({ message: `decision must be one of: ${validDecisions.join(', ')}` });
  }

  const dispute = await Dispute.findById(req.params.id);
  if (!dispute) return res.status(404).json({ message: 'Dispute not found.' });

  const order = await Order.findById(dispute.orderId);
  if (!order) return res.status(404).json({ message: 'Order not found.' });

  const subOrder = order.subOrders.find(s => s.vendorId.toString() === dispute.vendorId.toString());
  if (!subOrder) return res.status(404).json({ message: 'Suborder not found for this dispute.' });

  const amount = refundAmount || dispute.claimAmount || 0;
  if (amount > subOrder.subtotal) {
    return res.status(400).json({ message: `Refund amount (${amount}) cannot exceed suborder subtotal (${subOrder.subtotal}).` });
  }

  dispute.adminDecision = {
    decision,
    reasoning,
    refundAmount: amount,
    decidedBy: req.admin._id,
    decidedAt: new Date(),
  };

  if (decision === 'favor_customer' || decision === 'split') {
    if (amount > 0) {
      // 1. Credit Customer
      await addToCustomerWallet(dispute.customerId, amount, 'refund', dispute.orderId, `Dispute resolved in your favor`);
      
      // 2. Clawback from Vendor Wallet
      const wallet = await Wallet.findOne({ vendor: dispute.vendorId });
      if (wallet) {
        const adminFeePercentage = order.commission?.adminFeePercentage || 10; // Default commission is 10% in orderController
        const suborderFee = (subOrder.subtotal * adminFeePercentage) / 100;
        const vendorNetPayout = subOrder.subtotal - suborderFee;
        const refundRatio = amount / subOrder.subtotal;
        const deduction = vendorNetPayout * refundRatio;

        wallet.balance = Math.max(0, wallet.balance - deduction);
        wallet.transactions.push({
          type: "refund",
          amount: -deduction,
          fee: 0,
          netAmount: -deduction,
          reference: order._id.toString(),
          description: `Refund clawback for dispute ${dispute._id}`,
          status: "completed",
          balance: wallet.balance,
        });
        await wallet.save();
      }

      // 3. Update Order Suborder Status
      subOrder.status = amount >= subOrder.subtotal ? 'refunded' : 'partially_refunded';
      subOrder.statusHistory.push({
        status: subOrder.status,
        changedBy: req.admin._id,
        changedByModel: 'Admin',
        note: `Dispute resolved: ${decision}`
      });
      await order.save();
    }
    dispute.status = 'resolved_customer';
  } else {
    dispute.status = 'resolved_vendor';
  }
  dispute.resolvedAt = new Date();

  await dispute.save();

  await createUserNotification(
    dispute.customerId,
    'dispute_update',
    decision === 'favor_customer' ? `Your dispute has been resolved in your favor. Refund issued.` : `Your dispute has been reviewed. Decision: ${decision.replace(/_/g, ' ')}.`,
    dispute.orderId,
    'order'
  );

  res.status(200).json({ success: true, dispute });
});

// ── GET /api/admin/disputes ───────────────────────────────────────────────────
const adminGetAllDisputes = expressAsyncHandler(async (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  const filter = {};
  if (status) filter.status = status;

  const skip = (Number(page) - 1) * Number(limit);
  const [disputes, total] = await Promise.all([
    Dispute.find(filter).populate('customerId', 'name email').populate('orderId', 'orderNumber').select('-messages').sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
    Dispute.countDocuments(filter),
  ]);
  res.status(200).json({ success: true, disputes, total });
});

// ── PUT /api/admin/disputes/:id/escalate ──────────────────────────────────────
const adminEscalateDispute = expressAsyncHandler(async (req, res) => {
  const { fraudReason } = req.body;
  const dispute = await Dispute.findById(req.params.id);
  if (!dispute) return res.status(404).json({ message: 'Dispute not found.' });

  dispute.status = 'escalated';
  dispute.escalatedAt = new Date();
  if (fraudReason) {
    dispute.isFraudFlagged = true;
    dispute.fraudReason = fraudReason;
  }

  await dispute.save();
  res.status(200).json({ success: true, dispute });
});

module.exports = {
  createDispute,
  getCustomerDisputes,
  getVendorDisputes,
  getDisputeById,
  addDisputeMessage,
  vendorRespondToDispute,
  adminDecideDispute,
  adminGetAllDisputes,
  adminEscalateDispute,
};

`


# FILE: controllers\jobController.js

`javascript
const asyncHandler = require('express-async-handler');
const cloudinary = require('../utils/cloudinary');
const Job = require('../models/jobModel');
const JobApplication = require('../models/jobApplicationModel');

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN: Create a new job posting
// POST /api/jobs
// ─────────────────────────────────────────────────────────────────────────────
const createJob = asyncHandler(async (req, res) => {
  const { title, description, requirements, location, type, department, salary, status } = req.body;

  if (!title || !description || !requirements || !location || !type || !department) {
    res.status(400);
    throw new Error('title, description, requirements, location, type, and department are required');
  }

  const job = await Job.create({
    title,
    description,
    requirements,
    location,
    type,
    department,
    salary: salary || '',
    status: status || 'draft',
    createdBy: req.admin?._id,
  });

  res.status(201).json({ success: true, job });
});

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN: Update a job posting
// PUT /api/jobs/:id
// ─────────────────────────────────────────────────────────────────────────────
const updateJob = asyncHandler(async (req, res) => {
  const job = await Job.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });

  if (!job) {
    res.status(404);
    throw new Error('Job not found');
  }

  res.status(200).json({ success: true, job });
});

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN: Delete a job posting
// DELETE /api/jobs/:id
// ─────────────────────────────────────────────────────────────────────────────
const deleteJob = asyncHandler(async (req, res) => {
  const job = await Job.findByIdAndDelete(req.params.id);

  if (!job) {
    res.status(404);
    throw new Error('Job not found');
  }

  res.status(200).json({ success: true, message: 'Job deleted successfully' });
});

// ─────────────────────────────────────────────────────────────────────────────
// PUBLIC: Get all active jobs (users see active only; admins see all)
// GET /api/jobs
// ─────────────────────────────────────────────────────────────────────────────
const getJobs = asyncHandler(async (req, res) => {
  const isAdminRequest = req.query.admin === 'true';
  const filter = isAdminRequest ? {} : { status: 'active' };

  const jobs = await Job.find(filter).sort('-createdAt');

  // If admin, also return application counts per job
  if (isAdminRequest) {
    const jobIds = jobs.map((j) => j._id);
    const counts = await JobApplication.aggregate([
      { $match: { jobId: { $in: jobIds } } },
      { $group: { _id: '$jobId', count: { $sum: 1 } } },
    ]);
    const countMap = {};
    counts.forEach((c) => { countMap[c._id.toString()] = c.count; });

    const jobsWithCounts = jobs.map((j) => ({
      ...j.toObject(),
      applicationCount: countMap[j._id.toString()] || 0,
    }));
    return res.status(200).json({ success: true, jobs: jobsWithCounts });
  }

  res.status(200).json({ success: true, jobs });
});

// ─────────────────────────────────────────────────────────────────────────────
// PUBLIC: Get a single job by ID
// GET /api/jobs/:id
// ─────────────────────────────────────────────────────────────────────────────
const getJobById = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) {
    res.status(404);
    throw new Error('Job not found');
  }
  res.status(200).json({ success: true, job });
});

// ─────────────────────────────────────────────────────────────────────────────
// USER (authenticated): Apply for a job
// POST /api/jobs/:id/apply
// ─────────────────────────────────────────────────────────────────────────────
const applyForJob = asyncHandler(async (req, res) => {
  const jobId = req.params.id;
  const applicantId = req.user._id;

  const job = await Job.findOne({ _id: jobId, status: 'active' });
  if (!job) {
    res.status(404);
    throw new Error('Job not found or is not accepting applications');
  }

  // Duplicate prevention: one application per user per job
  const existing = await JobApplication.findOne({ jobId, applicantId });
  if (existing) {
    res.status(400);
    throw new Error('You have already applied for this position.');
  }

  const { coverNote, phone } = req.body;

  // Handle resume file upload to Cloudinary
  let resumeUrl = null;
  if (req.file) {
    const uploadPromise = new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder: 'resumes', resource_type: 'raw' },
        (error, result) => {
          if (error) reject(error);
          else resolve(result);
        }
      );
      stream.end(req.file.buffer);
    });
    const uploadResult = await uploadPromise;
    resumeUrl = uploadResult.secure_url;
  } else if (req.body.resumeUrl) {
    resumeUrl = req.body.resumeUrl;
  }

  const application = await JobApplication.create({
    jobId,
    applicantId,
    applicantName: req.user.name,
    email: req.user.email,
    phone: phone || req.user.phoneNumber || '',
    resumeUrl,
    coverNote: coverNote || '',
    status: 'submitted',
  });

  res.status(201).json({
    success: true,
    message: 'Application submitted successfully',
    application,
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN: Get applications for a specific job (or all jobs)
// GET /api/jobs/admin/applications?jobId=...
// ─────────────────────────────────────────────────────────────────────────────
const getJobApplications = asyncHandler(async (req, res) => {
  const filter = req.query.jobId ? { jobId: req.query.jobId } : {};

  const applications = await JobApplication.find(filter)
    .populate('jobId', 'title department location type status')
    .populate('applicantId', 'name email avatar')
    .sort('-createdAt');

  res.status(200).json({ success: true, applications });
});

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN: Update application status
// PUT /api/jobs/admin/applications/:id
// ─────────────────────────────────────────────────────────────────────────────
const updateApplicationStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const validStatuses = ['submitted', 'reviewing', 'shortlisted', 'rejected'];

  if (!validStatuses.includes(status)) {
    res.status(400);
    throw new Error(`status must be one of: ${validStatuses.join(', ')}`);
  }

  const application = await JobApplication.findById(req.params.id).populate('jobId', 'title');
  if (!application) {
    res.status(404);
    throw new Error('Application not found');
  }

  application.status = status;
  await application.save();

  res.status(200).json({ success: true, application });
});

module.exports = {
  createJob,
  updateJob,
  deleteJob,
  getJobs,
  getJobById,
  applyForJob,
  getJobApplications,
  updateApplicationStatus,
};

`


# FILE: controllers\loyaltyController.js

`javascript
const expressAsyncHandler = require('express-async-handler');
const Loyalty = require('../models/loyaltyModel');
const { addToCustomerWallet } = require('./customerWalletController');

// ─── Internal helper: earn loyalty points ────────────────────────────────────
// Exported so orderController and others can call after purchases.
const earnPoints = async (userId, points, reason, orderId = null, source = 'earn', referredUserId = null) => {
  if (!userId || !points || points <= 0) return null;

  let loyalty = await Loyalty.findOne({ userId });
  if (!loyalty) {
    loyalty = await Loyalty.create({ userId });
  }

  loyalty.totalPoints += points;
  loyalty.availablePoints += points;
  loyalty.transactions.push({
    type: 'earn',
    points,
    reason: reason || 'Purchase reward',
    source,
    referredUserId,
    relatedOrderId: orderId || null,
    balance: loyalty.availablePoints,
  });

  loyalty.recalculateVip();
  await loyalty.save();
  return loyalty;
};

// ── GET /api/loyalty ──────────────────────────────────────────────────────────
const getLoyaltyAccount = expressAsyncHandler(async (req, res) => {
  let loyalty = await Loyalty.findOne({ userId: req.user._id });
  if (!loyalty) {
    loyalty = await Loyalty.create({ userId: req.user._id });
  }
  const { transactions, ...loyaltyData } = loyalty.toObject();
  res.status(200).json({ success: true, loyalty: loyaltyData });
});

// ── GET /api/loyalty/transactions ─────────────────────────────────────────────
const getLoyaltyTransactions = expressAsyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const skip = (Number(page) - 1) * Number(limit);

  const loyalty = await Loyalty.findOne({ userId: req.user._id });
  if (!loyalty) return res.status(200).json({ success: true, transactions: [], total: 0 });

  const allTx = loyalty.transactions.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const total = allTx.length;
  const paginated = allTx.slice(skip, skip + Number(limit));

  res.status(200).json({ success: true, transactions: paginated, total, page: Number(page) });
});

// ── POST /api/loyalty/redeem ──────────────────────────────────────────────────
// Convert points → wallet credit. Rate: 100 points = ₦100
const redeemPoints = expressAsyncHandler(async (req, res) => {
  const { points } = req.body;
  if (!points || points <= 0) {
    return res.status(400).json({ message: 'points must be a positive number.' });
  }

  const loyalty = await Loyalty.findOne({ userId: req.user._id });
  if (!loyalty || loyalty.availablePoints < points) {
    return res.status(400).json({ message: 'Insufficient loyalty points.' });
  }

  const POINTS_TO_NAIRA = 1; // 1 point = ₦1
  const creditAmount = points * POINTS_TO_NAIRA;

  loyalty.availablePoints -= points;
  loyalty.redeemedPoints += points;
  loyalty.transactions.push({
    type: 'redeem',
    points: -points,
    reason: `Redeemed ${points} points for ₦${creditAmount} wallet credit`,
    balance: loyalty.availablePoints,
  });
  loyalty.recalculateVip();
  await loyalty.save();

  // Credit customer wallet
  await addToCustomerWallet(req.user._id, creditAmount, 'loyalty_reward', null, `Loyalty redemption: ${points} points → ₦${creditAmount}`);

  res.status(200).json({ success: true, message: `Successfully redeemed ${points} points for ₦${creditAmount} wallet credit.`, creditAmount });
});

// ── GET /api/admin/loyalty ────────────────────────────────────────────────────
const adminGetAllLoyalty = expressAsyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const skip = (Number(page) - 1) * Number(limit);
  const [accounts, total] = await Promise.all([
    Loyalty.find()
      .populate('userId', 'name email')
      .select('-transactions')
      .sort({ totalPoints: -1 })
      .skip(skip)
      .limit(Number(limit)),
    Loyalty.countDocuments(),
  ]);
  res.status(200).json({ success: true, accounts, total });
});

// ── PUT /api/admin/loyalty/:id/adjust ────────────────────────────────────────
const adminAdjustLoyalty = expressAsyncHandler(async (req, res) => {
  const { points, type, reason } = req.body;
  if (!points || points <= 0 || !['earn', 'redeem', 'adjustment'].includes(type)) {
    return res.status(400).json({ message: 'Valid points and type (earn|redeem|adjustment) are required.' });
  }

  const loyalty = await Loyalty.findById(req.params.id);
  if (!loyalty) return res.status(404).json({ message: 'Loyalty account not found.' });

  if (type === 'redeem') {
    if (loyalty.availablePoints < points) return res.status(400).json({ message: 'Insufficient points.' });
    loyalty.availablePoints -= points;
    loyalty.redeemedPoints += points;
  } else {
    loyalty.totalPoints += points;
    loyalty.availablePoints += points;
  }

  loyalty.transactions.push({
    type: type === 'earn' ? 'earn' : type === 'redeem' ? 'redeem' : 'adjustment',
    points: type === 'redeem' ? -points : points,
    reason: reason || 'Admin adjustment',
    balance: loyalty.availablePoints,
  });

  loyalty.recalculateVip();
  await loyalty.save();
  res.status(200).json({ success: true, loyalty });
});

module.exports = {
  earnPoints,
  getLoyaltyAccount,
  getLoyaltyTransactions,
  redeemPoints,
  adminGetAllLoyalty,
  adminAdjustLoyalty,
};

`


# FILE: controllers\mainCategoryController.js

`javascript
const MainCategory = require("../models/mainCategory");
const expressAsyncHandler = require("express-async-handler");

// Create a new category
const createCategory = expressAsyncHandler(async (req, res) => {
    try {
        // Extract name, slug, imageUrl, and subcategories from the request body
        const { name, slug, imageUrl, subcategories } = req.body;

        // Create a new main category with the provided data
        const category = new MainCategory({ name, slug, imageUrl, subcategories });
        const savedCategory = await category.save();

        res.status(200).json({
            message: 'Main Category has been created successfully',
            category: savedCategory
        });
    } catch (error) {
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

// Get all categories
const getCategories = expressAsyncHandler(async  (req, res) => {
    try {
        // Find all categories and populate subcategories with subsubcategories
        const categories = await MainCategory.find()
            .populate({
                path: 'subcategories',
                populate: {
                    path: 'subsubcategories'
                }
            });
        res.status(200).json({categories, message: "Categories fetched Successfully"});
    } catch (error) {
        res.status(500).json({ msg: 'Internal Server Error' });
    }
});

// Get a single category by ID
const getCategoryById = expressAsyncHandler(async  (req, res) => {
    try {
        const categoryId = req.params.id;
        const category = await MainCategory.findById(categoryId).populate('subcategories');

        if (!category) {
            return res.status(404).json({ error: 'Category not found' });
        }
        res.status(200).json(category);
    } catch (error) {
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

// Update a category by ID
const updateCategory = expressAsyncHandler(async  (req, res) => {
    try {
        const categoryId = req.params.id;
        const { name, slug, imageUrl, subcategories } = req.body;

        const updatedCategory = await MainCategory.findByIdAndUpdate(
            categoryId,
            { name, slug, imageUrl, subcategories },
            { new: true }
        );

        if (!updatedCategory) {
            return res.status(404).json({ error: 'Category not found' });
        }
        res.status(200).json({
            message: 'Category has been updated successfully',
            category: updatedCategory
        });
    } catch (error) {
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

// Delete a category by ID
const deleteCategory = expressAsyncHandler(async  (req, res) => {
    try {
        const categoryId = req.params.id;
        const deletedCategory = await MainCategory.findByIdAndDelete(categoryId);

        if (!deletedCategory) {
            return res.status(404).json({ error: 'Category not found' });
        }
        res.status(200).json({ msg: 'Main Category has been deleted' });
    } catch (error) {
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

module.exports = {
    createCategory,
    getCategories,
    getCategoryById,
    updateCategory,
    deleteCategory
};

`


# FILE: controllers\messageController.js

`javascript
const Message = require("../models/messageModel");
const Conversation = require("../models/conversationModel");
const expressAsyncHandler = require("express-async-handler");
const cloudinary = require("cloudinary").v2;

const createNewMessage = expressAsyncHandler(async (req, res) => {
  const { conversationId } = req.params;
  const { text, images } = req.body;
  const senderId = req.vendor?._id || req.user?._id;

  let imageData = null;
  if (images) {
    const myCloud = await cloudinary.uploader.upload(images, { folder: "messages" });
    imageData = { public_id: myCloud.public_id, url: myCloud.url };
  }

  const message = await Message.create({
    conversationId,
    text,
    sender: senderId,
    images: imageData,
  });

  await Conversation.findByIdAndUpdate(conversationId, {
    lastMessage: text,
    lastMessageId: message._id,
    updatedAt: new Date(),
  });

  res.status(201).json({ success: true, message });
});

const getAllMessagesWithConversation = expressAsyncHandler(async (req, res) => {
  const id = req.params.conversationId || req.params.id;
  const messages = await Message.find({ conversationId: id }).sort({ createdAt: 1 });
  res.status(200).json({ success: true, messages });
});

module.exports = { createNewMessage, getAllMessagesWithConversation };
`


# FILE: controllers\newsletterController.js

`javascript
const expressAsyncHandler = require('express-async-handler');
const Newsletter = require('../models/newsletterModel');
const sendEmail = require('../utils/sendEmail');
const { buildEmailTemplate } = require('../utils/emailTemplate');

// POST /api/newsletter/subscribe
const subscribe = expressAsyncHandler(async (req, res) => {
  const { email } = req.body;

  if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
    return res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
  }

  const existing = await Newsletter.findOne({ email: email.toLowerCase() });

  if (existing) {
    if (existing.isActive) {
      return res.status(400).json({ success: false, message: 'This email is already subscribed!' });
    }
    // Re-subscribe if they previously unsubscribed
    existing.isActive = true;
    existing.subscribedAt = new Date();
    await existing.save();
  } else {
    await Newsletter.create({ email: email.toLowerCase() });
  }

  // Welcome email to subscriber (fire-and-forget)
  const welcomeBody = `
    <p style="margin:0 0 16px;color:#374151;font-size:16px;">Welcome to the AbuadSupply community! 🎉</p>
    <p style="margin:0 0 20px;color:#6b7280;">You're now subscribed to our newsletter. Here's what you'll get:</p>
    <ul style="margin:0 0 24px;padding-left:20px;color:#374151;line-height:2;">
      <li>🛍️ Exclusive deals and flash sales</li>
      <li>📦 New product arrivals on campus</li>
      <li>🎓 Campus updates and announcements</li>
      <li>🏆 Loyalty program tips and rewards</li>
    </ul>
    <p style="margin:0 0 24px;color:#6b7280;font-size:14px;">We'll never spam you. Unsubscribe any time.</p>
    <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/products" 
       style="display:inline-block;background:#10b981;color:#ffffff;font-weight:600;padding:12px 24px;border-radius:8px;text-decoration:none;font-size:14px;">
      Start Shopping →
    </a>
  `;
  sendEmail({
    to: email,
    subject: '🎉 Welcome to AbuadSupply Newsletter!',
    html: buildEmailTemplate({
      title: 'Welcome to AbuadSupply!',
      body: welcomeBody,
      preheader: 'Thanks for subscribing — deals, drops, and campus updates are on their way.',
    }),
  });

  // Notify admin of new subscriber (fire-and-forget)
  sendEmail({
    to: process.env.ADMIN_EMAIL,
    subject: `New Newsletter Subscriber: ${email}`,
    html: buildEmailTemplate({
      title: 'New Newsletter Subscriber',
      body: `<p style="color:#374151;">A new user has subscribed to the newsletter.</p>
             <p style="color:#111827;font-weight:600;font-size:16px;">${email}</p>`,
      preheader: `${email} just subscribed to the AbuadSupply newsletter.`,
    }),
  });

  res.status(201).json({
    success: true,
    message: "You're subscribed! Check your inbox for a welcome email.",
  });
});

// GET /api/newsletter/subscribers  (admin only)
const getSubscribers = expressAsyncHandler(async (req, res) => {
  const subscribers = await Newsletter.find({ isActive: true }).sort({ subscribedAt: -1 });
  res.json({ success: true, count: subscribers.length, subscribers });
});

// DELETE /api/newsletter/unsubscribe  (by email token or body)
const unsubscribe = expressAsyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ success: false, message: 'Email required.' });
  await Newsletter.findOneAndUpdate({ email: email.toLowerCase() }, { isActive: false });
  res.json({ success: true, message: 'You have been unsubscribed.' });
});

module.exports = { subscribe, getSubscribers, unsubscribe };

`


# FILE: controllers\orderController.js

`javascript
const expressAsyncHandler = require("express-async-handler");
const Order = require("../models/orderModel");
const Product = require("../models/productModel");
const Sale = require("../models/saleModel");
const { Wallet } = require("../models/walletModel");
const Notification = require("../models/notificationModel");
const VendorNotification = require("../models/vendorNotificationModel");
const badgeService = require("../services/badgeService");
const { createUserNotification } = require("./userNotificationController");
const { earnPoints } = require("./loyaltyController");
const sendEmail = require("../utils/sendEmail");
const { buildEmailTemplate } = require("../utils/emailTemplate");
const User = require("../models/userModel");
const VendorSubscription = require("../models/vendorSubscriptionModel");
const SubscriptionPlan = require("../models/subscriptionPlanModel");

// ─── Status transition whitelist ─────────────────────────────────────────────
// Vendors can only move orders forward along this chain.
// No jumping to "refunded" or "cancelled" directly.
const ALLOWED_TRANSITIONS = {
  pending:    ["processing", "cancelled"],
  processing: ["shipped"],
  shipped:    ["delivered"],
  delivered:  [], // only the refund flow can touch a delivered order
};


// ─── createOrder ─────────────────────────────────────────────────────────────
const createOrder = expressAsyncHandler(async (req, res) => {
  // FIX 1: Derive user from session — never trust req.body.user
  const userId = req.user._id;

  const { items, shippingAddress, paymentInfo, paymentMethod, isPaid, paidAt, shippingCost } = req.body;

  try {
    // FIX 2: Validate items array before touching anything
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: "Order must contain at least one item." });
    }

    for (const item of items) {
      if (!item.productId || !item.vendorId) {
        return res.status(400).json({ message: "Each item must have a productId and vendorId." });
      }
      if (!item.quantity || item.quantity <= 0) {
        return res.status(400).json({ message: "Item quantity must be greater than zero." });
      }
    }

    // FIX 3: Fetch real prices from the database — never trust client-sent prices
    const productIds = items.map((i) => i.productId);
    const products = await Product.find({ _id: { $in: productIds } });
    const sales = await Sale.find({ _id: { $in: productIds } });
    
    const productMap = new Map();
    products.forEach((p) => productMap.set(p._id.toString(), p));
    sales.forEach((p) => productMap.set(p._id.toString(), p));

    for (const item of items) {
      const product = productMap.get(item.productId.toString());
      if (!product) {
        return res.status(404).json({ message: `Product not found: ${item.productId}` });
      }

      // FIX 4: Check stock availability before committing anything
      if (product.stock < item.quantity) {
        return res.status(400).json({
          message: `Insufficient stock for "${product.name}". Available: ${product.stock}, requested: ${item.quantity}.`,
        });
      }

      // Overwrite client price with the real server-side price
      item.price = product.price || product.discountPrice;
      item.name  = product.name;
      const primaryImage = product.images?.find(img => img.isPrimary)?.url;
      item.image = primaryImage || product.images?.[0]?.url || "";
    }

    const vendorOrdersMap = new Map();
    for (const item of items) {
      const vendorId = item.vendorId;
      if (!vendorOrdersMap.has(vendorId)) vendorOrdersMap.set(vendorId, []);
      vendorOrdersMap.get(vendorId).push(item);
    }

    const isCOD = (paymentMethod || paymentInfo?.method || '').toLowerCase() === 'cash on delivery' || (paymentMethod || paymentInfo?.method || '').toLowerCase() === 'cod';
    const mainOrderStatus = isCOD ? 'pending' : 'payment_pending';
    const subOrderStatus = isCOD ? 'pending_acceptance' : 'payment_pending';

    const subOrders = [];
    let grandTotalPrice = 0;

    for (const [vendorId, vendorItems] of vendorOrdersMap) {
      const vendorTotalPrice = vendorItems.reduce(
        (acc, item) => acc + item.price * item.quantity,
        0
      );
      grandTotalPrice += vendorTotalPrice;

      subOrders.push({
        vendorId,
        vendorName: 'Vendor', // Will be populated when we need it
        items: vendorItems.map((item) => ({
          productId: item.productId,
          name:      item.name,
          quantity:  item.quantity,
          price:     item.price,
          total:     item.price * item.quantity,
          image:     item.image,
          sku:       item.sku || undefined,
        })),
        subtotal: vendorTotalPrice,
        status: subOrderStatus,
        statusHistory: [{ status: subOrderStatus, timestamp: new Date(), note: 'Order created' }],
      });
    }

    const newOrder = new Order({
      items: items.map((item) => ({
        productId: item.productId,
        name:      item.name,
        quantity:  item.quantity,
        price:     item.price,
        vendorId:  item.vendorId,
        image:     item.image,
      })),
      user: userId, // FIX 1: always from session
      vendorId: items[0].vendorId, // Fallback for legacy fields if any single-vendor views remain
      shippingAddress,
      shippingCost: shippingCost || 0,
      subtotal: grandTotalPrice,
      taxAmount: 200,
      totalPrice: grandTotalPrice + (shippingCost || 0) + 200,
      status: mainOrderStatus,
      parentStatus: isPaid ? "paid" : "awaiting_payment",
      paymentInfo,
      isPaid:  isPaid  || false,
      paidAt:  paidAt  || null,
      // Campus delivery fields
      deliveryType:  req.body.deliveryType  || shippingAddress?.deliveryType || 'campus',
      hostelName:    req.body.hostelName    || shippingAddress?.hostelName   || undefined,
      roomNumber:    req.body.roomNumber    || shippingAddress?.roomNumber   || undefined,
      deliveryNotes: req.body.deliveryNotes || shippingAddress?.instructions || undefined,
      // Sub-orders grouped by vendor
      subOrders: subOrders,
    });

    const savedOrder = await newOrder.save();

    // ── Emails: admin notification + buyer confirmation (fire-and-forget) ──
    // These run in the background via .then().catch() — never block the response
    if (isCOD) {
      const { sendOrderConfirmationEmails } = require('../utils/orderEmailHelper');
      sendOrderConfirmationEmails(savedOrder._id).catch(err => console.error('[createOrder] Email notification error (non-fatal):', err.message));
    }

    // Decrement stock for all items
    for (const item of items) {
      let updatedProduct = await Product.findByIdAndUpdate(
        item.productId,
        {
          $inc: {
            stock:        -item.quantity,
            totalSales:    item.quantity,
            totalRevenue:  item.price * item.quantity,
          },
        },
        { new: true }
      );

      if (!updatedProduct) {
        updatedProduct = await Sale.findByIdAndUpdate(
          item.productId,
          { $inc: { stock: -item.quantity } },
          { new: true }
        );
      }

      // Phase 4.2 - Automatic Badge Trigger
      if (updatedProduct && updatedProduct.totalSales !== undefined) {
        await badgeService.refreshProductBadges(updatedProduct);
      }
    }

    // Send notifications to all vendors
    if (isCOD) {
      for (const [vendorId, vendorItems] of vendorOrdersMap) {
        await VendorNotification.create({
          vendor:  vendorId,
          type:    "new_order",
          message: `📦 You received a new sub-order with ${vendorItems.length} item(s)!`,
        });
      }

      await Notification.create({
        type:    "new_order",
        message: `📦 New parent order placed with ${items.length} item(s) across ${subOrders.length} vendor(s)!`,
        relatedEntityId: savedOrder._id,
        relatedEntityType: 'order',
      });
    }

    res.status(201).json({ success: true, orders: [savedOrder], message: "Order created successfully" });
  } catch (error) {
    console.error("Order creation error:", error);
    res.status(500).json({ message: error.message });
  }
});


// ─── getVendorOrders ──────────────────────────────────────────────────────────
const getVendorOrders = expressAsyncHandler(async (req, res) => {
  try {
    const { vendorId } = req.params;

    // FIX 5: Vendors can only read their own orders
    if (vendorId !== req.vendor._id.toString()) {
      return res.status(403).json({ message: "Unauthorised: you can only view your own orders." });
    }

    const parentOrders = await Order.find({ 'subOrders.vendorId': vendorId, status: { $ne: 'payment_pending' } }).sort({ createdAt: -1 }).lean();
    
    const vendorOrders = [];
    for (const order of parentOrders) {
      const mySubOrder = order.subOrders.find(sub => sub.vendorId.toString() === vendorId);
      if (mySubOrder) {
        vendorOrders.push({
          ...order,
          subtotal: mySubOrder.subtotal || 0,
          totalPrice: order.totalPrice,
          status: mySubOrder.status,
          items: mySubOrder.items,
        });
      }
    }

    res.status(200).json({ success: true, orders: vendorOrders });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


// ─── getSingleOrder (admin only) ──────────────────────────────────────────────
const getSingleOrder = expressAsyncHandler(async (req, res) => {
  try {
    // FIX 6: Only admins should be able to fetch any order by ID
    if (req.user.role !== "admin") {
      return res.status(403).json({ message: "Unauthorised: admin access required." });
    }

    const { orderId } = req.params;
    const order = await Order.findById(orderId).populate("vendorId", "name email avatar");

    if (!order) return res.status(404).json({ message: "Order not found" });

    res.status(200).json({ success: true, order });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


// ─── getMyOrderById ───────────────────────────────────────────────────────────
// No changes needed — already correctly scoped to req.user._id
const getMyOrderById = expressAsyncHandler(async (req, res) => {
  const { orderId } = req.params;

  const order = await Order.findOne({ _id: orderId, user: req.user._id })
    .populate("vendorId", "name email avatar")
    .lean();

  if (!order) return res.status(404).json({ message: "Order not found" });

  let changed = false;
  for (const item of order.items) {
    if (!item.image || item.image === '') {
      const product = await Product.findById(item.productId).select("images");
      if (product && product.images && product.images.length > 0) {
        const primaryImage = product.images.find(img => img.isPrimary)?.url;
        item.image = primaryImage || product.images[0].url || "";
        changed = true;
      }
    }
  }

  if (changed) {
    await Order.updateOne({ _id: orderId }, { items: order.items });
  }

  res.status(200).json({ success: true, order });
});


// ─── updateOrderStatus ────────────────────────────────────────────────────────
const updateOrderStatus = expressAsyncHandler(async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status }  = req.body;

    // FIX 7: Derive vendorId from session — never trust the request body
    const vendorId = req.vendor._id.toString();

    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ message: "Order not found" });

    if (order.vendorId.toString() !== vendorId) {
      return res.status(403).json({ message: "Unauthorised: this is not your order." });
    }

    // FIX 8: Enforce allowed status transitions — vendors cannot jump to "refunded" etc.
    const allowedNext = ALLOWED_TRANSITIONS[order.status];
    if (!allowedNext) {
      return res.status(400).json({ message: `No transitions allowed from status "${order.status}".` });
    }
    if (!allowedNext.includes(status)) {
      return res.status(400).json({
        message: `Cannot move order from "${order.status}" to "${status}". Allowed: [${allowedNext.join(", ")}]`,
      });
    }

    const previousStatus = order.status;
    order.status = status;
    
    // Propagate root status update to all suborders to ensure sync
    if (order.subOrders && order.subOrders.length > 0) {
      order.subOrders.forEach(sub => {
        sub.status = status;
        sub.statusHistory.push({
          status: sub.status,
          changedBy: vendorId,
          changedByModel: 'Vendor',
          timestamp: new Date(),
          note: `Vendor updated parent order status to ${status}`
        });
      });
    }
    
    if (status === 'cancelled' && order.paymentStatus === 'paid') {
      order.awaitingManualRefund = true;
    }
    
    await order.save();

    // Escrow trigger on delivery
    if (status === "delivered" && previousStatus !== "delivered") {
      order.escrow = { isEnabled: true, status: "held", releasedToVendor: false };
      order.deliveredAt = new Date();
      await order.save();

      // Award loyalty points to buyer (1 point per 100 Naira spent)
      const pointsEarned = Math.floor(order.totalPrice / 100);
      if (pointsEarned > 0) {
        await earnPoints(
          order.user,
          pointsEarned,
          `Reward for completed order #${order.orderNumber || order._id}`,
          order._id,
          'order_reward'
        );
      }
      
      const badgeService = require("../services/badgeService");
      if (order.items && order.items.length > 0) {
        for (const item of order.items) {
          await badgeService.refreshProductBadges(item.productId);
        }
      }
    }

    const statusFormatted = status
      .replace(/_/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());

    // Send notification to the user
    await createUserNotification(
      order.userId,
      "order_update",
      `Your order #${order.orderNumber || order._id.toString().substring(0, 8)} status is now: ${statusFormatted}`,
      order._id,
      "order"
    );

    // --- NEW: Send Status Update Email ---
    const { sendOrderStatusEmail } = require('../utils/orderEmailHelper');
    sendOrderStatusEmail(order, statusFormatted).catch(err => console.error('[updateVendorOrderStatus] Email error:', err.message));

    res.status(200).json({ message: `Order status updated to "${statusFormatted}"`, order });
  } catch (error) {
    console.error("Error updating order status:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});


// ─── deleteOrder ──────────────────────────────────────────────────────────────
const deleteOrder = expressAsyncHandler(async (req, res) => {
  try {
    const { orderId } = req.params;

    // FIX 9: Derive vendorId from session — never trust req.body.vendorId
    const vendorId = req.vendor._id.toString();

    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ message: "Order not found." });

    if (order.vendorId.toString() !== vendorId) {
      return res.status(403).json({ message: "Unauthorised: this is not your order." });
    }

    // FIX 10: Block deletion of paid or in-progress orders to preserve the audit trail
    const DELETABLE_STATUSES = ["pending", "cancelled"];
    if (!DELETABLE_STATUSES.includes(order.status)) {
      return res.status(400).json({
        message: `Cannot delete an order with status "${order.status}". Only pending or cancelled orders can be deleted.`,
      });
    }

    await order.deleteOne();
    res.json({ message: "Order deleted successfully." });
  } catch (error) {
    res.status(500).json({ message: "Server error." });
  }
});


// ─── getUserOrders ────────────────────────────────────────────────────────────
const getUserOrders = expressAsyncHandler(async (req, res) => {
  try {
    const targetUserId =
      req.user.role === "admin" && req.query.userId
        ? req.query.userId
        : req.user._id;

    const orders = await Order.find({
      user: targetUserId,
    })
      .sort({ createdAt: -1 })
      .lean();

    if (!orders.length) {
      return res.status(200).json({
        success: true,
        orders: [],
      });
    }

    const ordersWithReviews = await Promise.all(
      orders.map(async (order) => {
        const items = order.items || [];
        let orderChanged = false;

        const updatedItems = await Promise.all(
          items.map(async (item) => {
            let itemImage = item.image;
            let hasReviewed = false;
            try {
              const product = await Product.findById(
                item.productId
              ).select("reviews images");

              hasReviewed =
                product?.reviews?.some(
                  (review) =>
                    String(review.user) === String(targetUserId)
                ) || false;

              if (!itemImage || itemImage === '') {
                if (product && product.images && product.images.length > 0) {
                  const primaryImage = product.images.find(img => img.isPrimary)?.url;
                  itemImage = primaryImage || product.images[0].url || "";
                  orderChanged = true;
                }
              }

              return {
                ...item,
                image: itemImage,
                hasReviewed,
              };
            } catch (error) {
              return {
                ...item,
                image: itemImage,
                hasReviewed: false,
              };
            }
          })
        );

        if (orderChanged) {
          await Order.updateOne({ _id: order._id }, { items: updatedItems });
        }

        return {
          ...order,
          items: updatedItems,
        };
      })
    );

    res.status(200).json({
      success: true,
      orders: ordersWithReviews,
    });
  } catch (error) {
    console.error("Error fetching user orders:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});





// ─── getSubOrdersForVendor ────────────────────────────────────────────────────
const getSubOrdersForVendor = expressAsyncHandler(async (req, res) => {
  const vendorId = req.vendor._id;
  const { status, page = 1, limit = 20 } = req.query;
  const skip = (Number(page) - 1) * Number(limit);

  const filter = { 'subOrders.vendorId': vendorId, status: { $ne: 'payment_pending' } };
  const orders = await Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)).lean();

  // Flatten to just this vendor's sub-orders
  const subOrders = [];
  for (const order of orders) {
    for (const so of order.subOrders || []) {
      if (so.vendorId.toString() === vendorId.toString()) {
        if (status && so.status !== status) continue;
        subOrders.push({
          ...so,
          orderId: order._id,
          orderNumber: order.orderNumber,
          customerId: order.user,
          createdAt: order.createdAt,
        });
      }
    }
  }

  res.status(200).json({ success: true, subOrders, total: subOrders.length });
});


// ─── cancelPendingOrder ───────────────────────────────────────────────────────
const cancelPendingOrder = expressAsyncHandler(async (req, res) => {
  try {
    const { orderId } = req.params;
    const userId = req.user._id.toString();

    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ message: "Order not found." });

    if (order.user.toString() !== userId) {
      return res.status(403).json({ message: "Unauthorised: this is not your order." });
    }

    if (order.status !== 'pending' && order.status !== 'payment_pending' && order.parentStatus !== 'awaiting_payment') {
      return res.status(400).json({ message: "Order cannot be cancelled at this stage." });
    }

    // Restore stock
    const Product = require("../models/productModel");
    const Sale = require("../models/saleModel");
    for (const item of order.items) {
      let updatedProduct = await Product.findByIdAndUpdate(
        item.productId,
        {
          $inc: {
            stock:        item.quantity,
            totalSales:   -item.quantity,
            totalRevenue: -(item.price * item.quantity),
          },
        },
        { new: true }
      );

      if (!updatedProduct) {
        updatedProduct = await Sale.findByIdAndUpdate(
          item.productId,
          { $inc: { stock: item.quantity } },
          { new: true }
        );
      }
    }

    order.status = 'cancelled';
    order.parentStatus = 'cancelled';
    if (order.subOrders && order.subOrders.length > 0) {
      order.subOrders.forEach(sub => {
        sub.status = 'cancelled';
        sub.statusHistory.push({
          status: 'cancelled',
          changedBy: userId,
          changedByModel: 'User',
          timestamp: new Date(),
          note: 'Customer cancelled the order before payment.'
        });
      });
    }

    order.statusHistory = order.statusHistory || [];
    order.statusHistory.push({
      status: 'cancelled',
      timestamp: new Date(),
      note: 'Customer cancelled the order before payment.'
    });

    await order.save();
    res.json({ message: "Order cancelled successfully." });
  } catch (error) {
    res.status(500).json({ message: "Server error." });
  }
});

module.exports = {
  cancelPendingOrder,
  createOrder,
  getVendorOrders,
  getSingleOrder,
  getMyOrderById,
  updateOrderStatus,
  getSubOrdersForVendor,
  deleteOrder,
  getUserOrders,
};

`


# FILE: controllers\paystackController.js

`javascript
// backend/controllers/paystackController.js
const axios = require('axios');
const crypto = require('crypto');
const orderModel = require('../models/orderModel');
const Vendor = require('../models/vendorModel');
const VendorPayment = require('../models/vendorPaymentModel');
const Notification = require('../models/notificationModel');
const { sendRegistrationPaymentEmails, sendSubscriptionPaymentEmails, sendBoostPaymentEmails } = require('../utils/vendorEmailHelper');

// Initialize Paystack transaction
exports.initializePayment = async (req, res) => {
  const { email, amount, orderId } = req.body;
  try {
    const payload = {
      email,
      amount,
      metadata: { orderId },
    };

    const response = await axios.post(
      'https://api.paystack.co/transaction/initialize',
      payload,
      {
        headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` },
        timeout: 15000,
      }
    );

    // Send back Paystack response (includes authorization_url and reference)
    res.json(response.data);

  } catch (err) {
    console.error('Paystack initialize error:', err.response?.data || err.message);
    res.status(500).json({ error: 'Failed to initialize payment' });
  }
};

// Handle Payment Callback (After vendor completes payment on Paystack)
exports.handlePaymentCallback = async (req, res) => {
  try {
    const { reference, vendorId } = req.query;

    if (!reference) {
      return res.status(400).json({ error: 'Payment reference is required' });
    }

    // Verify with Paystack
    const response = await axios.get(
      `https://api.paystack.co/transaction/verify/${reference}`,
      {
        headers: {
          Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
        },
      }
    );

    const paymentData = response.data.data;
    console.log('🔍 Payment Data:', paymentData);

    if (paymentData.status !== 'success') {
      console.log('❌ Payment failed:', paymentData.status);
      // Redirect to frontend with error
      return res.redirect(
        `${process.env.FRONTEND_URL}/vendor/dashboard?payment=failed&message=Payment+verification+failed`
      );

    }

    const { vendorId: metadataVendorId, type } = paymentData.metadata;
    const finalVendorId = vendorId || metadataVendorId;

    if (!finalVendorId) {
      return res.redirect(
        `${process.env.FRONTEND_URL}/vendor/dashboard?payment=failed&message=Vendor+ID+not+found`
      );

    }

    const vendor = await Vendor.findById(finalVendorId);

    if (!vendor) {
      return res.redirect(
        `${process.env.FRONTEND_URL}/vendor-dashboard?payment=failed&message=Vendor+not+found`
      );
    }

    // Check if payment already exists
    let vendorPayment = await VendorPayment.findOne({ paystackReference: reference });

    if (!vendorPayment) {
      vendorPayment = await VendorPayment.create({
        vendor: finalVendorId,
        type: type || 'registration_fee',
        amount: paymentData.amount / 100, // Convert from kobo to Naira
        currency: paymentData.currency,
        paystackReference: reference,
        paymentStatus: 'completed',
        approvalStatus: 'pending',
        paystackResponse: paymentData,
        metadata: {
          vendorEmail: vendor.email,
          vendorName: vendor.name,
          paymentCycle: type === 'subscription' ? 'renewal' : 'registration',
        },
      });

      console.log('✅ VendorPayment created:', vendorPayment._id);
      
      // --- NEW: Send Vendor Payment Emails ---
      if (type === 'registration_fee') {
        sendRegistrationPaymentEmails(vendor.email, vendor.name, paymentData.amount / 100).catch(err => console.error(err));
      } else {
        sendSubscriptionPaymentEmails(vendor.email, vendor.name, "Subscription", paymentData.amount / 100).catch(err => console.error(err));
      }
    } else {
      const wasPending = vendorPayment.paymentStatus !== 'completed';
      vendorPayment.paymentStatus = 'completed';
      vendorPayment.paystackResponse = paymentData;
      await vendorPayment.save();

      // --- NEW: Send Vendor Payment Emails ---
      if (wasPending) {
        if (type === 'registration_fee') {
          sendRegistrationPaymentEmails(vendor.email, vendor.name, paymentData.amount / 100).catch(err => console.error(err));
        } else {
          sendSubscriptionPaymentEmails(vendor.email, vendor.name, "Subscription", paymentData.amount / 100).catch(err => console.error(err));
        }
      }
    }  console.log('✅ VendorPayment updated:', vendorPayment._id);

    // Update vendor registration fee status
    if (type === 'registration_fee' || !type) {
      await Vendor.findByIdAndUpdate(
        finalVendorId,
        {
          registrationFeePaid: true,
          paystackReference: reference,
        },
        { new: true, runValidators: false }
      );
      console.log('✅ Vendor marked as paid:', finalVendorId);
    }

    // Create admin notification
    await Notification.create({
      type: 'new_vendor',
      message: `💳 Vendor ${vendor.name} (${vendor.email}) paid ${type === 'subscription' ? 'subscription' : 'registration fee'}. Awaiting approval.`,
    });


    console.log('✅ Admin notification created');

    // Redirect vendor to success page
    return res.redirect(
      `${process.env.FRONTEND_URL}/vendor/dashboard/${finalVendorId}?payment=success&message=Payment+verified+successfully.+Your+account+is+under+review.&reference=${reference}`
    );
  } catch (error) {
    console.error('❌ Payment callback error:', error.message);
    return res.redirect(
      `${process.env.FRONTEND_URL}/vendor/dashboard/${finalVendorId}?payment=error&message=${encodeURIComponent(error.message)}`
    );
  }

};

// Verify Vendor Payment (Registration Fee or Subscription)
exports.verifyVendorPayment = async (req, res) => {
  try {
    const { reference } = req.query;

    if (!reference) {
      return res.status(400).json({ error: 'Payment reference is required' });
    }

    // Verify with Paystack
    const response = await axios.get(
      `https://api.paystack.co/transaction/verify/${reference}`,
      {
        headers: {
          Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
        },
      }
    );

    const paymentData = response.data.data;

    if (paymentData.status !== 'success') {
      return res.status(400).json({ error: 'Payment verification failed' });
    }

    const { vendorId, type } = paymentData.metadata;
    const vendor = await Vendor.findById(vendorId);

    if (!vendor) {
      return res.status(404).json({ error: 'Vendor not found' });
    }

    // Create or update VendorPayment record
    let vendorPayment = await VendorPayment.findOne({ paystackReference: reference });

    if (!vendorPayment) {
      vendorPayment = await VendorPayment.create({
        vendor: vendorId,
        type: type || 'registration_fee',
        amount: paymentData.amount / 100, // Convert from kobo to Naira
        currency: paymentData.currency,
        paystackReference: reference,
        paymentStatus: 'completed',
        approvalStatus: 'pending',
        paystackResponse: paymentData,
        metadata: {
          vendorEmail: vendor.email,
          vendorName: vendor.name,
          paymentCycle: type === 'subscription' ? 'renewal' : 'registration',
        },
      });
      // --- NEW: Send Vendor Payment Emails ---
      if (type === 'registration_fee') {
        sendRegistrationPaymentEmails(vendor.email, vendor.name, amount).catch(err => console.error(err));
      } else {
        sendSubscriptionPaymentEmails(vendor.email, vendor.name, "Subscription", amount).catch(err => console.error(err));
      }
    } else {
      // Update existing payment record if it wasn't already completed
      const wasPending = vendorPayment.paymentStatus !== 'completed';
      vendorPayment.paymentStatus = 'completed';
      vendorPayment.paystackResponse = paymentData;
      await vendorPayment.save();

      // --- NEW: Send Vendor Payment Emails ---
      if (wasPending) {
        if (type === 'registration_fee') {
          sendRegistrationPaymentEmails(vendor.email, vendor.name, amount).catch(err => console.error(err));
        } else {
          sendSubscriptionPaymentEmails(vendor.email, vendor.name, "Subscription", amount).catch(err => console.error(err));
        }
      }
    }

    // Update vendor registration fee status
    if (type === 'registration_fee') {
      await Vendor.findByIdAndUpdate(
        vendorId,
        {
          registrationFeePaid: true,
          paystackReference: reference,
        },
        { new: true, runValidators: false }
      );
    }

    // Create admin notification
    await Notification.create({
      type: 'new_vendor',

      message: `💳 Vendor ${vendor.name} (${vendor.email}) paid ${type === 'registration_fee' ? 'registration fee' : 'subscription'}. Awaiting approval.`,
    });

    res.status(200).json({
      success: true,
      message: 'Payment verified successfully. Awaiting admin approval.',
      vendorPayment,
    });
  } catch (error) {
    console.error('Payment verification error:', error);
    res.status(500).json({ error: 'Payment verification failed', details: error.message });
  }
};

// Handle Paystack webhook
exports.handleWebhook = async (req, res) => {
  // Verify Paystack signature【55†L175-L184】
  const hash = crypto
    .createHmac('sha512', process.env.PAYSTACK_SECRET_KEY)
    .update(JSON.stringify(req.body))
    .digest('hex');
  if (hash !== req.headers['x-paystack-signature']) {
    console.error('Invalid Paystack signature');
    return res.status(400).send('Invalid signature');
  }
  const event = req.body;
  if (event.event === 'charge.success') {
    const { reference, amount, currency, metadata } = event.data;
    const { orderId, vendorId, type, paymentType } = metadata;

    try {
      // Handle product boost payment
      if (paymentType === 'product_boost') {
        const ProductBoost = require('../models/productBoostModel');
        const Product = require('../models/productModel');
        const Sale = require('../models/saleModel');
        const { productId, itemType, tier, pricePaid, rankingBonus, durationDays, label } = metadata;
        
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + parseInt(durationDays, 10));

        // Idempotency check
        const existingBoost = await ProductBoost.findOne({ paystackReference: reference });
        if (!existingBoost) {
           await ProductBoost.create({
             vendorId,
             productId,
             tier,
             pricePaid,
             rankingBonus,
             paidWith: 'paystack',
             paystackReference: reference,
             expiresAt,
             status: 'active'
           });

           let product = null;
           if (itemType === 'sale') {
             product = await Sale.findById(productId);
           } else {
             product = await Product.findById(productId);
           }
           
           if (product) {
              product.activeBoost = { tier, label, rankingBonus, expiresAt, status: 'active' };
              await product.save();
           }
           console.log(`Product/Sale ${productId} boosted successfully via Paystack`);

           // --- NEW: Send Boost Payment Emails ---
           const vendor = await Vendor.findById(vendorId);
           if (vendor) {
             sendBoostPaymentEmails(vendor.email, vendor.name, amount / 100).catch(err => console.error(err));
           }
        }
        return res.sendStatus(200);
      }
      // Handle order payment
      if (orderId) {
        const existingOrder = await orderModel.findById(orderId);
        if (existingOrder && existingOrder.paymentStatus !== 'paid') {
          existingOrder.paymentStatus = 'paid';
          existingOrder.parentStatus = 'in_fulfillment';
          existingOrder.isPaid = true;
          existingOrder.paidAt = new Date();
          existingOrder.paymentInfo = {
            ...existingOrder.paymentInfo,
            transactionId: event.data.id,
            status: 'Completed',
            method: 'paystack',
            reference: reference,
            paidAmount: amount / 100,
            paidAt: new Date(),
          };
          existingOrder.paymentReference = reference;
          existingOrder.statusHistory = existingOrder.statusHistory || [];
          existingOrder.statusHistory.push({
            status: 'paid',
            timestamp: new Date(),
            note: `Payment confirmed via Paystack. Ref: ${reference}`,
          });

          existingOrder.status = 'pending';

          // Update sub-orders and send vendor notifications
          const VendorNotification = require('../models/vendorNotificationModel');
          if (existingOrder.subOrders && existingOrder.subOrders.length > 0) {
            for (const sub of existingOrder.subOrders) {
              sub.status = 'pending_acceptance';
              sub.statusHistory.push({ status: 'pending_acceptance', timestamp: new Date(), note: 'Order paid - awaiting vendor acceptance' });
              
              await VendorNotification.create({
                vendor: sub.vendorId,
                type: "new_order",
                message: `📦 You received a new sub-order with ${sub.items.length} item(s)!`,
              });
            }
          }
          await Notification.create({
            type:    "new_order",
            message: `📦 New parent order paid with ${existingOrder.items.length} item(s)!`,
            relatedEntityId: existingOrder._id,
            relatedEntityType: 'order',
          });

          await existingOrder.save();

          // Process commission and pending wallet balance
          const { processOrderPaymentCommission } = require('../services/commissionService');
          await processOrderPaymentCommission(existingOrder);

          // Notify customer
          const Notification = require('../models/notificationModel');
          await Notification.create({
            userId: existingOrder.user,
            target: 'user',
            type: 'payment_received',
            message: `Your order #${existingOrder.orderNumber} has been paid successfully and is now in fulfillment.`,
            relatedEntityId: existingOrder._id,
            relatedEntityType: 'order',
            isRead: false,
          });

          console.log(`Order ${orderId} paid and moved to in_fulfillment`);
        }
      }

      // Handle vendor payment
      if (vendorId) {
        const vendor = await Vendor.findById(vendorId);
        if (vendor) {
          let vendorPayment = await VendorPayment.findOne({ paystackReference: reference });

          if (!vendorPayment) {
            vendorPayment = await VendorPayment.create({
              vendor: vendorId,
              type: type || 'registration_fee',
              amount: amount / 100, // Convert from kobo to Naira
              currency: currency,
              paystackReference: reference,
              paymentStatus: 'completed',
              approvalStatus: 'pending',
              paystackResponse: event.data,
              metadata: {
                vendorEmail: vendor.email,
                vendorName: vendor.name,
                paymentCycle: type === 'subscription' ? 'renewal' : 'registration',
              },
            });

            // --- NEW: Send Vendor Payment Emails ---
            if (type === 'registration_fee') {
              sendRegistrationPaymentEmails(vendor.email, vendor.name, amount / 100).catch(err => console.error(err));
            } else {
              sendSubscriptionPaymentEmails(vendor.email, vendor.name, "Subscription", amount / 100).catch(err => console.error(err));
            }
          } else {
            const wasPending = vendorPayment.paymentStatus !== 'completed';
            vendorPayment.paymentStatus = 'completed';
            vendorPayment.paystackResponse = event.data;
            await vendorPayment.save();

            // --- NEW: Send Vendor Payment Emails ---
            if (wasPending) {
              if (type === 'registration_fee') {
                sendRegistrationPaymentEmails(vendor.email, vendor.name, amount / 100).catch(err => console.error(err));
              } else {
                sendSubscriptionPaymentEmails(vendor.email, vendor.name, "Subscription", amount / 100).catch(err => console.error(err));
              }
            }
          }

          console.log(`Vendor payment recorded for ${vendor.name}`);
        }
      }
    } catch (dbErr) {
      console.error('DB update error:', dbErr);
    }
  } else if (event.event === 'transfer.success' || event.event === 'transfer.failed' || event.event === 'transfer.reversed') {
    try {
      const { reference, status } = event.data;
      // We stored our internal reference on the transfer
      const WithdrawalRequest = require('../models/withdrawalRequestModel');
      const WalletTransaction = require('../models/walletTransactionModel');
      const Wallet = require('../models/walletModel');

      const withdrawal = await WithdrawalRequest.findOne({ reference });
      if (withdrawal) {
        if (event.event === 'transfer.success') {
          withdrawal.status = 'paid';
          
          const transaction = await WalletTransaction.findOne({ referenceId: withdrawal._id.toString() });
          if (transaction) {
            transaction.status = 'completed';
            await transaction.save();
          }
        } else if (event.event === 'transfer.failed' || event.event === 'transfer.reversed') {
          withdrawal.status = 'failed';
          withdrawal.adminNotes = `Transfer failed/reversed via Paystack: ${event.data.reason || 'Unknown reason'}`;

          const transaction = await WalletTransaction.findOne({ referenceId: withdrawal._id.toString() });
          if (transaction) {
            transaction.status = 'failed';
            await transaction.save();
          }

          // Refund the vendor's wallet
          const wallet = await Wallet.findOne({ vendor: withdrawal.vendorId });
          if (wallet) {
            wallet.balance += withdrawal.amount;
            wallet.totalWithdrawn -= withdrawal.amount;
            await wallet.save();
          }
        }
        await withdrawal.save();
        console.log(`Withdrawal ${reference} updated to ${withdrawal.status} via Webhook`);
      }
    } catch (err) {
      console.error('Transfer webhook error:', err);
    }
  }

  // Acknowledge receipt of webhook
  res.sendStatus(200);
};

exports.verifyOrderPayment = async (req, res) => {
  try {
    const { reference, orderId } = req.body;
    if (!reference) {
      return res.status(400).json({ error: 'Payment reference is required' });
    }

    const response = await axios.get(
      `https://api.paystack.co/transaction/verify/${reference}`,
      {
        headers: {
          Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
        },
      }
    );

    const paymentData = response.data.data;
    if (paymentData.status === 'success') {
      const existingOrder = await orderModel.findById(orderId);
      if (existingOrder && existingOrder.paymentStatus !== 'paid') {
        existingOrder.paymentStatus = 'paid';
        existingOrder.parentStatus = 'in_fulfillment';
        existingOrder.isPaid = true;
        existingOrder.paidAt = new Date();
        existingOrder.paymentInfo = {
          ...existingOrder.paymentInfo,
          transactionId: paymentData.id,
          status: 'Completed',
          method: 'paystack',
          reference: reference,
          paidAmount: paymentData.amount / 100,
          paidAt: new Date(),
        };
        existingOrder.paymentReference = reference;
        existingOrder.statusHistory = existingOrder.statusHistory || [];
        existingOrder.statusHistory.push({
          status: 'paid',
          timestamp: new Date(),
          note: `Payment confirmed via Paystack API (Frontend verify). Ref: ${reference}`,
        });

        existingOrder.status = 'pending';

        // Update sub-orders and send vendor notifications
        const VendorNotification = require('../models/vendorNotificationModel');
        if (existingOrder.subOrders && existingOrder.subOrders.length > 0) {
          for (const sub of existingOrder.subOrders) {
            sub.status = 'pending_acceptance';
            sub.statusHistory.push({ status: 'pending_acceptance', timestamp: new Date(), note: 'Order paid - awaiting vendor acceptance' });
            
            await VendorNotification.create({
              vendor: sub.vendorId,
              type: "new_order",
              message: `📦 You received a new sub-order with ${sub.items.length} item(s)!`,
            });
          }
        }
        await Notification.create({
          type:    "new_order",
          message: `📦 New parent order paid with ${existingOrder.items.length} item(s)!`,
          relatedEntityId: existingOrder._id,
          relatedEntityType: 'order',
        });

        await existingOrder.save();

        const { processOrderPaymentCommission } = require('../services/commissionService');
        await processOrderPaymentCommission(existingOrder);

        // --- NEW: Send Confirmation Emails ---
        const { sendOrderConfirmationEmails } = require('../utils/orderEmailHelper');
        sendOrderConfirmationEmails(existingOrder._id).catch(err => console.error('[verifyOrderPayment] Email error:', err.message));

        return res.status(200).json({ success: true, message: 'Payment verified and order updated' });
      }
      return res.status(200).json({ success: true, message: 'Payment verified (already processed)' });
    } else {
      return res.status(400).json({ error: 'Payment not successful on Paystack' });
    }
  } catch (error) {
    console.error('Verify Order Payment Error:', error.response?.data || error.message);
    return res.status(500).json({ error: 'Verification failed' });
  }
};

exports.verifyBoostPayment = async (req, res) => {
  try {
    const { reference } = req.query;
    if (!reference) return res.status(400).json({ error: 'Reference required' });

    const response = await axios.get(
      `https://api.paystack.co/transaction/verify/${reference}`,
      { headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` } }
    );
    const paymentData = response.data.data;
    if (paymentData.status !== 'success') return res.status(400).json({ error: 'Payment failed' });

    const ProductBoost = require('../models/productBoostModel');
    const Product = require('../models/productModel');
    const Sale = require('../models/saleModel');
    const { productId, itemType, tier, pricePaid, rankingBonus, durationDays, label, vendorId, paymentType } = paymentData.metadata;
    if (paymentType !== 'product_boost') return res.status(400).json({ error: 'Not a boost payment' });
    
    let existingBoost = await ProductBoost.findOne({ paystackReference: reference });
    if (!existingBoost) {
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + parseInt(durationDays || 7, 10));

      await ProductBoost.create({
        vendorId, productId, tier, pricePaid, rankingBonus,
        paidWith: 'paystack', paystackReference: reference, expiresAt, status: 'active'
      });
      // --- NEW: Send Boost Payment Emails ---
      const vendor = await Vendor.findById(vendorId);
      if (vendor) {
        sendBoostPaymentEmails(vendor.email, vendor.name, pricePaid).catch(err => console.error(err));
      }
    }

    const expiresAt = existingBoost ? existingBoost.expiresAt : new Date(Date.now() + parseInt(durationDays || 7, 10) * 24 * 60 * 60 * 1000);

    let product = null;
    if (itemType === 'sale') {
      product = await Sale.findById(productId);
    } else {
      product = await Product.findById(productId);
    }
    
    if (product) {
      product.activeBoost = { tier, label, rankingBonus, expiresAt, status: 'active' };
      await product.save();
    }
    return res.status(200).json({ success: true, message: 'Boost payment verified' });
  } catch (error) {
    console.error('Verify Boost Error:', error);
    return res.status(500).json({ error: 'Verification failed' });
  }
};

`


# FILE: controllers\productController.js

`javascript
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const mongoose = require('mongoose');
const expressAsyncHandler = require('express-async-handler');

const Product = require('../models/productModel');
const Vendor = require('../models/vendorModel');
const MainCategory = require('../models/mainCategory');
const SubCategory = require('../models/subCategory');
const SubSubCategory = require('../models/subSubCategory');

// ── Adjust this path to wherever rankingEngine.js lives in your project ──
const rankingEngine = require('../services/rankingEngine'); // Adjust the path as needed
const skuGenerator = require('../services/skuGenerator');
const subscriptionService = require('../services/subscriptionService');
const badgeService = require('../services/badgeService');
const uploadImages = require('../utils/uploadImages');
const sendEmail = require('../utils/sendEmail');
const { buildEmailTemplate } = require('../utils/emailTemplate');

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Escape regex special characters
const escapeRegex = (str = '') => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Find category by ID or slug
const findCategory = async (model, value) => {
  if (!value) return null;
  if (mongoose.Types.ObjectId.isValid(value)) {
    return model.findById(value);
  }
  const escaped = escapeRegex(value);
  return model.findOne({ slug: new RegExp(`^${escaped}$`, 'i') });
};

// Upload images locally and return public URLs
// Removed local uploadImages in favor of utils/uploadImages

const toIdString = (value) => {
  if (!value) return '';
  if (typeof value === 'object' && value._id) return String(value._id);
  return String(value);
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/products/ranked  — ranked, filtered, paginated product listing
// ─────────────────────────────────────────────────────────────────────────────
const getRankedProducts = expressAsyncHandler(async (req, res) => {
  try {
    const {
      page = '1',
      limit = '20',
      category,        // ObjectId _id OR slug OR comma-separated list
      search,          // full-text search string
      minPrice,
      maxPrice,
      rating,          // minimum rating (1-5)
      sort = 'ranked', // "ranked"|"price_asc"|"price_desc"|"newest"|"rating"|"best_selling"
      excludeSponsored,
      brand,
      section,         // "deals"|"new"|"promoted"|"subscription"
    } = req.query;

    const result = await rankingEngine.getHomepageProducts({
      page: Math.max(1, parseInt(page, 10) || 1),
      limit: Math.min(100, Math.max(1, parseInt(limit, 10) || 20)),
      category: category || undefined,
      searchQuery: (search || '').trim(),
      minPrice: minPrice ? parseFloat(minPrice) : undefined,
      maxPrice: maxPrice ? parseFloat(maxPrice) : undefined,
      minRating: rating ? parseFloat(rating) : 0,
      sortBy: sort,
      excludeSponsored: excludeSponsored === 'true',
      brand: brand || undefined,
      section: section || undefined,
    });

    return res.status(200).json({
      success: true,
      products: result.products,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error('getRankedProducts error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch ranked products',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/products  — create product
// ─────────────────────────────────────────────────────────────────────────────
const createProduct = expressAsyncHandler(async (req, res) => {
  const {
    mainCategory,
    subCategory,
    subSubCategory,
    brand,
    vendorId,
    isFeatured,
    attributes: attributesRaw,
    name,
    description,
    originalPrice,
    discountPrice,
    stock,
  } = req.body;

  try {
    const vendor = await Vendor.findById(vendorId);

    let finalPrice = Number(req.body.price || originalPrice);
    let finalCompareAtPrice = req.body.compareAtPrice !== undefined ? Number(req.body.compareAtPrice) : (discountPrice ? Number(discountPrice) : undefined);

    // If using originalPrice/discountPrice convention, price is the selling price (lower) and compareAtPrice is the original (higher)
    if (originalPrice !== undefined) {
      const pOrig = Number(originalPrice);
      const pDisc = discountPrice ? Number(discountPrice) : 0;
      if (pDisc > 0 && pDisc < pOrig) {
        finalPrice = pDisc;
        finalCompareAtPrice = pOrig;
      } else {
        finalPrice = pOrig;
        finalCompareAtPrice = undefined;
      }
    }

    const price = finalPrice;
    const compareAtPrice = finalCompareAtPrice;
    let discountPercent = 0;
    if (compareAtPrice && compareAtPrice > price) {
      discountPercent = Math.round(((compareAtPrice - price) / compareAtPrice) * 100);
    }

    if (!vendor) {
      return res.status(400).json({ message: 'Vendor Id is invalid!' });
    }

    if (vendor.status !== 'approved') {
      return res.status(403).json({
        message: 'Your vendor account is not yet approved.',
      });
    }

    // NEW: Enforce Subscription Limits
    const limitCheck = await subscriptionService.canCreateProduct(vendorId);
    if (!limitCheck.allowed) {
      return res.status(403).json({
        message: limitCheck.reason,
      });
    }

    if (vendor.subscription?.status !== 'active') {
      return res.status(403).json({
        message: 'You need an active subscription to upload products.',
      });
    }

    let attributes = {};
    if (attributesRaw) {
      try {
        attributes =
          typeof attributesRaw === 'string'
            ? JSON.parse(attributesRaw)
            : attributesRaw;
      } catch {
        return res.status(400).json({ message: 'Invalid attributes format' });
      }
    }

    const existingMainCategory = await findCategory(MainCategory, mainCategory);
    const existingSubCategory = await findCategory(SubCategory, subCategory);
    const existingSubSubCategory = await findCategory(SubSubCategory, subSubCategory);

    if (!existingMainCategory || !existingSubCategory || (subSubCategory && !existingSubSubCategory)) {
      return res.status(400).json({
        message: 'Invalid category, subcategory, or sub-subcategory ID or name',
      });
    }

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        message: 'At least one product image is required',
      });
    }

    const images = await uploadImages(req.files);

    const sku = skuGenerator.generate(vendor, existingSubCategory, { isDigital: false, hasVariants: false, uniqueId: Date.now().toString().slice(-4) });
    const barcode = skuGenerator.generateBarcode();

    const isFeatured = req.body.isFeatured === 'true' || req.body.isFeatured === true;
    const isSponsoredReq = req.body.isSponsored === 'true' || req.body.isSponsored === true;

    // NEW: Enforce Sponsored Slots Limit
    let isSponsored = false;
    let sponsorshipPackage = "none";
    if (isSponsoredReq) {
      const sponsorCheck = await subscriptionService.canSponsorProduct(vendorId);
      if (!sponsorCheck.allowed) {
        return res.status(403).json({
          message: sponsorCheck.reason,
        });
      }
      isSponsored = true;
      sponsorshipPackage = "silver"; // default applied package
    }

    const productData = {
      name,
      description,
      sku,
      barcode,
      mainCategory: existingMainCategory._id,
      subCategory: existingSubCategory._id,
      subSubCategory: existingSubSubCategory?._id,
      brand,
      price: Number(price),
      compareAtPrice: compareAtPrice ? Number(compareAtPrice) : undefined,
      discountPercent,
      stock: Number(stock),
      vendorId,
      vendor: {
        name: vendor.name,
        avatar: vendor.avatar,
        createdAt: vendor.createdAt,
        phoneNumber: vendor.phoneNumber,
        email: vendor.email,
      },
      isFeatured,
      isSponsored,
      sponsorshipPackage,
      isApproved: true,
      attributes: new Map(Object.entries(attributes)),
      images,
      reviews: [],
      numReviews: 0,
      rating: 0,
      ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
    };

    const product = await Product.create(productData);

    // ── Email: notify admin of new product listing (fire-and-forget) ──
    const adminProductLink = `${process.env.FRONTEND_URL || 'http://localhost:3001'}/admin/products/${product._id}`;
    const productBodyHtml = `
      <p style="margin:0 0 16px;color:#374151;">A vendor has listed a new product on the platform.</p>
      <table style="width:100%;border-collapse:collapse;margin-bottom:20px;">
        <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;width:140px;">Product</td><td style="padding:8px 0;color:#111827;font-weight:600;">${product.name}</td></tr>
        <tr style="background:#f9fafb;"><td style="padding:8px 6px;color:#6b7280;font-size:14px;">Vendor</td><td style="padding:8px 6px;color:#111827;">${vendor.name}</td></tr>
        <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Category</td><td style="padding:8px 0;color:#111827;">${existingMainCategory.name} › ${existingSubCategory.name}${existingSubSubCategory ? ' › ' + existingSubSubCategory.name : ''}</td></tr>
        <tr style="background:#f9fafb;"><td style="padding:8px 6px;color:#6b7280;font-size:14px;">Price</td><td style="padding:8px 6px;color:#111827;">₦${Number(product.price).toLocaleString()}</td></tr>
        <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Stock</td><td style="padding:8px 0;color:#111827;">${product.stock} units</td></tr>
      </table>
      <a href="${adminProductLink}" style="display:inline-block;background:#10b981;color:#ffffff;font-weight:600;padding:12px 24px;border-radius:8px;text-decoration:none;font-size:14px;">View Product in Admin →</a>
    `;
    sendEmail({
      to: process.env.ADMIN_EMAIL,
      subject: `New Product Listed: "${product.name}" by ${vendor.name}`,
      html: buildEmailTemplate({ title: 'New Product Listed', body: productBodyHtml, preheader: `${vendor.name} just added "${product.name}" for ₦${Number(product.price).toLocaleString()}.` }),
    });
    // ────────────────────────────────────────────────────────────────────────────

    // Phase 4.2 - Automatic Badge Trigger
    await badgeService.refreshProductBadges(product);


    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      product,
    });
  } catch (error) {
    console.error('Create product error:', error);
    const statusCode = error.message.includes('Unsupported') ? 400 : 500;
    return res.status(statusCode).json({
      message: error.message || 'Server error',
      error: process.env.NODE_ENV === 'development' ? error.stack : undefined,
    });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/products/vendor/:vendorId  — all products of a store
// ─────────────────────────────────────────────────────────────────────────────
const getVendorAllProducts = expressAsyncHandler(async (req, res) => {
  const { vendorId } = req.params;

  try {
    if (!mongoose.Types.ObjectId.isValid(vendorId)) {
      return res.status(400).json({ message: 'Invalid vendor ID' });
    }

    const result = await rankingEngine._dbLevelSort({ vendorId }, 'newest', 1, 1000);

    return res.status(200).json({ success: true, products: result.products || [] });
  } catch (error) {
    console.error('Error fetching products:', error.message);
    return res.status(500).json({ message: 'Server error' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// DELETE /api/products/:id
// ─────────────────────────────────────────────────────────────────────────────
const deleteProduct = expressAsyncHandler(async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    res.status(200).json({ success: true, message: 'Product deleted successfully' });
  } catch (error) {
    return res.status(400).json({ message: 'Product not found' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// PATCH /api/products/:id  — update product
// ─────────────────────────────────────────────────────────────────────────────
const updateProduct = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;
  const { 
    name, 
    price, 
    originalPrice,
    compareAtPrice, 
    discountPrice,
    stock, 
    brand, 
    mainCategory, 
    subCategory, 
    subSubCategory,
    isSponsored
  } = req.body;

  try {
    let finalPrice = price !== undefined ? Number(price) : undefined;
    let finalCompareAtPrice = compareAtPrice !== undefined ? Number(compareAtPrice) : undefined;

    if (originalPrice !== undefined || discountPrice !== undefined) {
      const pOrig = originalPrice !== undefined ? Number(originalPrice) : undefined;
      const pDisc = discountPrice !== undefined ? Number(discountPrice) : undefined;

      if (pDisc > 0 && pOrig > 0 && pDisc < pOrig) {
        finalPrice = pDisc;
        finalCompareAtPrice = pOrig;
      } else if (pOrig > 0 && (!pDisc || pDisc >= pOrig)) {
        finalPrice = pOrig;
        finalCompareAtPrice = null; // Unset compare at price
      }
    }

    const updateData = { name, stock, brand };
    
    if (finalPrice !== undefined) updateData.price = finalPrice;
    if (finalCompareAtPrice !== undefined) {
      updateData.compareAtPrice = finalCompareAtPrice;
    } else if (finalCompareAtPrice === null) {
      updateData.$unset = { compareAtPrice: 1 };
    }

    // Calculate discount percent for update
    // We need to fetch the existing product to know current prices if only one is updated
    const existingProduct = await Product.findById(id);
    if (!existingProduct) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const newPrice = finalPrice !== undefined ? finalPrice : existingProduct.price;
    const newCompareAtPrice = finalCompareAtPrice !== undefined 
      ? (finalCompareAtPrice === null ? 0 : finalCompareAtPrice) 
      : (existingProduct.compareAtPrice || 0);

    if (newCompareAtPrice > newPrice) {
      updateData.discountPercent = Math.round(((newCompareAtPrice - newPrice) / newCompareAtPrice) * 100);
    } else {
      updateData.discountPercent = 0;
    }

    if (mainCategory) {
      const existingMainCategory = await findCategory(MainCategory, mainCategory);
      if (!existingMainCategory) return res.status(400).json({ message: 'Invalid main category' });
      updateData.mainCategory = existingMainCategory._id;
    }
    if (subCategory) {
      const existingSubCategory = await findCategory(SubCategory, subCategory);
      if (!existingSubCategory) return res.status(400).json({ message: 'Invalid sub category' });
      updateData.subCategory = existingSubCategory._id;
    }
    if (subSubCategory) {
      const existingSubSubCategory = await findCategory(SubSubCategory, subSubCategory);
      if (!existingSubSubCategory) return res.status(400).json({ message: 'Invalid sub-sub category' });
      updateData.subSubCategory = existingSubSubCategory._id;
    }

    if (isSponsored !== undefined) {
      const isSponsoredReq = isSponsored === 'true' || isSponsored === true;
      if (isSponsoredReq && !existingProduct.isSponsored) {
        // Enforce Sponsored Slots Limit
        const sponsorCheck = await subscriptionService.canSponsorProduct(existingProduct.vendorId);
        if (!sponsorCheck.allowed) {
          return res.status(403).json({
            message: sponsorCheck.reason,
          });
        }
        updateData.isSponsored = true;
        updateData.sponsorshipPackage = "silver";
      } else if (!isSponsoredReq && existingProduct.isSponsored) {
        updateData.isSponsored = false;
        updateData.sponsorshipPackage = "none";
      }
    }

    const updatedProduct = await Product.findByIdAndUpdate(
      id,
      updateData,
      { new: true }
    );

    if (!updatedProduct) {
      return res.status(404).json({ message: 'Product not found' });
    }

    // Phase 4.2 - Automatic Badge Trigger
    await badgeService.refreshProductBadges(updatedProduct);

    res.json(updatedProduct);
  } catch (error) {
    console.error('Update product error:', error);
    res.status(500).json({ message: 'Error updating product', error: error.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/products  — all products (admin/internal use; no approval filter)
// ─────────────────────────────────────────────────────────────────────────────
const getAllProducts = expressAsyncHandler(async (req, res) => {
  try {
    const result = await rankingEngine._dbLevelSort({}, 'newest', 1, 1000);

    if (!result.products) {
      return res.status(404).json({ message: 'No products found' });
    }

    res.status(200).json({ success: true, products: result.products });
  } catch (error) {
    return res.status(500).json({ message: 'Internal server error', error: error.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/products/:id  — single product by ID
// ─────────────────────────────────────────────────────────────────────────────
const getProductById = expressAsyncHandler(async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate({ path: 'mainCategory', select: 'name' })
      .populate({ path: 'reviews.user', select: 'name username avatar' });

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    // Increment view count (fire-and-forget; don't await to avoid latency)
    Product.findByIdAndUpdate(
      req.params.id,
      { $inc: { viewCount: 1 } },
      { new: false }
    ).exec();

    res.status(200).json({ success: true, product });
  } catch (error) {
    return res.status(500).json({ message: 'Internal server error', error: error.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/products  (with ?subSubCategory=)
// ─────────────────────────────────────────────────────────────────────────────
const getProductsBySubSubCategory = expressAsyncHandler(async (req, res) => {
  const { subSubCategory } = req.query;

  const result = await rankingEngine.getHomepageProducts({ 
    category: subSubCategory,
    page: 1,
    limit: 100 
  });

  return res.status(200).json({ success: true, products: result.products || [] });
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/products/vendor-dashboard/:id  — single product for vendor dashboard
// ─────────────────────────────────────────────────────────────────────────────
const getVendorSingleProduct = expressAsyncHandler(async (req, res) => {
  try {
    const product = await Product.findById(req.params.id).populate({
      path: 'reviews.user',
      select: 'name username avatar',
    });

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    if (product.vendorId.toString() !== req.vendor.id.toString()) {
      return res.status(403).json({ message: 'Not authorized to access this product' });
    }

    res.status(200).json({ success: true, product });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/products/review  — create product review
// ─────────────────────────────────────────────────────────────────────────────
const createProductReview = expressAsyncHandler(async (req, res) => {
  try {
    const { rating, comment, title, productId, userId: bodyUserId, name, username } = req.body;

    const userId = req.user?._id || bodyUserId || req.body?.user?._id || null;
    const userName =
      req.user?.name || req.user?.username || name || username || 'Anonymous Buyer';

    if (!userId) {
      return res.status(401).json({ message: 'Please log in to submit a review.' });
    }

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ message: 'Invalid user ID.' });
    }

    if (!productId || !mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ message: 'Valid product ID is required.' });
    }

    const reviewRating = Number(rating);
    if (!Number.isInteger(reviewRating) || reviewRating < 1 || reviewRating > 5) {
      return res.status(400).json({ message: 'Please provide a valid rating between 1 and 5.' });
    }

    const product = await Product.findById(productId).select(
      'reviews numReviews rating ratingDistribution'
    );
    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    product.reviews = Array.isArray(product.reviews) ? product.reviews : [];

    const alreadyReviewed = product.reviews.some((review) => {
      const existingUserId = review?.user?._id || review?.user || review?.userId;
      return existingUserId && String(existingUserId) === String(userId);
    });

    if (alreadyReviewed) {
      return res.status(400).json({ message: 'You have already reviewed this product.' });
    }

    let reviewImages = [];
    if (req.files && req.files.length > 0) {
      const uploadedAssets = await uploadImages(req.files);
      reviewImages = uploadedAssets.map((img) => ({ public_id: img.public_id, url: img.url }));
    }

    const newReview = {
      user: new mongoose.Types.ObjectId(userId),
      name: userName,
      rating: reviewRating,
      title: title?.trim() || '',
      comment: comment?.trim() || '',
      images: reviewImages,
      status: 'approved',
      isVerifiedPurchase: true,
      createdAt: new Date(),
    };

    const nextReviews = [
      ...(product.reviews.toObject?.() || product.reviews),
      newReview,
    ];

    const validRatings = nextReviews
      .map((r) => Number(r?.rating))
      .filter((n) => Number.isFinite(n) && n >= 1 && n <= 5);

    const newRating =
      validRatings.length > 0
        ? validRatings.reduce((sum, n) => sum + n, 0) / validRatings.length
        : 0;

    const nextDistribution = {
      1: Number(product.ratingDistribution?.[1] || 0),
      2: Number(product.ratingDistribution?.[2] || 0),
      3: Number(product.ratingDistribution?.[3] || 0),
      4: Number(product.ratingDistribution?.[4] || 0),
      5: Number(product.ratingDistribution?.[5] || 0),
    };
    nextDistribution[reviewRating] = (nextDistribution[reviewRating] || 0) + 1;

    const updatedDoc = await Product.findOneAndUpdate(
      { _id: productId },
      {
        $push: { reviews: newReview },
        $set: {
          numReviews: nextReviews.length,
          rating: newRating,
          ratingDistribution: nextDistribution,
        },
      },
      { new: true }
    );

    // Phase 4.2 - Automatic Badge Trigger
    if (updatedDoc) {
      await badgeService.refreshProductBadges(updatedDoc);
    }

    return res.status(201).json({
      success: true,
      message: 'Review posted successfully!',
      rating: newRating,
      numReviews: nextReviews.length,
      review: newReview,
    });
  } catch (error) {
    console.error('Create product review error:', error);
    return res.status(500).json({
      message: error.message || 'Server error while posting review.',
    });
  }
});

// ─── Phase 2: Get Official Store Products (public endpoint) ─────────────────
// GET /api/products/official?storeType=abuad_supply&category=electronics&page=1&limit=20
// Uses RankingEngine for all sorting — no custom priority logic here.
// Supports filtering by specific official store (storeType) and category.
const getOfficialProducts = expressAsyncHandler(async (req, res) => {
  const {
    storeType,      // e.g. 'abuad_supply', 'bookshop' — optional
    category,       // mainCategory slug — optional
    subCategory,    // subCategory slug — optional
    page = 1,
    limit = 20,
  } = req.query;

  const baseQuery = {
    isOfficialProduct: true,
    isActive: true,
    isApproved: true,
  };

  if (category) baseQuery.mainCategory = category;
  if (subCategory) baseQuery.subCategory = subCategory;

  if (storeType) {
    const systemVendor = await Vendor.findOne({ storeType, isSystemVendor: true }).select("_id").lean();
    if (!systemVendor) return res.status(404).json({ message: `No official store found for: ${storeType}` });
    baseQuery.officialStoreId = systemVendor._id;
  }

  const result = await rankingEngine.getRankedProducts({
    query: baseQuery,
    page: parseInt(page),
    limit: parseInt(limit),
  });

  res.status(200).json({ success: true, ...result });
});

// ─────────────────────────────────────────────────────────────────────────────
// PHASE 4: Ranking Engine Endpoints
// ─────────────────────────────────────────────────────────────────────────────
const getTrending = expressAsyncHandler(async (req, res) => {
  const { limit = 20, category } = req.query;
  const products = await rankingEngine.getTrending(Number(limit), { category });
  res.json({ products });
});

const getBestSellers = expressAsyncHandler(async (req, res) => {
  const { limit = 20, category } = req.query;
  const products = await rankingEngine.getBestSellers(Number(limit), { category });
  res.json({ products });
});

const getTopRated = expressAsyncHandler(async (req, res) => {
  const { limit = 20, category } = req.query;
  const products = await rankingEngine.getTopRated(Number(limit), { category });
  res.json({ products });
});

const getNewArrivals = expressAsyncHandler(async (req, res) => {
  const { limit = 20, category } = req.query;
  const products = await rankingEngine.getNewArrivals(Number(limit), { category });
  res.json({ products });
});

const getRecommendations = expressAsyncHandler(async (req, res) => {
  const { limit = 20 } = req.query;
  const userId = req.user ? req.user._id : null; 
  if (userId) {
    const products = await rankingEngine.getPersonalizedRecommendations(userId, Number(limit));
    res.json({ products });
  } else {
    const products = await rankingEngine.getTrending(Number(limit));
    res.json({ products });
  }
});

const getSimilarProducts = expressAsyncHandler(async (req, res) => {
  const { limit = 8 } = req.query;
  const { id } = req.params;
  const products = await rankingEngine.getSimilarProducts(id, Number(limit));
  res.json({ products });
});

const searchProducts = expressAsyncHandler(async (req, res) => {
  const { q, page = 1, limit = 20, category, minPrice, maxPrice, rating, brand } = req.query;
  
  if (!q || q.trim() === '') {
    return res.json({ products: [] });
  }

  const result = await rankingEngine.searchProducts({
    searchQuery: q,
    page: Number(page),
    limit: Number(limit),
    category,
    minPrice: minPrice ? Number(minPrice) : undefined,
    maxPrice: maxPrice ? Number(maxPrice) : undefined,
    minRating: rating ? Number(rating) : undefined,
    brand
  });

  res.json(result);
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/products/frequently-bought/:id — co-purchased products (spec §10.3)
// ─────────────────────────────────────────────────────────────────────────────
const getFrequentlyBoughtTogether = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;
  const limit = Math.min(parseInt(req.query.limit) || 8, 20);

  try {
    const Order = require('../models/orderModel');

    // Find all orders that contain this product
    const ordersWithProduct = await Order.find({
      'items.productId': new mongoose.Types.ObjectId(id),
      status: { $in: ['delivered', 'completed'] },
    }).select('items').lean();

    // Count how often each OTHER product appears alongside this one
    const coCount = {};
    for (const order of ordersWithProduct) {
      for (const item of (order.items || [])) {
        const pid = item.productId?.toString();
        if (pid && pid !== id) {
          coCount[pid] = (coCount[pid] || 0) + 1;
        }
      }
    }

    // Sort by frequency and take top N
    const topIds = Object.entries(coCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([pid]) => pid);

    if (topIds.length === 0) {
      return res.json({ products: [] });
    }

    const products = await Product.find({
      _id: { $in: topIds },
      isActive: true,
      stock: { $gt: 0 },
    }).select('name images price discountPrice originalPrice rating numReviews vendorId stock').lean();

    // Restore frequency order
    const ordered = topIds
      .map((pid) => products.find((p) => p._id.toString() === pid))
      .filter(Boolean);

    res.json({ products: ordered });
  } catch (err) {
    console.error('FrequentlyBoughtTogether error:', err);
    res.json({ products: [] }); // graceful degradation
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// Admin: GET /api/admin/reviews — list all product reviews for moderation
// ─────────────────────────────────────────────────────────────────────────────
const adminGetAllReviews = expressAsyncHandler(async (req, res) => {
  const { status = 'all', page = 1, limit = 20, productId } = req.query;
  const pageNum = Math.max(1, parseInt(page));
  const limitNum = Math.min(100, parseInt(limit));

  try {
    // Build a query for products that have reviews matching the filter
    const productQuery = {};
    if (productId && mongoose.Types.ObjectId.isValid(productId)) {
      productQuery._id = new mongoose.Types.ObjectId(productId);
    }

    const products = await Product.find(productQuery)
      .select('name images reviews vendorId')
      .populate('vendorId', 'name')
      .populate('reviews.user', 'name email')
      .lean();

    // Flatten all reviews
    let allReviews = [];
    for (const product of products) {
      for (const review of (product.reviews || [])) {
        allReviews.push({
          ...review,
          productId: product._id,
          productName: product.name,
          productImage: product.images?.[0]?.url,
          vendorName: product.vendorId?.name,
        });
      }
    }

    // Filter by status
    if (status !== 'all') {
      allReviews = allReviews.filter((r) => r.status === status);
    }

    // Sort newest first
    allReviews.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const total = allReviews.length;
    const paginated = allReviews.slice((pageNum - 1) * limitNum, pageNum * limitNum);

    res.json({
      reviews: paginated,
      pagination: {
        total,
        page: pageNum,
        pages: Math.ceil(total / limitNum),
        hasNextPage: pageNum * limitNum < total,
      },
    });
  } catch (err) {
    console.error('adminGetAllReviews error:', err);
    res.status(500).json({ message: 'Failed to retrieve reviews', error: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// Admin: PUT /api/admin/reviews/:productId/:reviewId — moderate a review
// ─────────────────────────────────────────────────────────────────────────────
const adminModerateReview = expressAsyncHandler(async (req, res) => {
  const { productId, reviewId } = req.params;
  const { action, moderationNote } = req.body;

  const allowedActions = ['approve', 'reject', 'feature', 'unflag', 'delete'];
  if (!allowedActions.includes(action)) {
    return res.status(400).json({ message: `action must be one of: ${allowedActions.join(', ')}` });
  }

  const product = await Product.findById(productId);
  if (!product) return res.status(404).json({ message: 'Product not found' });

  const review = product.reviews.id(reviewId);
  if (!review) return res.status(404).json({ message: 'Review not found' });

  if (action === 'delete') {
    product.reviews.pull(reviewId);
    await product.save();
    return res.json({ message: 'Review deleted successfully' });
  }

  // Map action to status
  const statusMap = {
    approve: 'approved',
    reject: 'rejected',
    feature: 'featured',
    unflag: 'approved',
  };

  review.status = statusMap[action] || 'approved';
  review.moderationNote = moderationNote || '';
  review.moderatedAt = new Date();
  review.moderatedBy = req.admin._id;

  await product.save();

  res.json({ message: `Review ${action}d successfully`, review });
});



module.exports = {
  getRankedProducts,
  getDiscoverProducts: getRankedProducts,
  createProduct,
  getVendorAllProducts,
  deleteProduct,
  updateProduct,
  getAllProducts,
  getProductById,
  createProductReview,
  getProductsBySubSubCategory,
  getVendorSingleProduct,
  getOfficialProducts, // Phase 2
  getTrending,
  getBestSellers,
  getTopRated,
  getNewArrivals,
  getRecommendations,
  getSimilarProducts,
  searchProducts,
  getFrequentlyBoughtTogether,
  adminGetAllReviews,
  adminModerateReview,
};




`


# FILE: controllers\publicServiceController.js

`javascript
const asyncHandler = require('express-async-handler');
const Service = require('../models/serviceModel');

// ─────────────────────────────────────────────────────────────────────────────
// PUBLIC: Get active services (with pagination & category filter)
// GET /api/services
// ─────────────────────────────────────────────────────────────────────────────
const getActiveServices = asyncHandler(async (req, res) => {
  const pageSize = Number(req.query.limit) || 12;
  const page = Number(req.query.page) || 1;
  const category = req.query.category; // Optional category filter

  // Base query: only active services
  const query = { isActive: true };

  // If a category is provided, filter by it (case-insensitive)
  if (category) {
    query.category = { $regex: new RegExp(`^${category}$`, 'i') };
  }

  const count = await Service.countDocuments(query);
  const services = await Service.find(query)
    .sort('-createdAt')
    .limit(pageSize)
    .skip(pageSize * (page - 1));

  res.status(200).json({
    success: true,
    services,
    page,
    pages: Math.ceil(count / pageSize),
    total: count,
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// PUBLIC: Get a single service by ID
// GET /api/services/:id
// ─────────────────────────────────────────────────────────────────────────────
const getServiceById = asyncHandler(async (req, res) => {
  const service = await Service.findOne({ _id: req.params.id, isActive: true });

  if (!service) {
    res.status(404);
    throw new Error('Service not found or inactive');
  }

  res.status(200).json({ success: true, service });
});

module.exports = {
  getActiveServices,
  getServiceById,
};

`


# FILE: controllers\referralController.js

`javascript
const expressAsyncHandler = require('express-async-handler');
const crypto = require('crypto');
const Referral = require('../models/referralModel');
const User = require('../models/userModel');
const Loyalty = require('../models/loyaltyModel');
const SiteSetting = require('../models/siteSettingModel');
const { earnPoints } = require('./loyaltyController');

// ── Helper: generate a unique 8-char referral code attached to the USER record ──
const generateUniqueUserCode = async () => {
  let code, exists;
  do {
    code = crypto.randomBytes(4).toString('hex').toUpperCase();
    exists = await User.findOne({ referralCode: code });
  } while (exists);
  return code;
};

// Ensure a user has a referral code (idempotent — safe to call on every login)
const ensureUserHasReferralCode = async (userId) => {
  const user = await User.findById(userId);
  if (!user || user.referralCode) return user;
  const code = await generateUniqueUserCode();
  user.referralCode = code;
  await User.findByIdAndUpdate(userId, { referralCode: code });
  return user;
};

// ── GET /api/referrals/my ─────────────────────────────────────────────────────
const getReferralStats = expressAsyncHandler(async (req, res) => {
  // Ensure the caller always has a code
  const user = await ensureUserHasReferralCode(req.user._id);

  // Find all users who were referred by this user
  const referredUsers = await User.find({ referredBy: req.user._id }).select('name email createdAt role');

  // Fetch loyalty transactions for this user that are referral-related
  const loyalty = await Loyalty.findOne({ userId: req.user._id });
  const allTransactions = loyalty ? loyalty.transactions : [];
  
  // Filter for referral ledger entries to preserve UI backward compatibility
  const ledger = allTransactions
    .filter(t => t.source === 'vendor_referral')
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const stats = {
    total: referredUsers.length,
    vendorConversions: referredUsers.filter((u) => u.role === 'vendor').length,
    pointsBalance: loyalty ? loyalty.availablePoints : 0, // Master balance
    totalPointsEarned: ledger.reduce((sum, e) => sum + (e.points || 0), 0),
  };

  // Build referral list that the existing UI can consume
  const referrals = referredUsers.map((ru) => {
    const ledgerEntry = ledger.find(
      (l) => l.referredUserId?.toString() === ru._id.toString()
    );
    return {
      refereeId: ru,
      registeredAt: ru.createdAt,
      status: ru.role === 'vendor' ? 'rewarded' : 'registered',
      referrerReward: ledgerEntry
        ? { type: 'points', amount: ledgerEntry.points, issued: true, issuedAt: ledgerEntry.createdAt }
        : { type: 'points', amount: 0, issued: false },
    };
  });

  res.status(200).json({
    success: true,
    referralCode: user.referralCode,
    stats,
    referrals,
    ledger, // Sending back filtered referral ledger for UI
  });
});

// ── POST /api/referrals/generate ──────────────────────────────────────────────
// Kept for backwards-compat; getReferralStats now does this automatically
const generateReferralCode = expressAsyncHandler(async (req, res) => {
  const user = await ensureUserHasReferralCode(req.user._id);
  res.status(200).json({ success: true, referralCode: user.referralCode });
});

// ── GET /api/referrals/validate/:code ─────────────────────────────────────────
const validateReferralCode = expressAsyncHandler(async (req, res) => {
  const owner = await User.findOne({ referralCode: req.params.code });
  if (!owner) return res.status(404).json({ valid: false, message: 'Invalid referral code.' });
  res.status(200).json({ valid: true, ownerName: owner.name });
});

// ── POST /api/referrals/apply ─────────────────────────────────────────────────
// Called after a new user registers to link them to a referrer
const applyReferral = expressAsyncHandler(async (req, res) => {
  const { referralCode } = req.body;
  const newUserId = req.user._id;

  if (!referralCode) return res.status(400).json({ message: 'referralCode is required.' });

  const referrer = await User.findOne({ referralCode });
  if (!referrer) return res.status(404).json({ message: 'Invalid referral code.' });
  if (referrer._id.toString() === newUserId.toString()) {
    return res.status(400).json({ message: 'You cannot use your own referral code.' });
  }

  const newUser = await User.findById(newUserId);
  if (newUser.referredBy) {
    return res.status(400).json({ message: 'A referral has already been applied to your account.' });
  }

  newUser.referredBy = referrer._id;
  await newUser.save();

  // Give referee a signup bonus for using the code! (50 points)
  await earnPoints(newUserId, 50, 'Referral Signup Bonus', null, 'signup_bonus', referrer._id);

  res.status(200).json({ success: true, message: 'Referral applied successfully!' });
});

// ── Internal: called by vendor approval flow ──────────────────────────────────
// Awards points to the referrer when the referred user becomes a vendor
const rewardVendorConversion = async (newVendorUserId) => {
  try {
    const newVendor = await User.findById(newVendorUserId);
    if (!newVendor || !newVendor.referredBy) return; // Not a referred user

    const referrer = await User.findById(newVendor.referredBy);
    if (!referrer) return;

    // Check we haven't already rewarded this conversion via the unified loyalty ledger
    const referrerLoyalty = await Loyalty.findOne({ userId: referrer._id });
    if (referrerLoyalty) {
      const alreadyRewarded = referrerLoyalty.transactions.some(
        (t) => t.source === 'vendor_referral' && t.referredUserId?.toString() === newVendorUserId.toString()
      );
      if (alreadyRewarded) return;
    }

    // Pull reward amount from site settings (default 100)
    const settings = await SiteSetting.findOne().lean();
    const points = settings?.featureFlags?.vendorConversionPoints ?? 100;

    // Credit points via unified loyalty ledger
    await earnPoints(
      referrer._id, 
      points, 
      `Vendor Onboarding Reward — ${newVendor.name || newVendorUserId} became a vendor`, 
      null, 
      'vendor_referral', 
      newVendorUserId
    );

    console.log(`[Referral] Awarded ${points} points to user ${referrer._id} for vendor conversion of ${newVendorUserId}`);
  } catch (err) {
    // Non-fatal — log and continue
    console.error('[Referral] rewardVendorConversion error:', err.message);
  }
};

// ── GET /api/admin/referrals ──────────────────────────────────────────────────
const adminGetReferrals = expressAsyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const skip = (Number(page) - 1) * Number(limit);

  // We need to aggregate loyalty transactions that are vendor_referrals
  const matchStage = { $match: { "transactions.source": "vendor_referral" } };
  const unwindStage = { $unwind: "$transactions" };
  const matchAgainStage = { $match: { "transactions.source": "vendor_referral" } };
  
  const pipeline = [
    unwindStage,
    matchAgainStage,
    { $sort: { "transactions.createdAt": -1 } },
    { $skip: skip },
    { $limit: Number(limit) },
    {
      $lookup: {
        from: "users",
        localField: "userId",
        foreignField: "_id",
        as: "referrerUser"
      }
    },
    {
      $lookup: {
        from: "users",
        localField: "transactions.referredUserId",
        foreignField: "_id",
        as: "referredUser"
      }
    },
    { $unwind: { path: "$referrerUser", preserveNullAndEmptyArrays: true } },
    { $unwind: { path: "$referredUser", preserveNullAndEmptyArrays: true } },
    {
      $project: {
        _id: "$transactions._id",
        userId: { _id: "$referrerUser._id", name: "$referrerUser.name", email: "$referrerUser.email", referralCode: "$referrerUser.referralCode" },
        referredUserId: { _id: "$referredUser._id", name: "$referredUser.name", email: "$referredUser.email" },
        pointsEarned: "$transactions.points",
        reason: "$transactions.reason",
        source: "$transactions.source",
        createdAt: "$transactions.createdAt"
      }
    }
  ];

  const ledger = await Loyalty.aggregate(pipeline);

  // Count total using a simpler pipeline
  const countPipeline = [
    unwindStage,
    matchAgainStage,
    { $count: "total" }
  ];
  const countResult = await Loyalty.aggregate(countPipeline);
  const total = countResult.length > 0 ? countResult[0].total : 0;

  res.status(200).json({ success: true, ledger, total });
});

module.exports = {
  generateReferralCode,
  getReferralStats,
  validateReferralCode,
  applyReferral,
  rewardVendorConversion,
  adminGetReferrals,
  ensureUserHasReferralCode,
};

`


# FILE: controllers\reportController.js

`javascript
const expressAsyncHandler = require('express-async-handler');
const Report = require('../models/reportModel');

// ── POST /api/reports ─────────────────────────────────────────────────────────
const submitReport = expressAsyncHandler(async (req, res) => {
  const { targetType, targetId, reason, description } = req.body;

  if (!targetType || !targetId || !reason) {
    return res.status(400).json({ message: 'targetType, targetId, and reason are required.' });
  }

  // Prevent duplicate pending reports from the same user
  const existing = await Report.findOne({
    reporterId: req.user._id,
    targetId,
    status: 'pending',
  });
  if (existing) {
    return res.status(409).json({ message: 'You already have a pending report for this item.' });
  }

  const report = await Report.create({
    reporterId: req.user._id,
    targetType,
    targetId,
    reason,
    description,
  });

  res.status(201).json({ success: true, report });
});

// ── GET /api/reports/my ───────────────────────────────────────────────────────
const getUserReports = expressAsyncHandler(async (req, res) => {
  const reports = await Report.find({ reporterId: req.user._id }).sort({ createdAt: -1 });
  res.status(200).json({ success: true, reports });
});

// ── GET /api/admin/reports ────────────────────────────────────────────────────
const adminGetAllReports = expressAsyncHandler(async (req, res) => {
  const { status, targetType, page = 1, limit = 20 } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (targetType) filter.targetType = targetType;

  const skip = (Number(page) - 1) * Number(limit);
  const [reports, total] = await Promise.all([
    Report.find(filter)
      .populate('reporterId', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit)),
    Report.countDocuments(filter),
  ]);

  res.status(200).json({ success: true, reports, total, page: Number(page), limit: Number(limit) });
});

// ── GET /api/admin/reports/:id ────────────────────────────────────────────────
const adminGetReportById = expressAsyncHandler(async (req, res) => {
  const report = await Report.findById(req.params.id).populate('reporterId', 'name email');
  if (!report) return res.status(404).json({ message: 'Report not found' });
  res.status(200).json({ success: true, report });
});

// ── PUT /api/admin/reports/:id ────────────────────────────────────────────────
const adminReviewReport = expressAsyncHandler(async (req, res) => {
  const { status, adminNote, actionTaken } = req.body;
  const allowedStatuses = ['reviewed', 'actioned', 'dismissed'];

  if (!status || !allowedStatuses.includes(status)) {
    return res.status(400).json({ message: `status must be one of: ${allowedStatuses.join(', ')}` });
  }

  const report = await Report.findByIdAndUpdate(
    req.params.id,
    {
      status,
      adminNote,
      actionTaken,
      reviewedBy: req.admin._id,
      reviewedAt: new Date(),
    },
    { new: true }
  );

  if (!report) return res.status(404).json({ message: 'Report not found' });
  res.status(200).json({ success: true, report });
});

module.exports = {
  submitReport,
  getUserReports,
  adminGetAllReports,
  adminGetReportById,
  adminReviewReport,
};

`


# FILE: controllers\saleController.js

`javascript
// SaleController.js
const mongoose = require("mongoose");
const Vendor = require("../models/vendorModel");
const Sale = require("../models/saleModel");
const expressAsyncHandler = require("express-async-handler");
const cloudinary = require("../utils/cloudinary");
const SubCategory = require("../models/subCategory");
const SubSubCategory = require("../models/subSubCategory");
const MainCategory = require("../models/mainCategory");
const uploadImages = require("../utils/uploadImages");

// Create product
const createSale = expressAsyncHandler(async (req, res) => {
console.log("BODY ", req.body)
  const { mainCategory, subCategory, subSubCategory, vendorId } = req.body;

  try {
    const vendor = await Vendor.findById(vendorId);

    // Check if vendor exists
    if (!vendor) {
      return res.status(400).json({ message: "Vendor Id is invalid!" });
    }

    // Function to find category by ID or name (case insensitive)
    const findCategory = async (model, value) => {
      if (!value || value.trim() === '') return null;
      if (mongoose.Types.ObjectId.isValid(value)) {
        return model.findById(value);
      } else {
        return model.findOne({ slug: new RegExp(`^${value}$`, "i") });
      }
    };

    // Find categories by ID or name
    const existingMainCategory = await findCategory(MainCategory, mainCategory);
    const existingSubCategory = await findCategory(SubCategory, subCategory);
    const existingSubSubCategory = subSubCategory
      ? await findCategory(SubSubCategory, subSubCategory)
      : null;

    if (
      !existingMainCategory ||
      !existingSubCategory ||
      (subSubCategory && !existingSubSubCategory)
    ) {
      return res
        .status(400)
        .json({
          message:
            "Invalid category, subcategory, or sub-subcategory ID or name",
        });
    }

    // Upload images to cloudinary
    let images = [];
    if (req.files && req.files.length > 0) {
      images = await uploadImages(req.files);
    }
    // Parse attributes from JSON string
    let parsedAttributes = {};
    if (req.body.attributes) {
      try {
        parsedAttributes = typeof req.body.attributes === 'string'
          ? JSON.parse(req.body.attributes)
          : req.body.attributes;
      } catch {
        parsedAttributes = {};
      }
    }

    // Create product data
    const saleData = {
      name: req.body.name,
      description: req.body.description,
      mainCategory: existingMainCategory.slug,
      subCategory: existingSubCategory.slug,
      subSubCategory: existingSubSubCategory?.slug,
      brand: req.body.brand || undefined,
      originalPrice: req.body.originalPrice ? Number(req.body.originalPrice) : undefined,
      discountPrice: req.body.discountPrice ? Number(req.body.discountPrice) : Number(req.body.originalPrice),
      stock: Number(req.body.stock),
      vendorId: vendorId,
      vendor: vendor,
      saleStart: req.body.startDate || null,
      saleEnd: req.body.endDate || null,
      isFeatured: req.body.isFeatured === 'true' || req.body.isFeatured === true,
      attributes: new Map(Object.entries(parsedAttributes)),
      images: images,
    };

    const sale = await Sale.create(saleData);

    res.status(201).json({
      success: true,
      message: "Sale created successfully",
      sale,
    });
  } catch (error) {
    console.error("ERROR_CREATING_Sale", error);
    return res
      .status(500)
      .json({ message: "Server error", error: error.message });
  }
});



// Get all Sales
const getAllSales = expressAsyncHandler(async (req, res) => {
  try {
    const sales = await Sale.find().sort({ createdAt: -1 });

    res.status(201).json({
      success: true,
      sales,
    });
  } catch (error) {
    return res.status(400).json(error);
  }
});

// Get all Sales of a store
const getAllVendorSales = expressAsyncHandler(async (req, res) => {
  try {
    const sales = await Sale.find({ vendorId: req.params.id });

    // Self-healing: if a Sale was boosted but lacks the activeBoost object due to earlier bug, fix it now
    const ProductBoost = require("../models/productBoostModel");
    let needsSave = false;
    for (let sale of sales) {
      if (!sale.activeBoost || sale.activeBoost.status !== 'active') {
        const boost = await ProductBoost.findOne({ productId: sale._id, status: 'active' }).sort({ createdAt: -1 });
        if (boost && new Date(boost.expiresAt) > new Date()) {
          sale.activeBoost = {
            tier: boost.tier,
            label: boost.label || 'Featured',
            rankingBonus: boost.rankingBonus,
            expiresAt: boost.expiresAt,
            status: 'active'
          };
          await sale.save();
          needsSave = true;
        }
      }
    }

    res.status(201).json({
      success: true,
      sales,
    });
  } catch (error) {
    return res.status(400).json(error);
  }
});

// Get a single Sale by ID
const getSingleSale = expressAsyncHandler(async (req, res) => {
  try {
    const sale = await Sale.findById(req.params.id);
    if (!sale) {
      return res.status(404).json({ message: "Sale not found" });
    }
    res.status(200).json({
      success: true,
      sale,
    });
  } catch (error) {
    return res.status(400).json(error);
  }
});

// Delete Sale of a store
const deleteSale = expressAsyncHandler(async (req, res) => {
  try {
    const sale = await Sale.findByIdAndDelete(req.params.id);

    if (!sale) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Product deleted successfully",
    });
  } catch (error) {
    throw new Error("Product not found");
  }
});

  // Update Sale
  const updateSale = expressAsyncHandler(async (req, res) => {
    const sale = await Sale.findById(req.params.id);
    if (!sale) return res.status(404).json({ message: "Sale not found" });
  
    Object.assign(sale, req.body);
    await sale.save();
  
    res.status(200).json({ message: "Sale updated successfully", sale });
  });

  // Get a single Sale for a Vendor
const getSingleSaleByVendor = expressAsyncHandler(async (req, res) => {
  try {
    const sale = await Sale.findById(req.params.id);
    if (!sale) {
      return res.status(404).json({ message: "Sale not found" });
    }

    // Optional: Only allow vendor to view their own sale
    if (sale.vendorId.toString() !== req.vendor._id.toString()) {
      return res.status(403).json({ message: "Not authorized to view this sale" });
    }

    res.status(200).json({
      success: true,
      sale,
    });
  } catch (error) {
    return res.status(400).json({ message: "Error fetching sale", error: error.message });
  }
});

module.exports = {
  createSale,
  getAllVendorSales,
  getAllSales,
  getSingleSale,
  deleteSale,
  updateSale,
  getSingleSaleByVendor
};

`


# FILE: controllers\siteSettingController.js

`javascript
const expressAsyncHandler = require("express-async-handler");
const SiteSettings = require("../models/siteSettingModel");
const cloudinary = require("../utils/cloudinary");

// Public, read-only settings (no auth)
const getPublicSiteSettings = expressAsyncHandler(async (req, res) => {
  let settings = await SiteSettings.findOne().lean();
  if (!settings) {
    settings = await SiteSettings.create({});
  }
console.log("settings", settings)
  // Only expose what the storefront needs
  const payload = {
    siteName: settings.siteName || "ShopO",
    logo: settings.logo || null,
    notifications: settings.notifications || {},
    advanced: {
      maintenanceMode: !!settings.advanced?.maintenanceMode,
      maintenanceEndTime: settings.advanced?.maintenanceEndTime || null,
      adminOnlyMode: !!settings.advanced?.adminOnlyMode,
      enableErrorLogging: !!settings.advanced?.enableErrorLogging,
      defaultMetaTitle: settings.advanced?.defaultMetaTitle || "",
      defaultMetaDescription: settings.advanced?.defaultMetaDescription || "",
    },
    boostTiers: settings.boostTiers || {},
  };

  res.status(200).json(payload);
});

// Get Site Settings
const getSiteSettings = expressAsyncHandler(async (req, res) => {
  let settings = await SiteSettings.findOne();
  console.log('settings', settings)
  if (!settings) {
    settings = await SiteSettings.create({});
  }
  res.status(200).json(settings);
});

// Update Site Settings
const updateSiteSettings = expressAsyncHandler(async (req, res) => {
  let settings = await SiteSettings.findOne();
  if (!settings) {
    settings = await SiteSettings.create({});
  }

  const { siteName, siteDescription, contactEmail, supportPhone } = req.body;
  if (siteName !== undefined) settings.siteName = siteName;
  if (siteDescription !== undefined) settings.siteDescription = siteDescription;
  if (contactEmail !== undefined) settings.contactEmail = contactEmail;
  if (supportPhone !== undefined) settings.supportPhone = supportPhone;


  
  // Handle notifications (JSON string from frontend)
  if (req.body.notifications) {
    try {
      const incoming =
        typeof req.body.notifications === "string"
          ? JSON.parse(req.body.notifications)
          : req.body.notifications;

      settings.notifications = {
        ...settings.notifications,
        ...incoming,
      };
    } catch (error) {
      console.error("Failed to parse notifications:", error);
    }
  }

  //For advance site setting 
  if (req.body.advanced) {
    try {
      const parsed =
        typeof req.body.advanced === "string"
          ? JSON.parse(req.body.advanced)
          : req.body.advanced;

      // Parse maintenanceEndTime safely
      if (parsed.maintenanceEndTime) {
        parsed.maintenanceEndTime = new Date(parsed.maintenanceEndTime);
      }
      
      settings.advanced = {
        ...settings.advanced,
        ...parsed,
      };
    } catch (error) {
      console.error("Failed to parse advanced settings:", error);
    }
  }
  // If a new logo file is uploaded via multer, req.file will exist.
  if (req.file) {
    try {
      // If there's an existing logo, delete it from Cloudinary.
      if (settings.logo && settings.logo.public_id) {
        await cloudinary.uploader.destroy(settings.logo.public_id);
      }
      // Use Cloudinary's upload_stream to upload the new logo.
      const streamUpload = (buffer) => {
        return new Promise((resolve, reject) => {
          const stream = cloudinary.uploader.upload_stream(
            { folder: "site_logos", format: "png" },
            (error, result) => {
              if (result) {
                resolve(result);
              } else {
                reject(error);
              }
            }
          );
          stream.end(buffer);
        });
      };

      const result = await streamUpload(req.file.buffer);
      settings.logo = {
        public_id: result.public_id,
        url: result.secure_url,
      };

      const updatedSettings = await settings.save();
      return res.status(200).json({
        success: true,
        message: "Site settings updated successfully",
        settings: updatedSettings,
      });
    } catch (error) {
      console.error("Logo upload error:", error);
      return res.status(500).json({ message: "Logo upload failed", error: error.message });
    }
  }
  // If no file is uploaded but a logo object is sent in the JSON body.
  else if (req.body.logo && typeof req.body.logo === "object") {
    settings.logo = req.body.logo;
  }

  const updatedSettings = await settings.save();
  return res.status(200).json({
    success: true,
    message: "Site settings updated successfully",
    settings: updatedSettings,
  });
});

module.exports = {
  getPublicSiteSettings,
  getSiteSettings,
  updateSiteSettings,
};

`


# FILE: controllers\subCategoryController.js

`javascript
const mongoose = require('mongoose');
const MainCategory = require("../models/mainCategory");
const SubCategory = require('../models/subCategory');
const slugify = require('slugify');
const expressAsyncHandler = require("express-async-handler");

// Create SubCategory with Slug
const createSubCategory = expressAsyncHandler(async (req, res) => {
    try {
        const { name, imageUrl, mainCategory, subsubcategories } = req.body;

        if (!mongoose.Types.ObjectId.isValid(mainCategory)) {
            return res.status(400).json({ error: 'Invalid mainCategory' });
        }

        const existingMainCategory = await MainCategory.findById(mainCategory);
        if (!existingMainCategory) {
            return res.status(404).json({ error: 'Main category not found' });
        }

        const slug = slugify(name, { lower: true });

        const subcategory = new SubCategory({
            name,
            slug,
            imageUrl,
            mainCategory: new mongoose.Types.ObjectId(mainCategory),
            subsubcategories
        });

        const savedSubCategory = await subcategory.save();

        // Add the newly created subcategory to the main category's subcategories array
        existingMainCategory.subcategories.push(savedSubCategory._id);
        await existingMainCategory.save();

        res.status(200).json({
            message: 'Sub Category has been created successfully',
            subCategory: savedSubCategory
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

// Get SubCategories by Main Category Slug
const getSubCategories = expressAsyncHandler(async (req, res) => {
    try {
        const { categorySlug } = req.query;
        let subcategories = [];

        if (categorySlug) {
            const mainCategory = await MainCategory.findOne({ slug: categorySlug });

            if (!mainCategory) {
                return res.status(404).json({ error: 'Main category not found' });
            }

            // ✅ ADDED: .populate('mainCategory', 'name slug')
            subcategories = await SubCategory.find({ mainCategory: mainCategory._id })
                .populate('mainCategory', 'name slug')
                .populate('subsubcategories');
        } else {
            // ✅ ADDED: .populate('mainCategory', 'name slug')
            subcategories = await SubCategory.find()
                .populate('mainCategory', 'name slug')
                .populate('subsubcategories');
        }
        res.status(200).json({ subcategories, message: "Sub categories Fetched Successfully" });
    } catch (error) {
        console.error('Error fetching subcategories:', error);
        res.status(500).json({ msg: 'Internal Server Error' });
    }
});

// Get SubCategory by Slug
const getSubCategoryBySlug = expressAsyncHandler(async (req, res) => {
    try {
        const { slug } = req.params;
        // ✅ ADDED: .populate('mainCategory', 'name slug')
        const subcategory = await SubCategory.findOne({ slug })
            .populate('mainCategory', 'name slug')
            .populate('subsubcategories');

        if (!subcategory) {
            return res.status(404).json({ error: 'Subcategory not found' });
        }

        res.status(200).json(subcategory);
    } catch (error) {
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

// Update SubCategory with Slug
const updateSubCategory = expressAsyncHandler(async (req, res) => {
    try {
        const { slug } = req.params;
        const { name, imageUrl, mainCategory, subsubcategories } = req.body;

        const newSlug = slugify(name, { lower: true });

        // ✅ ADDED: .populate('mainCategory', 'name slug') so UI updates immediately after edit
        const updatedSubCategory = await SubCategory.findOneAndUpdate(
            { slug },
            { name, slug: newSlug, imageUrl, mainCategory, subsubcategories },
            { new: true }
        ).populate('mainCategory', 'name slug');

        if (!updatedSubCategory) {
            return res.status(404).json({ error: 'Subcategory not found' });
        }

        res.status(200).json({
            message: 'Sub Category has been updated successfully',
            subCategory: updatedSubCategory
        });
    } catch (error) {
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

// Delete SubCategory by Slug
const deleteSubCategory = expressAsyncHandler(async (req, res) => {
    try {
        const { slug } = req.params;
        const deletedSubCategory = await SubCategory.findOneAndDelete({ slug });

        if (!deletedSubCategory) {
            return res.status(404).json({ error: 'Subcategory not found' });
        }

        // Optionally, you can remove the deleted subcategory from the corresponding main category
        await MainCategory.updateOne(
            { _id: deletedSubCategory.mainCategory },
            { $pull: { subcategories: deletedSubCategory._id } }
        );

        res.status(200).json({ msg: 'Sub Category has been deleted' });
    } catch (error) {
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

module.exports = {
    createSubCategory,
    getSubCategories,
    getSubCategoryBySlug,
    updateSubCategory,
    deleteSubCategory
};
`


# FILE: controllers\subscriptionController.js

`javascript
const expressAsyncHandler = require("express-async-handler");
const Vendor = require("../models/vendorModel");
const Product = require("../models/productModel");
const SubscriptionPlan = require("../models/subscriptionPlanModel");
const VendorSubscription = require("../models/vendorSubscriptionModel");
const SubscriptionPayment = require("../models/subscriptionPaymentModel");
const SubscriptionHistory = require("../models/subscriptionHistoryModel");
const subscriptionService = require("../services/subscriptionService");
const VendorNotification = require("../models/vendorNotificationModel");

// ─── Initialize Subscription System (seed plans) ────────────
const initPlans = expressAsyncHandler(async (req, res) => {
  const existing = await SubscriptionPlan.countDocuments();
  if (existing > 0) {
    return res.status(400).json({ message: "Plans already exist. Use admin API to modify." });
  }
  const plans = SubscriptionPlan.getDefaultPlans();
  await SubscriptionPlan.insertMany(plans);
  res.status(201).json({ success: true, message: "Subscription plans seeded", count: plans.length });
});

// ─── Get All Plans ───────────────────────────────────────────
const getPlans = expressAsyncHandler(async (req, res) => {
  const plans = await subscriptionService.getAllPlans();
  res.status(200).json({ success: true, plans });
});

// ─── Get Single Plan ─────────────────────────────────────────
const getPlan = expressAsyncHandler(async (req, res) => {
  const plan = await subscriptionService.getPlan(req.params.slug);
  if (!plan) return res.status(404).json({ error: "Plan not found" });
  res.status(200).json({ success: true, plan });
});

// ─── Get Vendor's Current Subscription ───────────────────────
const getMySubscription = expressAsyncHandler(async (req, res) => {
  const vendorId = req.vendor._id;
  const sub = await subscriptionService.getVendorSubscription(vendorId);
  if (!sub) {
    return res.json({ success: true, subscription: null, plan: null });
  }
  const plan = await subscriptionService.getPlan(sub.planSlug);
  res.json({ success: true, subscription: sub, plan });
});

// ─── Initiate Subscription Payment (new / upgrade / renewal) ─
const initiatePayment = expressAsyncHandler(async (req, res) => {
  const vendor = req.vendor;
  const { planSlug, billingCycle } = req.body;

  if (!planSlug || !billingCycle) {
    return res.status(400).json({ error: "planSlug and billingCycle are required" });
  }
  if (!["monthly", "yearly"].includes(billingCycle)) {
    return res.status(400).json({ error: "billingCycle must be 'monthly' or 'yearly'" });
  }

  const plan = await subscriptionService.getPlan(planSlug);
  if (!plan || !plan.isActive) {
    return res.status(400).json({ error: "Invalid or inactive plan" });
  }

  // Determine cycle type
  const existingSub = await VendorSubscription.findOne({ vendor: vendor._id });
  let cycleType = "new";
  if (existingSub) {
    if (existingSub.status === "active" || existingSub.status === "grace_period") {
      const currentIdx = ["free", "starter", "growth", "business", "premium"].indexOf(existingSub.planSlug);
      const targetIdx = ["free", "starter", "growth", "business", "premium"].indexOf(planSlug);
      cycleType = targetIdx > currentIdx ? "upgrade" : "downgrade";
    } else {
      cycleType = "renewal";
    }
  }

  const result = await subscriptionService.initiatePayment(vendor, plan, billingCycle, cycleType);
  res.status(200).json({
    success: true,
    paymentUrl: result.paymentUrl,
    reference: result.reference,
    amount: result.amount,
    plan: plan.slug,
    billingCycle,
  });
});

// ─── Paystack Callback ───────────────────────────────────────
const paymentCallback = expressAsyncHandler(async (req, res) => {
  const { reference } = req.query;
  if (!reference) {
    return res.redirect(`${process.env.FRONTEND_URL || "http://localhost:3000"}/vendor/subscription?status=failed&message=Missing+reference`);
  }

  try {
    const result = await subscriptionService.verifyAndActivate(reference);
    
    // Create notification
    await VendorNotification.create({
      vendor: result.vendorSub.vendor,
      type: "subscription_activated",
      message: `✅ Subscription activated: ${result.vendorSub.planSlug.toUpperCase()} plan. Valid until ${new Date(result.vendorSub.expiresAt).toDateString()}.`,
    });

    return res.redirect(
      `${process.env.FRONTEND_URL || "http://localhost:3000"}/vendor/subscription?status=success&plan=${result.vendorSub.planSlug}&expires=${result.vendorSub.expiresAt}`
    );
  } catch (error) {
    console.error("Subscription callback error:", error);
    return res.redirect(
      `${process.env.FRONTEND_URL || "http://localhost:3000"}/vendor/subscription?status=failed&message=${encodeURIComponent(error.message)}`
    );
  }
});

// ─── Paystack Webhook ────────────────────────────────────────
const webhook = expressAsyncHandler(async (req, res) => {
  const crypto = require("crypto");
  const hash = crypto
    .createHmac("sha512", process.env.PAYSTACK_SECRET_KEY)
    .update(JSON.stringify(req.body))
    .digest("hex");

  if (hash !== req.headers["x-paystack-signature"]) {
    return res.status(400).send("Invalid signature");
  }

  const event = req.body;
  if (event.event === "charge.success") {
    const { reference, status } = event.data;
    if (status === "success") {
      try {
        await subscriptionService.verifyAndActivate(reference);
      } catch (err) {
        console.error("Webhook subscription activation error:", err.message);
        await subscriptionService.handlePaymentFailure(reference);
      }
    } else {
      await subscriptionService.handlePaymentFailure(reference);
    }
  }

  res.sendStatus(200);
});

// ─── Schedule Downgrade ──────────────────────────────────────
const scheduleDowngrade = expressAsyncHandler(async (req, res) => {
  const vendorId = req.vendor._id;
  const { targetPlanSlug } = req.body;
  if (!targetPlanSlug) return res.status(400).json({ error: "targetPlanSlug required" });

  const sub = await subscriptionService.scheduleDowngrade(vendorId, targetPlanSlug);
  res.json({ success: true, message: `Downgrade to ${targetPlanSlug} scheduled at period end`, subscription: sub });
});

// ─── Cancel Auto-Renewal ─────────────────────────────────────
const cancelSubscription = expressAsyncHandler(async (req, res) => {
  const vendorId = req.vendor._id;
  const sub = await subscriptionService.cancelSubscription(vendorId);
  res.json({ success: true, message: "Auto-renewal cancelled", subscription: sub });
});

// ─── Payment History ─────────────────────────────────────────
const getPaymentHistory = expressAsyncHandler(async (req, res) => {
  const vendorId = req.vendor._id;
  const payments = await SubscriptionPayment.find({ vendor: vendorId })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();
  res.json({ success: true, payments });
});

// ─── Subscription History ────────────────────────────────────
const getSubscriptionHistory = expressAsyncHandler(async (req, res) => {
  const vendorId = req.vendor._id;
  const history = await SubscriptionHistory.find({ vendor: vendorId })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();
  res.json({ success: true, history });
});

module.exports = {
  initPlans,
  getPlans,
  getPlan,
  getMySubscription,
  initiatePayment,
  paymentCallback,
  webhook,
  scheduleDowngrade,
  cancelSubscription,
  getPaymentHistory,
  getSubscriptionHistory,
};

`


# FILE: controllers\subSubCategoryCtrl.js

`javascript
// controllers/subSubCat.js
const mongoose = require('mongoose');
const SubCategory = require('../models/subCategory');
const SubSubCategory = require('../models/subSubCategory');
const expressAsyncHandler = require("express-async-handler");

// Get all sub-subcategories by SubCategory Slug
const getAllSubSubcategories = expressAsyncHandler( async (req, res) => {
    try {
        const { subCategorySlug } = req.query;
        let subSubcategories = [];

        if (subCategorySlug) {
            const subCategory = await SubCategory.findOne({ slug: subCategorySlug });

            if (!subCategory) {
                return res.status(404).json({ error: 'Subcategory not found' });
            }

            subSubcategories = await SubSubCategory.find({ subCategory: subCategory._id });
        } else {
            subSubcategories = await SubSubCategory.find();
        }

        res.status(200).json({subSubcategories, message: "sub-Subcategories fetchech successfully"});
    } catch (error) {
        console.error('Error fetching sub-subcategories:', error);
        res.status(500).json({ msg: 'Internal Server Error' });
    }
});

// Create a new sub-subcategory
const createSubSubcategory = expressAsyncHandler( async (req, res) => {
    try {
        const { name, subCategory, imageUrl } = req.body; // Removed 'link'

        if (!mongoose.Types.ObjectId.isValid(subCategory)) {
            return res.status(400).json({ error: 'Invalid SubCategory' });
        }

        const existingSubCategory = await SubCategory.findById(subCategory);
        if (!existingSubCategory) {
            return res.status(404).json({ error: 'Subcategory not found' });
        }

        const subSubCategory = new SubSubCategory({ 
            name,
            slug: name.toLowerCase().replace(/\s+/g, '-'), // Generate slug from name
            subCategory: new mongoose.Types.ObjectId(subCategory),
            imageUrl // Optional field for image URL
        });

        const savedSubSubCategory = await subSubCategory.save();

        existingSubCategory.subsubcategories.push(savedSubSubCategory._id);
        await existingSubCategory.save();

        res.status(200).json({
            message: 'Sub Sub-Category has been created successfully',
            subSubCategory: savedSubSubCategory
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

// Get sub-subcategory by ID
const getSubSubcategoryById = expressAsyncHandler( async (req, res) => {
    const subSubcategoryId = req.params.id;
    try {
        const subSubcategoryId = req.params.id;
        const subSubcategory = await SubSubCategory.findById(subSubcategoryId);
        if (!subSubcategory) {
            return res.status(404).json({ error: 'Sub-subcategory not found' });
        }
        res.status(200).json(subSubcategory);
    } catch (error) {
        console.error("Error fetching sub-subcategories:", error);
        res.status(500).json({ msg: "Internal Server Error" });
    }
});

// Update a sub-subcategory by ID
const updateSubSubCategory = expressAsyncHandler( async (req, res) => {
    try {
        const subSubCategoryId = req.params.id;
        const { name, subCategory, imageUrl } = req.body; // Removed 'link'

        if (subCategory && !mongoose.Types.ObjectId.isValid(subCategory)) {
            return res.status(400).json({ error: 'Invalid SubCategory ID' });
        }

        const updatedSubSubCategory = await SubSubCategory.findByIdAndUpdate(
            subSubCategoryId,
            { 
                name, 
                slug: name.toLowerCase().replace(/\s+/g, '-'), // Update slug from name
                subCategory: subCategory ? new mongoose.Types.ObjectId(subCategory) : undefined,
                imageUrl // Update imageUrl
            },
            { new: true }
        );

        if (!updatedSubSubCategory) {
            return res.status(404).json({ error: 'Sub-subcategory not found' });
        }

        res.status(200).json({
            message: 'Sub Sub-Category has been updated successfully',
            subSubCategory: updatedSubSubCategory
        });
    } catch (error) {
        console.error("Error updating sub-subcategory:", error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

// Delete a sub-subcategory by ID
const deleteSubSubCategory = expressAsyncHandler( async (req, res) => {
    try {
        const subSubcategoryId = req.params.id;
        const deletedSubSubCategory = await SubSubCategory.findByIdAndDelete(subSubcategoryId);
        if (!deletedSubSubCategory) {
            return res.status(404).json({ error: "Sub-subcategory not found" });
        }
        res.status(200).json({ msg: 'Sub Sub-Category has been deleted' });
    } catch (error) {
        res.status(500).json({ error: "Internal Server Error" });
    }
});

module.exports = {
    createSubSubcategory,
    getAllSubSubcategories,
    getSubSubcategoryById,
    updateSubSubCategory,
    deleteSubSubCategory,
};

`


# FILE: controllers\superAdminController.js

`javascript
/**
 * superAdminController.js
 *
 * All handlers in this file are exclusively for /api/superadmin/* routes.
 * They sit behind [isAdmin, requireSuperAdmin] middleware chains, so
 * req.admin is always a verified superadmin by the time these run.
 *
 * NO existing adminController functions are modified or shared here.
 */

const expressAsyncHandler = require("express-async-handler");
const { clerkClient } = require("@clerk/clerk-sdk-node");
const Admin = require("../models/adminModel");
const PlatformBankInfo = require("../models/platformBankInfoModel");

// ─── helpers ─────────────────────────────────────────────────────────────────

const getErrMsg = (error, fallback = "Request failed") =>
  error?.response?.data?.message ||
  error?.response?.data?.error ||
  error?.errors?.[0]?.longMessage ||
  error?.message ||
  fallback;

/** Strip sensitive fields before returning admin data to the client. */
const sanitizeAdmin = (admin) => ({
  _id: admin._id,
  name: admin.name,
  email: admin.email,
  role: admin.role,
  isActive: admin.isActive,
  clerkUserId: admin.clerkUserId || null,
  createdAt: admin.createdAt,
  updatedAt: admin.updatedAt,
});

// ─── Admin Management ─────────────────────────────────────────────────────────

/**
 * GET /api/superadmin/admins
 * List all admin accounts (sanitized — no passwords).
 */
const listAdmins = expressAsyncHandler(async (req, res) => {
  const admins = await Admin.find({}).select("-password -resetPasswordToken -resetPasswordExpire");
  res.json({ success: true, admins: admins.map(sanitizeAdmin) });
});

/**
 * POST /api/superadmin/admins
 * Create a new admin account.
 *
 * Provisioning flow (mirrors the pattern in authMiddleware isAdmin):
 *   1. Create a Mongo Admin document (name, email, role: "admin", isActive: true).
 *      clerkUserId is intentionally left null — it will be auto-bound on first login
 *      via the isAdmin middleware's email-match fallback.
 *   2. Send a Clerk invitation to the provided email address so the new admin
 *      receives a sign-up link. On their first login, isAdmin resolves their
 *      Clerk identity to this Mongo record by email and binds clerkUserId.
 *
 * If Clerk invitation fails (e.g. the email already has a Clerk account, or
 * invitation quotas are hit), the Mongo record is still created and the error
 * is surfaced to the caller with a separate `invitationWarning` field. The
 * new admin can still log in with an existing Clerk account that uses the
 * same email — the email-match binding in isAdmin handles that case.
 */
const createAdmin = expressAsyncHandler(async (req, res) => {
  const { name, email } = req.body;

  if (!name || !email) {
    res.status(400);
    throw new Error("name and email are required");
  }

  // Guard: don't create a duplicate Mongo record
  const existing = await Admin.findOne({ email: email.toLowerCase().trim() });
  if (existing) {
    res.status(409);
    throw new Error("An admin with this email already exists");
  }

  // Step 1 — create the Mongo record (role always starts as "admin")
  const newAdmin = await Admin.create({
    name: name.trim(),
    email: email.toLowerCase().trim(),
    role: "admin",
    isActive: true,
    // clerkUserId intentionally omitted — bound on first login
  });

  // Step 2 — send a Clerk invitation so the new admin can sign up/log in
  let invitationWarning = null;
  try {
    const frontendAdminUrl =
      process.env.FRONTEND_ADMIN_URL ||
      process.env.NEXT_PUBLIC_FRONTEND_ADMIN_URL ||
      "http://localhost:3001";

    await clerkClient.invitations.createInvitation({
      emailAddress: newAdmin.email,
      redirectUrl: `${frontendAdminUrl}/auth/login`,
      publicMetadata: { role: "admin" },
      ignoreExisting: true,
    });
  } catch (clerkError) {
    // Mongo record is already created — surface the warning but don't roll back.
    // The admin can still log in if they already have a Clerk account with this email.
    invitationWarning =
      `Admin account created in database, but Clerk invitation failed: ` +
      getErrMsg(clerkError, "Unknown Clerk error") +
      `. The new admin can still log in if they already have a Clerk account ` +
      `using this email address — the account will auto-bind on first sign-in.`;
    console.warn("[superAdminController] Clerk invitation failed:", clerkError?.message);
  }

  res.status(201).json({
    success: true,
    message: "Admin account created successfully",
    admin: sanitizeAdmin(newAdmin),
    ...(invitationWarning && { invitationWarning }),
  });
});

/**
 * PUT /api/superadmin/admins/:id
 * Update an admin's name, email, and/or role.
 * A superadmin can promote another admin to superadmin, or demote a superadmin
 * to admin — but cannot demote themselves if they are the last superadmin.
 */
const updateAdmin = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, email, role } = req.body;

  const admin = await Admin.findById(id);
  if (!admin) {
    res.status(404);
    throw new Error("Admin not found");
  }

  // Guard: cannot demote yourself if you're the last superadmin
  if (
    role === "admin" &&
    admin.role === "superadmin" &&
    String(admin._id) === String(req.admin._id)
  ) {
    res.status(400);
    throw new Error("You cannot demote yourself");
  }

  // Guard: cannot leave zero superadmins
  if (role === "admin" && admin.role === "superadmin") {
    const superAdminCount = await Admin.countDocuments({ role: "superadmin", isActive: true });
    if (superAdminCount <= 1) {
      res.status(400);
      throw new Error("Cannot demote: at least one active superadmin must remain");
    }
  }

  if (name !== undefined) admin.name = name.trim();
  if (email !== undefined) admin.email = email.toLowerCase().trim();
  if (role !== undefined) {
    if (!["admin", "superadmin"].includes(role)) {
      res.status(400);
      throw new Error("role must be 'admin' or 'superadmin'");
    }
    admin.role = role;
  }

  await admin.save();

  res.json({
    success: true,
    message: "Admin updated successfully",
    admin: sanitizeAdmin(admin),
  });
});

/**
 * PATCH /api/superadmin/admins/:id/deactivate
 * Soft-deactivate an admin account (sets isActive: false).
 * A superadmin cannot deactivate themselves, and cannot deactivate the
 * last remaining active superadmin.
 */
const deactivateAdmin = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;

  const admin = await Admin.findById(id);
  if (!admin) {
    res.status(404);
    throw new Error("Admin not found");
  }

  // Guard: cannot deactivate yourself
  if (String(admin._id) === String(req.admin._id)) {
    res.status(400);
    throw new Error("You cannot deactivate your own account");
  }

  // Guard: cannot leave zero active superadmins
  if (admin.role === "superadmin") {
    const activeSuperAdminCount = await Admin.countDocuments({
      role: "superadmin",
      isActive: true,
    });
    if (activeSuperAdminCount <= 1) {
      res.status(400);
      throw new Error("Cannot deactivate: at least one active superadmin must remain");
    }
  }

  admin.isActive = false;
  await admin.save();

  res.json({ success: true, message: "Admin account deactivated", adminId: id });
});

// ─── Platform Bank Info ───────────────────────────────────────────────────────

/**
 * GET /api/superadmin/bank-info
 * Fetch the platform's current settlement bank details.
 * Returns null data (not 404) if not yet configured — the frontend shows an
 * "not configured" state in that case.
 */
const getPlatformBankInfo = expressAsyncHandler(async (req, res) => {
  const info = await PlatformBankInfo.findOne({ singleton: "platform" }).populate(
    "updatedBy",
    "name email"
  );
  res.json({ success: true, bankInfo: info || null });
});

/**
 * PUT /api/superadmin/bank-info
 * Create or update the platform's settlement bank details (upsert).
 */
const upsertPlatformBankInfo = expressAsyncHandler(async (req, res) => {
  const { bankName, accountNumber, accountHolderName, bankCode } = req.body;

  if (!bankName || !accountNumber || !accountHolderName) {
    res.status(400);
    throw new Error("bankName, accountNumber, and accountHolderName are required");
  }

  const info = await PlatformBankInfo.findOneAndUpdate(
    { singleton: "platform" },
    {
      $set: {
        bankName: bankName.trim(),
        accountNumber: accountNumber.trim(),
        accountHolderName: accountHolderName.trim(),
        bankCode: (bankCode || "").trim(),
        updatedBy: req.admin._id,
      },
    },
    { new: true, upsert: true, runValidators: true }
  ).populate("updatedBy", "name email");

  res.json({
    success: true,
    message: "Platform bank info updated successfully",
    bankInfo: info,
  });
});

module.exports = {
  listAdmins,
  createAdmin,
  updateAdmin,
  deactivateAdmin,
  getPlatformBankInfo,
  upsertPlatformBankInfo,
};

`


# FILE: controllers\userController.js

`javascript
const expressAsyncHandler = require("express-async-handler");
const userToken = require("../utils/userToken");
const cloudinary = require("../utils/cloudinary");
const validator = require("validator");
const User = require("../models/userModel");
const Notification = require("../models/notificationModel");
const crypto = require("crypto");
const sendEmail = require("../utils/sendMail");
const { AUTH_MESSAGES } = require("../utils/errorMessages");
const Wishlist = require("../models/wishlistModel");
const badgeService = require("../services/badgeService");
const { ensureUserHasReferralCode } = require("./referralController");

const registerUser = expressAsyncHandler(async (req, res) => {
  const { name, email, password, avatar } = req.body;

  if (!name || !email || !password || (!avatar && !req.file) || !validator.isEmail(email)) {
    res.status(400).json({ error: "Invalid input data" });
    return;
  }

  try {
    const userExists = await User.findOne({ email });
    if (userExists) {
      res.status(400).json({ error: "User already exists" });
      return;
    }

    // Upload avatar to Cloudinary
    let myCloud;
    if (req.file) {
      const uploadPromise = new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          { folder: "avatars", width: 150 },
          (error, result) => {
            if (error) reject(error);
            else resolve(result);
          }
        );
        stream.end(req.file.buffer);
      });
      myCloud = await uploadPromise;
    } else {
      myCloud = await cloudinary.uploader.upload(avatar, { folder: "avatars", width: 150 });
    }

    const newUser = {
      name,
      email,
      password,
      avatar: {
        public_id: myCloud.public_id,
        url: myCloud.secure_url,
      },
    };

    // Capture referral code from query param (?ref=CODE)
    const refCode = req.body.referralCode || req.query.ref;
    if (refCode) {
      const referrer = await User.findOne({ referralCode: refCode });
      if (referrer) {
        newUser.referredBy = referrer._id;
      }
    }

    const user = await User.create(newUser);
    // Assign a unique referral code immediately upon creation
    await ensureUserHasReferralCode(user._id);

    const token = userToken(res, user._id);
    
    // Create a notification for admins when new user registers
    await Notification.create({
      type: "new_user",
      message: `👤 New user registered: ${name}`,
    });

    // --- NEW: Send Welcome Email ---
    const { sendWelcomeEmail } = require('../utils/userEmailHelper');
    sendWelcomeEmail(user.email, user.name).catch(err => console.error('[registerUser] Welcome email error:', err.message));

    res.status(201).json({ success: true, user, token, message: "User registered successfully" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Server error" });
  }
});

// Log in user
const loginUser = expressAsyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400).json({ error: "All fields must be filled" });
    return;
  }

  const user = await User.findOne({ email });
  if (!user || !(await user.matchPassword(password))) {
    return res.status(401).json({ error: AUTH_MESSAGES.INVALID_CREDENTIALS });
  }

  userToken(res, user._id);
  res.status(200).json({
    success: true,
    user,
    message: "User logged in successfully!",
  });
});

// Forgot PWD
const forgotPassword = expressAsyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email });
  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }

  // Generate reset token
  const resetToken = crypto.randomBytes(20).toString("hex");

  user.resetPasswordToken = crypto.createHash("sha256").update(resetToken).digest("hex");
  user.resetPasswordExpire = Date.now() + 15 * 60 * 1000; // 15 minutes
  await user.save();

  const resetUrl = `http://localhost:3000/user/reset-password/${resetToken}`;
  const message = `You requested a password reset. Click to reset: ${resetUrl}`;

  await sendEmail({
    to: user.email,
    subject: "Password Reset",
    text: message,
  });

  res.status(200).json({ message: "Password reset email sent" });
});

// Reset Password 
const resetPassword = expressAsyncHandler(async (req, res) => {
  const { token } = req.params;
  const { password } = req.body;

  const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpire: { $gt: Date.now() },
  });

  if (!user) {
    return res.status(400).json({ error: "Token is invalid or has expired" });
  }

  user.password = password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpire = undefined;

  await user.save();

  res.status(200).json({ message: "Password reset successful!" });
});

// Log out user
const logoutUser = (req, res) => {
  res.cookie("user_token", null, {
    httpOnly: true,
    expires: new Date(0),
  });
  res.status(200).json({ user: {}, message: "Logged out successfully" });
};

// Update user profile
const updateUserProfile = expressAsyncHandler(async (req, res) => {
  try {
    // SECURITY: Use authenticated user's ID only — never trust req.body.id
    const userId = req.user?._id;
    if (!userId) {
      return res.status(401).json({ message: "Authentication required" });
    }
    const user = await User.findById(userId); 
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    user.name = req.body.name || user.name;
    user.email = req.body.email || user.email;
    user.phoneNumber = req.body.phoneNumber || user.phoneNumber;

    if (req.body.password) {
      user.password = req.body.password; 
    }

    await user.save();

    res.status(200).json({
      success: true,
      user,
      message: "User profile updated successfully!",
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get user by user-id
const getUser = expressAsyncHandler(async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      res.status(400).json({ message: "User doesn't exist" });
    }
    res.status(200).json({
      success: true,
      user,
      message: "User fetched successfully",
    });
  } catch (error) {
    res.status(500).json({ message: "User not found" });
  }
});

// Update user avatar
const updateUserAvatar = expressAsyncHandler(async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    if (req.file) {
      // Delete existing avatar from Cloudinary
      if (user.avatar?.public_id) {
        await cloudinary.uploader.destroy(user.avatar.public_id);
      }

      // Upload new avatar to Cloudinary
      const uploadPromise = new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          { folder: "avatars", width: 150 },
          (error, result) => {
            if (error) reject(error);
            else resolve(result);
          }
        );
        stream.end(req.file.buffer);
      });
      const result = await uploadPromise;

      user.avatar = {
        public_id: result.public_id,
        url: result.secure_url,
      };
    }

    await user.save();

    res.status(200).json({
      success: true,
      user,
      message: "Avatar updated successfully",
    });
  } catch (error) {
    console.error("Error updating user avatar:", error);
    res.status(500).json({ error: error.message });
  }
});

// Add user address
const addUserAddress = expressAsyncHandler(async (req, res) => {
  console.log("BODY", req.body)
  console.log("USER ID", req.user.id)
  try {
    const user = await User.findById(req.user.id);

    // If new address is set as default, unset default on all existing addresses
    if (req.body.isDefault) {
      user.addresses.forEach((addr) => {
        addr.isDefault = false;
      });
    }

    user.addresses.push(req.body);

    await user.save();

    res.status(200).json({
      success: true,
      user,
      message: "Address added successfully",
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete user address
const deleteUserAddress = expressAsyncHandler(async (req, res) => {
  try {
    const userId = req.user._id;
    const addressId = req.params.id;

    await User.updateOne(
      {
        _id: userId,
      },
      { $pull: { addresses: { _id: addressId } } }
    );

    const user = await User.findById(userId);

    res.status(200).json({ success: true, user, message: "Address deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update user password
const updateUserPassword = expressAsyncHandler(async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("+password");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const { oldPassword, newPassword, confirmPassword } = req.body;

    if (!oldPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({ message: "All password fields are required" });
    }

    const passwordMatch = await user.matchPassword(oldPassword);
    if (!passwordMatch) {
      return res.status(400).json({ message: "Old password is incorrect!" });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({ message: "Passwords do not match!" });
    }

    user.password = newPassword;
    await user.save();

    res.status(200).json({
      success: true,
      message: "Password updated successfully",
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Add payment method (tokenized - no raw card details stored)
const addPaymentMethod = expressAsyncHandler(async (req, res) => {
  const { type, lastFour, cardBrand, expiryMonth, expiryYear, paystackAuthorization, stripePaymentMethodId } = req.body;
  const userId = req.user.id;

  try {
    const user = await User.findById(userId);
    if (!user) {
      res.status(404);
      throw new Error("User not found");
    }

    user.paymentMethod = {
      type: type || "card",
      lastFour: lastFour || "",
      cardBrand: cardBrand || "",
      expiryMonth: expiryMonth || "",
      expiryYear: expiryYear || "",
      paystackAuthorization: paystackAuthorization || null,
      stripePaymentMethodId: stripePaymentMethodId || "",
    };
    await user.save();

    res.status(200).json({
      success: true,
      user,
      message: "Payment method added successfully",
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete payment method
const deletePaymentMethod = expressAsyncHandler(async (req, res) => {
  const { id } = req.user; 

  try {
    const user = await User.findById(id);
    if (!user) {
      res.status(404);
      throw new Error("User not found");
    }

    user.paymentMethod = {
      type: "",
      lastFour: "",
      cardBrand: "",
      expiryMonth: "",
      expiryYear: "",
      paystackAuthorization: null,
      stripePaymentMethodId: "",
    };
    await user.save();

    res.status(200).json({
      success: true,
      user,
      message: "Payment method deleted successfully",
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

const googleLogin = expressAsyncHandler(async (req, res) => {
  const { name, email, image } = req.body;

  if (!email) {
    return res.status(400).json({ error: "Email is required" });
  }

  let user = await User.findOne({ email });

  if (!user) {
    // Create user if not exists
    user = await User.create({
      name,
      email,
      avatar: {
        public_id: "google_avatar",
        url: image,
      },
      password: "", // No password for Google users
    });

    await Notification.create({
      type: "new_user",
      message: `👤 New Google user registered: ${name}`,
    });

    // --- NEW: Send Welcome Email ---
    const { sendWelcomeEmail } = require('../utils/userEmailHelper');
    sendWelcomeEmail(user.email, user.name).catch(err => console.error('[googleLogin] Welcome email error:', err.message));
  }

  // Issue cookie
  userToken(res, user._id);

  res.status(200).json({
    success: true,
    user,
    message: "Google login successful",
  });
});


// Toggle product in wishlist
const toggleWishlist = expressAsyncHandler(async (req, res) => {
  const userId = req.user._id;
  const { productId } = req.body;

  let wishlist = await Wishlist.findOne({ user: userId });
  if (!wishlist) {
    wishlist = await Wishlist.create({ user: userId, items: [] });
  }

  const existingIndex = wishlist.items.findIndex(
    (item) => item.product.toString() === productId
  );

  let message = "";
  if (existingIndex >= 0) {
    wishlist.items.splice(existingIndex, 1);
    message = "Product removed from wishlist";
  } else {
    wishlist.items.push({ product: productId });
    message = "Product added to wishlist";
  }

  await wishlist.save();
  await badgeService.refreshProductBadges(productId);

  res.status(200).json({ success: true, message, wishlist });
});

// ─── Clerk-Synced Endpoints ───────────────────────────────────────────────────

/**
 * POST /api/users/sync
 * Called by the frontend immediately after Clerk sign-up/sign-in.
 * Creates or updates the MongoDB user record from Clerk identity data.
 * Protected by isAuthenticated (Clerk token required).
 */
const syncUser = expressAsyncHandler(async (req, res) => {
  const clerkUserId = req.auth?.userId;
  if (!clerkUserId) {
    return res.status(401).json({ error: "Clerk user ID missing" });
  }

  const { name, email, avatar, phoneNumber } = req.body;

  if (!email) {
    return res.status(400).json({ error: "Email is required for sync" });
  }

  try {
    // Try to find by clerkUserId first, then by email as fallback (migrating old users)
    let user = await User.findOne({ clerkUserId });

    if (!user) {
      // Check if an old user with this email already exists
      user = await User.findOne({ email });
    }

    if (user) {
      // Update existing user with Clerk data
      user.clerkUserId = clerkUserId;
      if (name && !user.name) user.name = name;
      if (name) user.name = name; // always sync name from Clerk
      if (phoneNumber) user.phoneNumber = phoneNumber;
      // Update avatar only if Clerk provides one and user doesn't have a custom one
      if (avatar && (!user.avatar?.url || user.avatar?.url?.includes("clerk"))) {
        user.avatar = { public_id: `clerk_${clerkUserId}`, url: avatar };
      }
      await user.save();
    } else {
      // Create brand-new user from Clerk data
      const avatarData = avatar
        ? { public_id: `clerk_${clerkUserId}`, url: avatar }
        : { public_id: "default_avatar", url: "https://res.cloudinary.com/demo/image/upload/v1/avatars/default.png" };

      user = await User.create({
        clerkUserId,
        name: name || email.split("@")[0],
        email,
        avatar: avatarData,
        phoneNumber: phoneNumber || "",
        role: "user",
      });

      // Notify admins of new registration
      await Notification.create({
        type: "new_user",
        message: `👤 New user registered via Clerk: ${user.name}`,
      });

      // --- NEW: Send Welcome Email ---
      const { sendWelcomeEmail } = require('../utils/userEmailHelper');
      sendWelcomeEmail(user.email, user.name).catch(err => console.error('[syncClerkUser] Welcome email error:', err.message));
    }

    res.status(200).json({
      success: true,
      user: {
        _id: user._id,
        clerkUserId: user.clerkUserId,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        role: user.role,
        phoneNumber: user.phoneNumber,
        addresses: user.addresses,
        paymentMethod: user.paymentMethod,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    console.error("syncUser error:", error);
    res.status(500).json({ error: "Failed to sync user" });
  }
});

/**
 * GET /api/users/me
 * Returns the full platform profile for the currently authenticated Clerk user.
 * Protected by isAuthenticated middleware.
 */
const getCurrentUser = expressAsyncHandler(async (req, res) => {
  // req.user is set by isAuthenticated middleware after Clerk token verification
  const user = req.user;

  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }

  // Check if user has an associated vendor account
  const Vendor = require("../models/vendorModel");
  const vendor = await Vendor.findOne({ clerkUserId: user.clerkUserId }).select("status name businessName");

  res.status(200).json({
    success: true,
    user: {
      _id: user._id,
      clerkId: user.clerkUserId,
      name: user.name,
      email: user.email,
      avatar: user.avatar,
      role: user.role,
      phoneNumber: user.phoneNumber,
      addresses: user.addresses,
      paymentMethod: user.paymentMethod,
      createdAt: user.createdAt,
      vendorStatus: vendor?.status || null,
      vendorName: vendor?.businessName || vendor?.name || null,
      followingVendors: user.followingVendors || [],
    },
  });
});

// Follow a vendor
const followVendor = expressAsyncHandler(async (req, res) => {
  const userId = req.user?._id;
  const vendorId = req.params.vendorId;

  if (!userId) return res.status(401).json({ message: "Authentication required" });

  const Vendor = require("../models/vendorModel");
  const vendor = await Vendor.findById(vendorId);
  const user = await User.findById(userId);

  if (!vendor) return res.status(404).json({ message: "Vendor not found" });
  if (!user) return res.status(404).json({ message: "User not found" });

  if (!user.followingVendors.includes(vendorId)) {
    user.followingVendors.push(vendorId);
    await user.save();
  }

  if (!vendor.followers.includes(userId)) {
    vendor.followers.push(userId);
    await vendor.save();
  }

  res.status(200).json({ success: true, message: "Successfully followed vendor", followerCount: vendor.followers.length });
});

// Unfollow a vendor
const unfollowVendor = expressAsyncHandler(async (req, res) => {
  const userId = req.user?._id;
  const vendorId = req.params.vendorId;

  if (!userId) return res.status(401).json({ message: "Authentication required" });

  const Vendor = require("../models/vendorModel");
  const vendor = await Vendor.findById(vendorId);
  const user = await User.findById(userId);

  if (!vendor) return res.status(404).json({ message: "Vendor not found" });
  if (!user) return res.status(404).json({ message: "User not found" });

  user.followingVendors = user.followingVendors.filter(id => id.toString() !== vendorId.toString());
  await user.save();

  vendor.followers = vendor.followers.filter(id => id.toString() !== userId.toString());
  await vendor.save();

  res.status(200).json({ success: true, message: "Successfully unfollowed vendor", followerCount: vendor.followers.length });
});

module.exports = {
  updateUserProfile,
  updateUserAvatar,
  addUserAddress,
  deleteUserAddress,
  getUser,
  addPaymentMethod,
  deletePaymentMethod,
  toggleWishlist,
  syncUser,
  getCurrentUser,
  followVendor,
  unfollowVendor,
};


`


# FILE: controllers\userNotificationController.js

`javascript
const expressAsyncHandler = require('express-async-handler');
const Notification = require('../models/notificationModel');

// ─── Internal helper: create a user-facing notification ──────────────────────
// Exported for use by other controllers (orderController, returnController, etc.)
const createUserNotification = async (userId, type, message, relatedEntityId, relatedEntityType) => {
  try {
    await Notification.create({
      userId,
      target: 'user',
      type,
      message,
      relatedEntityId: relatedEntityId || null,
      relatedEntityType: relatedEntityType || null,
      isRead: false,
    });
  } catch (err) {
    console.error('Failed to create user notification:', err.message);
  }
};

// ── GET /api/notifications ────────────────────────────────────────────────────
const getUserNotifications = expressAsyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const skip = (Number(page) - 1) * Number(limit);

  const [notifications, total] = await Promise.all([
    Notification.find({ userId: req.user._id, target: 'user' })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit)),
    Notification.countDocuments({ userId: req.user._id, target: 'user' }),
  ]);

  res.status(200).json({ success: true, notifications, total, page: Number(page) });
});

// ── GET /api/notifications/count ──────────────────────────────────────────────
const getNotificationCount = expressAsyncHandler(async (req, res) => {
  const unreadCount = await Notification.countDocuments({
    userId: req.user._id,
    target: 'user',
    isRead: false,
  });
  res.status(200).json({ success: true, unreadCount });
});

// ── PUT /api/notifications/:id/read ──────────────────────────────────────────
const markNotificationRead = expressAsyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    { isRead: true },
    { new: true }
  );
  if (!notification) return res.status(404).json({ message: 'Notification not found' });
  res.status(200).json({ success: true, notification });
});

// ── PUT /api/notifications/read-all ──────────────────────────────────────────
const markAllRead = expressAsyncHandler(async (req, res) => {
  await Notification.updateMany(
    { userId: req.user._id, target: 'user', isRead: false },
    { isRead: true }
  );
  res.status(200).json({ success: true, message: 'All notifications marked as read.' });
});

// ── DELETE /api/notifications/:id ────────────────────────────────────────────
const deleteNotification = expressAsyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  });
  if (!notification) return res.status(404).json({ message: 'Notification not found' });
  res.status(200).json({ success: true, message: 'Notification deleted.' });
});

module.exports = {
  createUserNotification,
  getUserNotifications,
  getNotificationCount,
  markNotificationRead,
  markAllRead,
  deleteNotification,
};

`


# FILE: controllers\vendorAnalyticsController.js

`javascript
const mongoose = require("mongoose");
const expressAsyncHandler = require("express-async-handler");
const Order = require("../models/orderModel");
const Product = require("../models/productModel");
const VendorNotification = require("../models/vendorNotificationModel");

// ========== EXPANDED ANALYTICS (Dashboard Redesign) ==========
const getVendorDashboardAnalytics = expressAsyncHandler(async (req, res) => {
  const vendorId = req.vendor._id;
  const { timeRange = 'all' } = req.query; // 'today', 'week', 'month', 'all'

  // 1. Calculate Date Ranges
  const now = new Date();
  let currentStart = new Date(0);
  let previousStart = new Date(0);
  let previousEnd = new Date(0);
  let formatPeriod = 'day';

  if (timeRange === 'today') {
    currentStart = new Date(now);
    currentStart.setHours(0, 0, 0, 0);
    previousStart = new Date(currentStart);
    previousStart.setDate(previousStart.getDate() - 1);
    previousEnd = new Date(currentStart);
    previousEnd.setMilliseconds(-1);
    formatPeriod = 'hour';
  } else if (timeRange === 'week') {
    currentStart = new Date(now);
    currentStart.setDate(currentStart.getDate() - 7);
    previousStart = new Date(currentStart);
    previousStart.setDate(previousStart.getDate() - 7);
    previousEnd = new Date(currentStart);
    previousEnd.setMilliseconds(-1);
  } else if (timeRange === 'month') {
    currentStart = new Date(now);
    currentStart.setDate(currentStart.getDate() - 30);
    previousStart = new Date(currentStart);
    previousStart.setDate(previousStart.getDate() - 30);
    previousEnd = new Date(currentStart);
    previousEnd.setMilliseconds(-1);
  }

  // 2. Fetch all relevant orders for this vendor
  const allOrders = await Order.find({
    $or: [{ vendorId }, { "subOrders.vendorId": vendorId }],
    status: { $ne: 'payment_pending' }
  }).populate('user', 'name').lean();

  // Helper to parse order validity & totals
  const processOrder = (order) => {
    let isValid = false;
    let rev = 0;
    let items = [];
    if (order.subOrders && order.subOrders.length > 0) {
      const sub = order.subOrders.find(s => s.vendorId && s.vendorId.toString() === vendorId.toString());
      if (sub && !["rejected_by_vendor", "cancelled", "payment_pending"].includes(sub.status)) {
        isValid = true;
        rev = sub.subtotal || 0;
        items = sub.items || [];
      }
    } else if (order.vendorId && order.vendorId.toString() === vendorId.toString()) {
      if (!["cancelled", "failed", "payment_pending"].includes(order.status) && 
          !["cancelled", "payment_failed"].includes(order.parentStatus)) {
        isValid = true;
        rev = order.totalPrice || 0;
        items = order.items || [];
      }
    }
    // calculate rev from items if 0
    if (isValid && rev === 0 && items.length > 0) {
       rev = items.reduce((sum, item) => sum + ((item.price || 0) * (item.quantity || 1)), 0);
    }
    return { isValid, rev, items, date: new Date(order.createdAt) };
  };

  // 3. Process metrics for Current vs Previous periods
  let currentRevenue = 0, currentOrders = 0;
  let previousRevenue = 0, previousOrders = 0;
  const productSales = {};
  const categorySales = {};
  const trendsMap = {};
  const customers = new Set();
  const returningCustomers = new Set();
  const customerOrderCounts = {};

  allOrders.forEach(order => {
    const { isValid, rev, items, date } = processOrder(order);
    
    // Always track customers regardless of timeRange for insights, but let's stick to current period for insights
    if (isValid && order.user) {
      const uId = order.user._id?.toString() || order.user.toString();
      customerOrderCounts[uId] = (customerOrderCounts[uId] || 0) + 1;
    }

    if (timeRange === 'all' || date >= currentStart) {
      if (isValid) {
        currentOrders++;
        currentRevenue += rev;
        
        if (order.user) {
           const uId = order.user._id?.toString() || order.user.toString();
           customers.add(uId);
        }

        items.forEach(item => {
          const itemTotal = (item.price || 0) * (item.quantity || 1);
          if (item.productId) {
            const pId = item.productId.toString();
            if (!productSales[pId]) productSales[pId] = { productName: item.name || "Unknown Product", quantity: 0, revenue: 0 };
            productSales[pId].quantity += item.quantity || 1;
            productSales[pId].revenue += itemTotal;
          }
          // Note: we don't have deeply populated categories here, so we will use product name as a proxy or skip true category breakdown for now, let's just do Top Products instead of deep categories if it's too complex.
        });

        // Chart Data formatting
        let dateKey;
        if (formatPeriod === 'hour') {
          dateKey = `${date.getHours()}:00`;
        } else {
          dateKey = date.toISOString().split("T")[0];
        }
        if (!trendsMap[dateKey]) trendsMap[dateKey] = { date: dateKey, revenue: 0, orders: 0 };
        trendsMap[dateKey].revenue += rev;
        trendsMap[dateKey].orders += 1;
      }
    } else if (date >= previousStart && date <= previousEnd) {
      if (isValid) {
        previousOrders++;
        previousRevenue += rev;
      }
    }
  });

  // 4. Calculate Customer Insights
  let returningCount = 0;
  customers.forEach(uId => {
    if (customerOrderCounts[uId] > 1) returningCount++;
  });
  const returningRatio = customers.size > 0 ? (returningCount / customers.size) * 100 : 0;

  // 5. Products & Low Stock
  const totalProducts = await Product.countDocuments({ vendorId });
  // We can't easily get 'previousProducts' without historical snapshots, so we'll omit product % change or set it to 0.
  
  const lowStockAlerts = await Product.find({ vendorId, stock: { $lt: 5, $gte: 0 } })
    .select('name stock')
    .sort({ stock: 1 })
    .limit(5)
    .lean();

  // 6. Recent Orders
  // Get latest 5 valid orders for the feed
  const recentOrders = allOrders
    .filter(o => processOrder(o).isValid)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 5)
    .map(o => {
      const p = processOrder(o);
      // Determine the specific status to show
      let status = o.status;
      if (o.subOrders && o.subOrders.length > 0) {
         const sub = o.subOrders.find(s => s.vendorId && s.vendorId.toString() === vendorId.toString());
         if (sub) status = sub.status;
      }
      return {
        _id: o._id,
        orderNumber: o.orderNumber,
        buyerName: o.user?.name || 'Guest',
        amount: p.rev,
        status: status,
        createdAt: o.createdAt
      };
    });

  // 7. Averages & Percentages
  const currentAvg = currentOrders > 0 ? currentRevenue / currentOrders : 0;
  const previousAvg = previousOrders > 0 ? previousRevenue / previousOrders : 0;

  const calcChange = (curr, prev) => {
    if (prev === 0 && curr > 0) return 100;
    if (prev === 0 && curr === 0) return 0;
    return ((curr - prev) / prev) * 100;
  };

  const topProducts = Object.values(productSales)
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);

  const chartData = Object.values(trendsMap).sort((a, b) => {
    if (formatPeriod === 'hour') return parseInt(a.date) - parseInt(b.date);
    return a.date.localeCompare(b.date);
  });

  res.json({
    success: true,
    data: {
      totalRevenue: currentRevenue,
      totalOrders: currentOrders,
      totalProducts,
      avgOrderValue: currentAvg,
      revenueChange: calcChange(currentRevenue, previousRevenue),
      ordersChange: calcChange(currentOrders, previousOrders),
      avgOrderChange: calcChange(currentAvg, previousAvg),
      productsChange: 0, // Static for now
      chartData,
      topProducts,
      recentOrders,
      lowStockAlerts,
      customerInsights: {
        totalCustomers: customers.size,
        returningRatio
      }
    }
  });
});


// ========== NEW ADVANCED ANALYTICS (for dashboard) ==========
const getVendorSalesAnalytics = expressAsyncHandler(async (req, res) => {
  const vendorId = req.vendor._id;
  let { period = "day", startDate, endDate } = req.query;

  // Default to last 30 days if no dates
  if (!startDate || !endDate) {
    const end = new Date();
    const start = new Date();
    start.setDate(start.getDate() - 30);
    startDate = start.toISOString();
    endDate = end.toISOString();
  }

  const start = new Date(startDate);
  const end = new Date(endDate);
  end.setHours(23, 59, 59, 999);

  // 1. Review stats
  const reviewAgg = await Product.aggregate([
    { $match: { vendorId: new mongoose.Types.ObjectId(vendorId) } },
    { $unwind: { path: "$reviews", preserveNullAndEmptyArrays: false } },
    { $group: { _id: null, totalReviews: { $sum: 1 }, avgRating: { $avg: "$reviews.rating" } } }
  ]);
  const reviewStats = reviewAgg[0] || { totalReviews: 0, avgRating: 0 };

  // 2. Sales summary & trends
  const vendorObjectId = new mongoose.Types.ObjectId(vendorId);
  const matchStage = {
    createdAt: { $gte: start, $lte: end },
    $or: [
      { vendorId: vendorObjectId },
      { "subOrders.vendorId": vendorObjectId }
    ],
    status: { $ne: 'payment_pending' }
  };

  const orders = await Order.find(matchStage).lean();

  let totalRevenue = 0;
  let totalOrders = 0;
  let totalQuantity = 0;
  const trendsMap = {}; 

  orders.forEach(order => {
    let isValid = false;
    let rev = 0;
    let items = [];

    // Check if subOrder applies
    if (order.subOrders && order.subOrders.length > 0) {
      const sub = order.subOrders.find(s => s.vendorId && s.vendorId.toString() === vendorId.toString());
      if (sub && !["rejected_by_vendor", "cancelled"].includes(sub.status)) {
        isValid = true;
        rev = sub.subtotal || 0;
        items = sub.items || [];
      }
    } else if (order.vendorId && order.vendorId.toString() === vendorId.toString()) {
      // Legacy
      if (!["cancelled", "failed"].includes(order.status) && 
          !["cancelled", "payment_failed"].includes(order.parentStatus)) {
        isValid = true;
        rev = order.totalPrice || 0;
        items = order.items || [];
      }
    }

    if (isValid) {
      totalOrders++;
      totalRevenue += rev;
      const qty = items.reduce((sum, item) => sum + (item.quantity || 1), 0);
      totalQuantity += qty;

      // Trends date formatting
      let dateKey;
      const d = new Date(order.createdAt);
      if (period === "week") {
        // Get start of the week (Sunday)
        const day = d.getDay();
        const diff = d.getDate() - day;
        const weekStart = new Date(d.setDate(diff));
        dateKey = weekStart.toISOString().split("T")[0];
      } else if (period === "month") {
        dateKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      } else if (period === "year") {
        dateKey = d.getFullYear().toString();
      } else {
        // Default "day"
        dateKey = d.toISOString().split("T")[0];
      }

      if (!trendsMap[dateKey]) {
        trendsMap[dateKey] = { date: dateKey, revenue: 0, orders: 0, quantity: 0 };
      }
      trendsMap[dateKey].revenue += rev;
      trendsMap[dateKey].orders += 1;
      trendsMap[dateKey].quantity += qty;
    }
  });

  const trendsAgg = Object.values(trendsMap).sort((a, b) => a.date.localeCompare(b.date));
  const summary = { totalRevenue, totalOrders, totalQuantity };
  const averageOrderValue = summary.totalOrders ? summary.totalRevenue / summary.totalOrders : 0;

  // 3. Notifications
  const unreadCount = await VendorNotification.countDocuments({ vendor: vendorId, isRead: false });
  const recentNotifications = await VendorNotification.find({ vendor: vendorId })
    .sort({ createdAt: -1 })
    .limit(5)
    .lean();

  res.json({
    success: true,
    reviewStats,
    salesSummary: {
      totalOrders: summary.totalOrders,
      totalRevenue: summary.totalRevenue,
      totalQuantitySold: summary.totalQuantity,
      averageOrderValue
    },
    trends: trendsAgg.map(t => ({
      date: t.date,
      revenue: t.revenue,
      orders: t.orders,
      quantity: t.quantity
    })),
    notifications: {
      unreadCount,
      recent: recentNotifications
    }
  });
});

module.exports = { getVendorDashboardAnalytics, getVendorSalesAnalytics };
`


# FILE: controllers\vendorApplicationController.js

`javascript
const expressAsyncHandler = require("express-async-handler");
const VendorApplication = require("../models/vendorApplicationModel");
const Vendor = require("../models/vendorModel");
const User = require("../models/userModel");
const SiteSetting = require("../models/siteSettingModel");
const SubscriptionPlan = require("../models/subscriptionPlanModel");
const cloudinary = require("../utils/cloudinary");
const AuditLog = require("../models/auditLogModel");
const path = require("path");
const fs = require("fs");
const sharp = require("sharp");
const axios = require("axios");
const { rewardVendorConversion } = require("./referralController");
const Wallet = require("../models/walletModel");
const WalletTransaction = require("../models/walletTransactionModel");
const { sendApplicationReceivedEmail, sendVendorApprovedEmail } = require("../utils/vendorEmailHelper");

const sendEmail = require("../utils/sendEmail");
const { buildEmailTemplate } = require("../utils/emailTemplate");

// ============= SUBMIT VENDOR APPLICATION =============
const submitApplication = expressAsyncHandler(async (req, res) => {
  const { vendorType = "student", name, fullName, email, password, matricNumber, department, level, faculty, phoneNumber, businessName, businessType, cacNumber, socialMediaUrl, guarantorName, guarantorPhone, guarantorRelationship } = req.body;
  
  const finalName = fullName || name;

  if (!finalName || !phoneNumber) {
    return res.status(400).json({ error: "Name and phone number are required" });
  }

  if (vendorType === "student" && (!matricNumber || !department || !level)) {
    return res.status(400).json({ error: "Matric number, department, and level are required for students" });
  }

  if (vendorType === "external" && (!businessName || !businessType)) {
    return res.status(400).json({ error: "Business name and type are required for external vendors" });
  }

  let userId;
  if (req.user) {
    userId = req.user._id;
  } else {
    return res.status(401).json({ error: "Authentication required to apply as a vendor" });
  }

  const existing = await VendorApplication.findOne({ user: userId });
  if (existing && !["rejected", "pending_payment"].includes(existing.status)) {
    return res.status(400).json({ error: "You already have a pending or approved application" });
  }

  // Upload helper
  const uploadFile = async (fileArray) => {
    if (!fileArray || fileArray.length === 0) return null;
    const file = fileArray[0];
    const uploadPromise = new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder: "vendor-docs" },
        (error, result) => {
          if (error) reject(error);
          else resolve(result);
        }
      );
      stream.end(file.buffer);
    });
    const result = await uploadPromise;
    return {
      url: result.secure_url,
      publicId: result.public_id,
      mimeType: file.mimetype,
      originalName: file.originalname,
      fileSize: file.size,
    };
  };

  const files = req.files || {};
  
  if (vendorType === "student" && !files.studentIdCard) {
    return res.status(400).json({ error: "Student ID card image is required" });
  }
  
  if (vendorType === "external" && !files.governmentId) {
    return res.status(400).json({ error: "Government ID is required for external vendors" });
  }

  const application = existing || new VendorApplication({ user: userId });
  
  application.vendorType = vendorType;
  application.fullName = finalName;
  application.phoneNumber = phoneNumber;
  application.email = email || req.user?.email;

  if (vendorType === "student") {
    application.matricNumber = matricNumber;
    application.department = department;
    application.level = level;
    application.faculty = faculty;
    if (files.studentIdCard) application.studentIdCard = await uploadFile(files.studentIdCard);
    if (files.selfieHoldingId) application.selfieHoldingId = await uploadFile(files.selfieHoldingId);
  } else {
    application.businessName = businessName;
    application.businessType = businessType;
    application.cacNumber = cacNumber;
    application.socialMediaUrl = socialMediaUrl;
    application.guarantorName = req.body.guarantorName;
    application.guarantorPhone = req.body.guarantorPhone;
    application.guarantorRelationship = req.body.guarantorRelationship;
    if (files.governmentId) application.governmentId = await uploadFile(files.governmentId);
    if (files.utilityBill) application.utilityBill = await uploadFile(files.utilityBill);
    if (files.cacCertificate) application.cacCertificate = await uploadFile(files.cacCertificate);
  }

  application.status = "pending_payment";
  application.submittedAt = new Date();

  // Fetch fee from settings
  const settings = await SiteSetting.findOne();
  let fee = 5000;
  if (settings && settings.vendorRegistration && settings.vendorRegistration.fees) {
     fee = vendorType === "external" ? settings.vendorRegistration.fees.external : settings.vendorRegistration.fees.student;
  } else {
     fee = vendorType === "external" ? 15000 : 5000;
  }
  
  application.registrationFee = {
    amount: fee,
    currency: "NGN",
    status: "pending"
  };

  await application.save();

  // ── Email: notify admin of new vendor application (fire-and-forget) ──
  const adminLink = `${process.env.FRONTEND_URL || 'http://localhost:3001'}/vendors/${application._id}`;
  const isStudent = application.vendorType === 'student';
  const appBodyHtml = `
    <p style="margin:0 0 16px;color:#374151;">A new vendor application has been submitted and is awaiting your review.</p>
    <table style="width:100%;border-collapse:collapse;margin-bottom:20px;">
      <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;width:140px;">Name</td><td style="padding:8px 0;color:#111827;font-weight:600;">${application.fullName}</td></tr>
      <tr style="background:#f9fafb;"><td style="padding:8px 6px;color:#6b7280;font-size:14px;">Email</td><td style="padding:8px 6px;color:#111827;">${application.email || 'Not provided'}</td></tr>
      <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Phone</td><td style="padding:8px 0;color:#111827;">${application.phoneNumber}</td></tr>
      <tr style="background:#f9fafb;"><td style="padding:8px 6px;color:#6b7280;font-size:14px;">Vendor Type</td><td style="padding:8px 6px;color:#111827;">${isStudent ? '🎓 Student' : '🏢 External Business'}</td></tr>
      ${isStudent ? `<tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Matric No.</td><td style="padding:8px 0;color:#111827;">${application.matricNumber || '—'}</td></tr>
      <tr style="background:#f9fafb;"><td style="padding:8px 6px;color:#6b7280;font-size:14px;">Department</td><td style="padding:8px 6px;color:#111827;">${application.department || '—'}</td></tr>
      <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Level</td><td style="padding:8px 0;color:#111827;">${application.level || '—'}</td></tr>` : `<tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Business Name</td><td style="padding:8px 0;color:#111827;">${application.businessName || '—'}</td></tr>
      <tr style="background:#f9fafb;"><td style="padding:8px 6px;color:#6b7280;font-size:14px;">Business Type</td><td style="padding:8px 6px;color:#111827;">${application.businessType || '—'}</td></tr>`}
      <tr style="background:#f9fafb;"><td style="padding:8px 6px;color:#6b7280;font-size:14px;">Reg. Fee</td><td style="padding:8px 6px;color:#111827;">₦${application.registrationFee?.amount?.toLocaleString() || '—'}</td></tr>
    </table>
    <a href="${adminLink}" style="display:inline-block;background:#10b981;color:#ffffff;font-weight:600;padding:12px 24px;border-radius:8px;text-decoration:none;font-size:14px;">Review Application →</a>
  `;
  sendEmail({
    to: process.env.ADMIN_EMAIL,
    subject: `New Vendor Application: ${application.fullName} (${isStudent ? 'Student' : 'External'})`,
    html: buildEmailTemplate({ title: 'New Vendor Application', body: appBodyHtml, preheader: `${application.fullName} has applied to become a vendor on AbuadSupply.` }),
  });

  // --- NEW: Notify the Vendor that their application was received ---
  sendApplicationReceivedEmail(application.email, application.fullName).catch(err => console.error(err));
  
  // ────────────────────────────────────────────────────────────────────────────

  await AuditLog.create({
    action: "vendor_application_submitted",
    entity: "VendorApplication",
    entityId: application._id,
    performedBy: { type: "user", id: userId, name: finalName },
    description: `Vendor application submitted by ${finalName} (${vendorType})`,
  });

  res.status(201).json({
    success: true,
    message: "Application submitted successfully. Please complete payment.",
    vendorId: userId,
    application: {
      _id: application._id,
      status: application.status,
      vendorType: application.vendorType,
      registrationFee: application.registrationFee,
      fullName: application.fullName,
    },
  });
});

// ============= GET APPLICATION STATUS =============
const getApplicationStatus = expressAsyncHandler(async (req, res) => {
  const userId = req.user._id;

  let application = await VendorApplication.findOne({ user: userId }).select("-studentIdCard.url -studentIdCard.publicId");
  if (!application) {
    return res.status(200).json({ success: true, application: null, hasApplied: false });
  }

  res.status(200).json({
    success: true,
    application: {
      _id: application._id,
      status: application.status,
      fullName: application.fullName,
      matricNumber: application.matricNumber,
      department: application.department,
      phoneNumber: application.phoneNumber,
      aiVerification: application.aiVerification,
      registrationFee: application.registrationFee,
      rejectionReason: application.rejectionReason,
      statusHistory: application.statusHistory,
      submittedAt: application.submittedAt,
      reviewedAt: application.reviewedAt,
    },
    hasApplied: true,
  });
});

// ============= INITIATE REGISTRATION PAYMENT =============
const initiatePayment = expressAsyncHandler(async (req, res) => {
  const userId = req.user ? req.user._id : req.params.id;
  
  if (!userId) {
    return res.status(400).json({ error: "User ID is required" });
  }

  const application = await VendorApplication.findOne({
    user: userId,
    status: { $in: ["pending_payment", "under_review", "approved", "submitted"] },
  }).populate("user", "email");

  if (!application) {
    return res.status(400).json({ error: "No active application found" });
  }

  if (!application.user || !application.user.email) {
    return res.status(400).json({ error: "User email not found for Paystack" });
  }

  if (application.registrationFee && application.registrationFee.status === "paid") {
    return res.status(400).json({ error: "Registration fee already paid" });
  }

  // Ensure registrationFee object exists with amount
  if (!application.registrationFee || !application.registrationFee.amount) {
     application.registrationFee = { amount: 25000, currency: 'NGN', status: 'pending' };
     await application.save();
  }

  try {
    const response = await axios.post(
      "https://api.paystack.co/transaction/initialize",
      {
        email: application.user.email,
        amount: application.registrationFee.amount * 100, // to kobo
        metadata: {
          applicationId: application._id.toString(),
          userId: userId.toString(),
          type: "vendor_registration",
        },
        callback_url: `${process.env.FRONTEND_URL || "http://localhost:3000"}/vendor/pay-registration`,
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
          "Content-Type": "application/json",
        },
        timeout: 15000,
      }
    );

    res.status(200).json({
      success: true,
      paymentUrl: response.data.data.authorization_url,
      reference: response.data.data.reference,
    });
  } catch (error) {
    console.error("Payment initiation error:", error.message);
    res.status(500).json({ error: "Failed to initiate payment" });
  }
});

// ============= VERIFY REGISTRATION PAYMENT =============
const verifyPayment = expressAsyncHandler(async (req, res) => {
  const { reference } = req.query;

  if (!reference) {
    return res.status(400).json({ error: "Payment reference is required" });
  }

  try {
    const response = await axios.get(
      `https://api.paystack.co/transaction/verify/${reference}`,
      {
        headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` },
        timeout: 15000,
      }
    );

    const paymentData = response.data.data;
    if (paymentData.status !== "success") {
      return res.status(400).json({ error: "Payment was not successful" });
    }

    const userId = paymentData.metadata?.userId;
    if (!userId) {
      return res.status(400).json({ error: "User ID not found in payment metadata" });
    }

    const application = await VendorApplication.findOne({
      user: userId,
    });

    if (!application) {
      return res.status(404).json({ error: "Application not found" });
    }

    application.registrationFee = {
      amount: paymentData.amount / 100,
      currency: paymentData.currency,
      paystackReference: reference,
      paidAt: new Date(),
      status: "paid",
    };

    application.status = "pending_verification";

    application.statusHistory.push({
      status: "pending_verification",
      changedBy: userId,
      changedByModel: "User",
      note: "Registration fee paid successfully",
    });

    await application.save();

    // Create audit log
    await AuditLog.create({
      action: "vendor_registration_fee_paid",
      entity: "VendorApplication",
      entityId: application._id,
      performedBy: { type: "user", id: userId },
      description: `Registration fee of ₦${paymentData.amount / 100} paid via Paystack`,
    });

    res.status(200).json({
      success: true,
      message: "Payment verified successfully. Your application is pending admin review.",
      application: {
        _id: application._id,
        status: application.status,
        registrationFee: application.registrationFee,
      },
    });
  } catch (error) {
    console.error("Payment verification error:", error.message);
    res.status(500).json({ error: "Failed to verify payment" });
  }
});

// ============= ADMIN: GET ALL APPLICATIONS =============
const adminGetApplications = expressAsyncHandler(async (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;

  const query = {};
  if (status) query.status = status;

  const total = await VendorApplication.countDocuments(query);
  const applications = await VendorApplication.find(query)
    .populate("user", "name email avatar")
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(parseInt(limit))
    .select("-studentIdCard.publicId");
  res.status(200).json({
    success: true,
    applications,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / limit),
    },
  });
});

// ============= ADMIN: GET APPLICATION BY ID =============
const adminGetApplicationById = expressAsyncHandler(async (req, res) => {
  const application = await VendorApplication.findById(req.params.id)
    .populate("user", "name email avatar phoneNumber")
    .populate("reviewedBy", "name email");

  if (!application) {
    return res.status(404).json({ error: "Application not found" });
  }

  // Generate signed URL for secure ID access
  const signedUrl = aiVerificationService.generateSignedUrl(application.studentIdCard.url, 5);
  const appWithSecureId = application.toObject();
  appWithSecureId.studentIdCard.signedUrl = signedUrl.url;
  appWithSecureId.studentIdCard.expiresAt = new Date(signedUrl.expires);

  res.status(200).json({ success: true, application: appWithSecureId });
});

// ============= ADMIN: APPROVE APPLICATION =============
const adminApproveApplication = expressAsyncHandler(async (req, res) => {
  const application = await VendorApplication.findById(req.params.id).populate("user");
  if (!application) {
    return res.status(404).json({ error: "Application not found" });
  }

  if (application.status === "approved") {
    return res.status(400).json({ error: `Application is already approved` });
  }

  if (application.registrationFee.status !== "paid") {
    return res.status(400).json({ error: "Registration fee not yet paid" });
  }

  // Fetch the user to get their clerkUserId and password (for migration safety)
  const user = await User.findById(application.user._id).select("+password");

  // Create vendor account
  const vendor = await Vendor.create({
    clerkUserId: user.clerkUserId,
    vendorType: application.vendorType,
    name: application.businessName || application.fullName,
    email: application.user.email,
    phoneNumber: application.phoneNumber,
    matricNumber: application.matricNumber,
    department: application.department,
    level: application.level,
    faculty: application.faculty,
    businessName: application.businessName,
    businessType: application.businessType,
    cacNumber: application.cacNumber,
    socialMediaUrl: application.socialMediaUrl,
    studentIdCard: application.studentIdCard,
    selfieHoldingId: application.selfieHoldingId,
    governmentId: application.governmentId,
    utilityBill: application.utilityBill,
    cacCertificate: application.cacCertificate,
    guarantorName: application.guarantorName,
    guarantorPhone: application.guarantorPhone,
    guarantorRelationship: application.guarantorRelationship,
    status: "approved",
    registrationFeePaid: true,
    isVerified: true,
  });

  // Copy the hashed password directly to avoid double-hashing (migration safety)
  if (user.password) {
    await Vendor.updateOne({ _id: vendor._id }, { $set: { password: user.password } });
  }

  // Update application
  application.status = "approved";
  application.reviewedBy = req.admin._id;
  application.reviewedAt = new Date();
  application.statusHistory.push({
    status: "approved",
    changedBy: req.admin._id,
    changedByModel: "Admin",
    note: req.body.note || "Application approved manually",
  });
  await application.save();

  // Update user role
  await User.findByIdAndUpdate(application.user._id, { role: "vendor" });

  // ── Referral reward: if this user was referred, credit the referrer ──
  await rewardVendorConversion(application.user._id);


  await AuditLog.create({
    action: "vendor_application_approved",
    entity: "VendorApplication",
    entityId: application._id,
    performedBy: { type: "admin", id: req.admin._id, email: req.admin.email },
    description: `Vendor application approved for ${application.fullName}`,
    changes: { after: { vendorId: vendor._id } },
  });

  // --- NEW: Send Vendor Approved Email ---
  sendVendorApprovedEmail(vendor.email, vendor.name).catch(err => console.error(err));

  res.status(200).json({
    success: true,
    message: "Vendor application approved successfully",
    vendor: {
      _id: vendor._id,
      name: vendor.name,
      email: vendor.email,
      status: vendor.status,
    },
  });
});

// ============= ADMIN: REJECT APPLICATION =============
const adminRejectApplication = expressAsyncHandler(async (req, res) => {
  const { reason } = req.body;
  if (!reason) {
    return res.status(400).json({ error: "Rejection reason is required" });
  }

  const application = await VendorApplication.findById(req.params.id);
  if (!application) {
    return res.status(404).json({ error: "Application not found" });
  }

  application.status = "rejected";
  application.rejectionReason = reason;
  application.reviewedBy = req.admin._id;
  application.reviewedAt = new Date();
  application.statusHistory.push({
    status: "rejected",
    changedBy: req.admin._id,
    changedByModel: "Admin",
    note: reason,
  });
  await application.save();

  // Audit log
  await AuditLog.create({
    action: "vendor_application_rejected",
    entity: "VendorApplication",
    entityId: application._id,
    performedBy: { type: "admin", id: req.admin._id },
    description: `Vendor application rejected for ${application.fullName}. Reason: ${reason}`,
    changes: { after: { rejectionReason: reason } },
  });

  res.status(200).json({
    success: true,
    message: "Application rejected",
  });
});

// ============= ADMIN: VIEW STUDENT ID SECURELY =============
const adminViewStudentId = expressAsyncHandler(async (req, res) => {
  const application = await VendorApplication.findById(req.params.id);
  if (!application) {
    return res.status(404).json({ error: "Application not found" });
  }

  const filePath = path.join(__dirname, "..", application.studentIdCard.url);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: "ID card file not found" });
  }

  // Audit log
  await AuditLog.create({
    action: "student_id_viewed",
    entity: "VendorApplication",
    entityId: application._id,
    performedBy: { type: "admin", id: req.admin._id },
    description: "Admin viewed student ID card",
  });

  res.sendFile(filePath);
});

const adminNeedsMoreInfo = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;
  const { reason } = req.body;

  const application = await VendorApplication.findById(id).populate("user", "name email");
  if (!application) {
    return res.status(404).json({ error: "Application not found" });
  }

  application.status = "needs_more_info";
  application.adminNotes = reason || "Please provide more information to process your application.";
  await application.save();

  await AuditLog.create({
    action: "vendor_application_needs_info",
    entity: "VendorApplication",
    entityId: application._id,
    performedBy: { type: "admin", id: req.admin._id, name: req.admin.name },
    description: `Requested more info from ${application.fullName}`,
  });

  res.json({
    success: true,
    message: "Status updated to Needs More Information",
  });
});



// ============= ADMIN: DELETE APPLICATION =============
const adminDeleteApplication = expressAsyncHandler(async (req, res) => {
  const application = await VendorApplication.findByIdAndDelete(req.params.id);
  if (!application) {
    return res.status(404).json({ error: "Application not found" });
  }

  res.status(200).json({ success: true, message: "Application deleted successfully", applicationId: req.params.id });
});

module.exports = {
  adminDeleteApplication,
  submitApplication,
  getApplicationStatus,
  initiatePayment,
  verifyPayment,
  adminGetApplications,
  adminGetApplicationById,
  adminApproveApplication,
  adminRejectApplication,
  adminNeedsMoreInfo,
  adminViewStudentId,
};

`


# FILE: controllers\vendorController.js

`javascript
const { Readable } = require("stream");
const validator = require("validator");
const expressAsyncHandler = require("express-async-handler");
const Vendor = require("../models/vendorModel");
const createVendorToken = require("../utils/vendorToken");
const cloudinary = require("../utils/cloudinary");
const crypto = require("crypto");
const sendEmail = require("../utils/sendMail");
const Product = require("../models/productModel");
const Notification = require("../models/notificationModel");
const VendorNotification = require("../models/vendorNotificationModel"); 
const SubscriptionService = require("../services/subscriptionService");
const Order = require("../models/orderModel");
const axios = require("axios");
const mongoose = require('mongoose');
const { AUTH_MESSAGES } = require("../utils/errorMessages");



// Log in a vendor
const loginVendor = expressAsyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "All fields must be filled" });
  }
  try {
    const vendor = await Vendor.findOne({ email }).select("+password");
    if (!vendor) {
      return res.status(401).json({ error: AUTH_MESSAGES.INVALID_CREDENTIALS });
    }

    const isMatch = await require("bcryptjs").compare(password, vendor.password);
    
    if (!isMatch) {
      return res.status(401).json({ error: AUTH_MESSAGES.INVALID_CREDENTIALS });
    }

    if (vendor.isBlocked) {
      return res.status(403).json({ error: "Your account has been deactivated. Please contact support." });
    }
  
    createVendorToken(res, vendor._id);
     return res.status(200).json({
        success: true,
        message: "Vendor logged in successfully!",
        vendor: {
         _id: vendor._id,
        name: vendor.name,
        email: vendor.email,
        avatar: vendor.avatar,
        description: vendor.description || "",
        address: vendor.address || "",
        phoneNumber: vendor.phoneNumber || "",
        zipCode: vendor.zipCode || "",
        vendorBankInfo: vendor.vendorBankInfo || null,
      },
    });  
  } catch (error) {
    console.error("Vendor login error:", error);
    res.status(500).json({ error: "Login failed. Please try again." });
  }
});

// Forgot Vendor Password
const forgotVendorPassword = expressAsyncHandler(async (req, res) => {
  const { email } = req.body;
  const vendor = await Vendor.findOne({ email });
  if (!vendor) {
    return res.status(404).json({ error: "Vendor not found" });
  }

  const resetToken = crypto.randomBytes(20).toString("hex");
  vendor.resetPasswordToken = crypto.createHash("sha256").update(resetToken).digest("hex");
  vendor.resetPasswordExpire = Date.now() + 15 * 60 * 1000; // 15 mins
  await vendor.save();

  const resetUrl = `http://localhost:3000/vendor/reset-password/${resetToken}`;
  const message = `You requested a password reset. Click to reset: ${resetUrl}`;

  await sendEmail({
    to: vendor.email,
    subject: "Vendor Password Reset",
    text: message,
  });

  res.status(200).json({ message: "Vendor password reset email sent" });
});

// Reset Vendor Password
const resetVendorPassword = expressAsyncHandler(async (req, res) => {
  const hashedToken = crypto.createHash("sha256").update(req.body.token).digest("hex");

  const vendor = await Vendor.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpire: { $gt: Date.now() },
  });

  if (!vendor) {
    return res.status(400).json({ message: "Invalid or expired token" });
  }

  vendor.password = req.body.newPassword;
  vendor.resetPasswordToken = undefined;
  vendor.resetPasswordExpire = undefined;

  await vendor.save();

  res.status(200).json({ message: "Password reset successfully" });
});

// Log out a vendor
const logoutVendor = expressAsyncHandler(async (req, res) => {
  res.cookie("vendor_token", null, {
    httpOnly: true,
    expires: new Date(0),
  });
  res.status(200).json({ message: "Logged out successfully" });
});


// Get all vendors
const getAllVendors = expressAsyncHandler(async (req, res) => {
  try {
    const vendors = await Vendor.find().select("-password").lean();

    // Get product stats per vendor
    const stats = await Product.aggregate([
      { $group: {
          _id: "$vendorId",
          productCount: { $sum: 1 },
          totalReviews: { $sum: { $size: "$reviews" } },
          avgRating: { $avg: "$reviews.rating" }
        }
      }
    ]);
    const statsMap = new Map(stats.map(s => [s._id.toString(), s]));

    // Get order stats per vendor
    const orderStats = await Order.aggregate([
      { $match: { vendorId: { $exists: true, $ne: null }, status: { $nin: ["cancelled", "failed", "refunded", "returned"] } } },
      { $group: {
          _id: "$vendorId",
          totalOrders: { $sum: 1 },
          totalSales: { $sum: "$totalPrice" }
        }
      }
    ]);
    const orderStatsMap = new Map(orderStats.map(o => [o._id.toString(), o]));

    const vendorsWithStats = vendors.map(v => ({
      ...v,
      productCount: statsMap.get(v._id.toString())?.productCount || 0,
      totalReviews: statsMap.get(v._id.toString())?.totalReviews || 0,
      rating: statsMap.get(v._id.toString())?.avgRating || 0,
      totalOrders: orderStatsMap.get(v._id.toString())?.totalOrders || 0,
      totalSales: orderStatsMap.get(v._id.toString())?.totalSales || 0,
    }));

    res.status(200).json({ success: true, vendors: vendorsWithStats });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get vendor profile information (Public View)
const getVendorInfo = expressAsyncHandler(async (req, res) => {
  try {
    const vendor = await Vendor.findById(req.params.id).select("-password").lean();
    if (!vendor) {
      throw new Error("Invalid vendor ID");
    }

    // Compute stats for this vendor
    const [stats] = await Product.aggregate([
      { $match: { vendorId: new mongoose.Types.ObjectId(req.params.id) } },
      { $unwind: { path: "$reviews", preserveNullAndEmptyArrays: false } },
      {
        $group: {
          _id: null,
          averageRating: { $avg: "$reviews.rating" },
          totalReviews: { $sum: 1 },
          productCount: { $addToSet: "$_id" }
        }
      },
      {
        $project: {
          averageRating: { $round: ["$averageRating", 1] },
          totalReviews: 1,
          productCount: { $size: "$productCount" }
        }
      }
    ]);

    // Format joinedDate
    const joinedDateObj = new Date(vendor.createdAt);
    const joinedDate = joinedDateObj.toLocaleDateString("en-US", { month: "short", year: "numeric" });

    res.status(200).json({
      success: true,
      vendor: {
        ...vendor,
        rating: stats?.averageRating || 0,
        totalReviews: stats?.totalReviews || 0,
        productCount: stats?.productCount || 0,
        followerCount: 0, // Mock for now until followers feature exists
        joinedDate,
      }
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});


// Get Admin Profile
const getVendorProfile = expressAsyncHandler(async (req, res) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.set('Pragma', 'no-cache');
  res.set('Expires', '0');

  const vendor = await Vendor.findById(req.vendor._id).select("-password").lean(); 
  if (vendor) {
    const subscriptionInfo = await SubscriptionService.getVendorDashboardDetails(req.vendor._id);
    res.status(200).json({ 
      success: true, 
      vendor: {
        ...vendor,
        subscriptionDetails: subscriptionInfo
      }
    });
  } else {
    return res.status(404).json({ message: "Vendor not found" });
  }
});
// Update vendor profile
const updateVendorProfile = expressAsyncHandler(async (req, res) => {
  try {
    // SECURITY: Use authenticated vendor's ID only — never trust req.body.id
    const vendorId = req.vendor?._id;
    if (!vendorId) {
      return res.status(401).json({ message: "Authentication required" });
    }
    const vendor = await Vendor.findById(vendorId); 
    if (!vendor) {
      return res.status(404).json({ message: "vendor not found" });
    }
    // Update vendor fields with provided data or retain existing values
    vendor.name = req.body.name || vendor.name;
    vendor.description = req.body.description || vendor.description;
    vendor.address = req.body.address || vendor.address;  
    vendor.phoneNumber = req.body.phoneNumber || vendor.phoneNumber;
    vendor.zipCode = req.body.zipCode || vendor.zipCode;
    vendor.email = req.body.email || vendor.email;
    if (req.body.storeNameColor) {
      vendor.storeNameColor = req.body.storeNameColor;
    }

    await vendor.save();


    res.status(200).json({
      success: true,
      vendor,
      message: "vendor profile updated successfully!",
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update vendor avatar
const updateVendorAvatar = expressAsyncHandler(async (req, res) => {
  try {
    const vendor = await Vendor.findById(req.params.id);
    if (!vendor) {
      return res.status(404).json({ error: "Vendor not found" });
    }

    if (req.file) {
      // Delete existing avatar from Cloudinary
      if (vendor.avatar?.public_id) {
        await cloudinary.uploader.destroy(vendor.avatar.public_id);
      }

      // Upload new avatar to Cloudinary
      const uploadPromise = new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          { folder: "avatars", width: 150 },
          (error, result) => {
            if (error) reject(error);
            else resolve(result);
          }
        );
        stream.end(req.file.buffer);
      });
      const result = await uploadPromise;

      vendor.avatar = {
        public_id: result.public_id,
        url: result.secure_url,
      };
    }

    await vendor.save();

    res.status(200).json({
      success: true,
      vendor,
      message: "Avatar updated successfully",
    });
  } catch (error) {
    console.error("Error updating vendor avatar:", error);
    res.status(500).json({ error: error.message });
  }
});

// Update vendor banner
const updateVendorBanner = expressAsyncHandler(async (req, res) => {
  try {
    const vendor = await Vendor.findById(req.params.id);
    if (!vendor) {
      return res.status(404).json({ error: "Vendor not found" });
    }

    if (req.file) {
      // Delete existing banner from Cloudinary
      if (vendor.banner?.public_id) {
        await cloudinary.uploader.destroy(vendor.banner.public_id);
      }

      // Upload new banner to Cloudinary
      const uploadPromise = new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          { folder: "banners", width: 1200 },
          (error, result) => {
            if (error) reject(error);
            else resolve(result);
          }
        );
        stream.end(req.file.buffer);
      });
      const result = await uploadPromise;

      vendor.banner = {
        public_id: result.public_id,
        url: result.secure_url,
      };
    }

    await vendor.save();

    res.status(200).json({
      success: true,
      vendor,
      message: "Banner updated successfully"
    });
  } catch (error) {
    console.error("Error updating vendor banner:", error);
    res.status(500).json({ error: error.message });
  }
});

// Combined function to get product count and average rating for a vendor
const getVendorStatistics = expressAsyncHandler(async (req, res) => {
  try {
    const vendorId = req.params.id;

    // Use aggregation to compute product count, total reviews, and average rating in one go
    const [stats] = await Product.aggregate([
      { $match: { vendorId: new mongoose.Types.ObjectId(vendorId) } },
      { $unwind: { path: "$reviews", preserveNullAndEmptyArrays: false } },
      {
        $group: {
          _id: null,
          averageRating: { $avg: "$reviews.rating" },
          totalReviews: { $sum: 1 },
          productCount: { $addToSet: "$_id" }
        }
      },
      {
        $project: {
          averageRating: { $round: ["$averageRating", 1] },
          totalReviews: 1,
          productCount: { $size: "$productCount" }
        }
      }
    ]);

    res.status(200).json({
      success: true,
      productCount: stats?.productCount || 0,
      averageRating: stats?.averageRating || 0,
      reviewCount: stats?.totalReviews || 0,
    });
  } catch (error) {
    console.error("Error in vendor statistics:", error);
    res.status(500).json({ error: error.message });
  }
});

//create & update bank info
const createOrUpdateBankInfo = expressAsyncHandler(async (req, res) => {

  try {
    const { vendorId } = req.params;
    const { accountHolderName, bankName, bankAccountNumber, iban } = req.body;

    const vendor = await Vendor.findById(vendorId);
    if (!vendor) return res.status(404).json({ message: "Vendor not found." });

    const { createTransferRecipient } = require('../utils/paystack');
    
    // Convert generic bank name to Paystack bank_code if needed.
    // For now, assuming bankName comes as bank_code from frontend, or we just pass it to paystack.
    // If not, we might need a bank resolution step. Assuming it's already a code or paystack handles it if name is exact.
    // The spec says: we pass the fields directly.
    let recipientCode = vendor.vendorBankInfo?.recipientCode || null;
    
    try {
      const recipient = await createTransferRecipient({
        name: accountHolderName,
        account_number: bankAccountNumber,
        bank_code: bankName, // We expect frontend to pass the 3-digit bank code here
      });
      recipientCode = recipient.recipient_code;
    } catch (paystackError) {
      console.error("Paystack recipient error:", paystackError.message);
      // We'll still save the details even if paystack fails, but warn the user.
      // But actually, it's safer to fail the update if recipient creation fails.
      return res.status(400).json({ message: "Failed to verify bank details with Paystack", error: paystackError.message });
    }

    vendor.vendorBankInfo = { 
      accountHolderName, 
      bankName, 
      bankAccountNumber, 
      iban,
      recipientCode 
    };
    vendor.bankDetailsLastUpdatedAt = new Date();
    await vendor.save();

    res.status(200).json(vendor);
  } catch (error) {
    res.status(500).json({ message: "Internal Server Error.", error });
  }
});

// Get all notifications for a vendor
const getVendorNotifications = expressAsyncHandler(async (req, res) => {
  const vendorId = req.vendor?._id || req.query.vendorId;
  if (!vendorId) {
    return res.status(400).json({ message: "Vendor ID required" });
  }

  const notifications = await VendorNotification.find({ vendor: vendorId }).sort({ createdAt: -1 });
  res.status(200).json({ notifications });
});

// Get unread count for vendor
const getVendorNotificationCount = expressAsyncHandler(async (req, res) => {
  const vendorId = req.vendor?._id || req.query.vendorId;

  if (!vendorId) {
    return res.status(400).json({ message: "Vendor ID required" });
  }

  const count = await VendorNotification.countDocuments({ vendor: vendorId, isRead: false });
  res.status(200).json({ count });
});

// Mark a vendor notification as read
const markVendorNotificationAsRead = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;

  await VendorNotification.findByIdAndUpdate(id, { isRead: true });
  res.status(200).json({ message: "Vendor notification marked as read" });
});

// Delete a vendor notification
const deleteVendorNotification = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;

  const deleted = await VendorNotification.findByIdAndDelete(id);
  if (!deleted) {
    return res.status(404).json({ message: "Notification not found" });
  }

  res.status(200).json({ message: "Notification deleted successfully" });
});


module.exports = {
  getAllVendors,
  getVendorInfo,
  getVendorProfile,
  updateVendorProfile,
  updateVendorAvatar,
  updateVendorBanner,
  getVendorStatistics,
  createOrUpdateBankInfo,
  getVendorNotifications,
  getVendorNotificationCount,
  markVendorNotificationAsRead,
  deleteVendorNotification,
};

`


# FILE: controllers\walletController.js

`javascript
const expressAsyncHandler = require("express-async-handler");
const { Wallet, Withdrawal } = require("../models/walletModel");
const Vendor = require("../models/vendorModel");
const AuditLog = require("../models/auditLogModel");

// ============= GET VENDOR WALLET =============
const getVendorWallet = expressAsyncHandler(async (req, res) => {
  const vendorId = req.vendor._id;

  let wallet = await Wallet.findOne({ vendor: vendorId });
  if (!wallet) {
    wallet = await Wallet.create({ vendor: vendorId });
  }

  res.status(200).json({
    success: true,
    wallet: {
      _id: wallet._id,
      balance: wallet.balance,
      pendingBalance: wallet.pendingBalance,
      availableBalance: wallet.availableBalance,
      totalEarned: wallet.totalEarned,
      totalWithdrawn: wallet.totalWithdrawn,
      totalCommissionDeducted: wallet.totalCommissionDeducted,
      currency: wallet.currency,
      lastTransactionAt: wallet.lastTransactionAt,
      recentTransactions: wallet.transactions.slice(-10).reverse(),
    },
  });
});

// ============= GET WALLET TRANSACTIONS =============
const getWalletTransactions = expressAsyncHandler(async (req, res) => {
  const vendorId = req.vendor._id;
  const { page = 1, limit = 20, type } = req.query;

  const wallet = await Wallet.findOne({ vendor: vendorId });
  if (!wallet) {
    return res.status(404).json({ success: false, message: "Wallet not found" });
  }

  let transactions = wallet.transactions;
  if (type) {
    transactions = transactions.filter((t) => t.type === type);
  }

  // Sort by newest first
  transactions.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const total = transactions.length;
  const skip = (parseInt(page) - 1) * parseInt(limit);
  const paginated = transactions.slice(skip, skip + parseInt(limit));

  res.status(200).json({
    success: true,
    transactions: paginated,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / limit),
    },
  });
});

// ============= REQUEST WITHDRAWAL =============
const requestWithdrawal = expressAsyncHandler(async (req, res) => {
  const vendorId = req.vendor._id;
  const { amount } = req.body;

  if (!amount || amount <= 0) {
    return res.status(400).json({ error: "Invalid withdrawal amount" });
  }

  const wallet = await Wallet.findOne({ vendor: vendorId });
  if (!wallet) {
    return res.status(404).json({ error: "Wallet not found" });
  }

  // Minimum withdrawal
  const minWithdrawal = 1000; // ₦1,000
  if (amount < minWithdrawal) {
    return res.status(400).json({ error: `Minimum withdrawal amount is ₦${minWithdrawal.toLocaleString()}` });
  }

  if (amount > wallet.availableBalance) {
    return res.status(400).json({ error: "Insufficient available balance" });
  }

  // Check vendor has bank info
  const vendor = await Vendor.findById(vendorId);
  if (!vendor.vendorBankInfo?.bankAccountNumber) {
    return res.status(400).json({ error: "Please set up your bank information before withdrawing" });
  }

  const fee = Math.max(50, amount * 0.01); // 1% fee, min ₦50
  const netAmount = amount - fee;

  const withdrawal = await Withdrawal.create({
    vendor: vendorId,
    amount,
    fee: Math.round(fee),
    netAmount: Math.round(netAmount),
    accountName: vendor.vendorBankInfo.accountHolderName,
    bankName: vendor.vendorBankInfo.bankName,
    accountNumber: vendor.vendorBankInfo.bankAccountNumber,
    status: "pending",
  });

  // Deduct from wallet
  wallet.balance -= amount;
  wallet.pendingBalance += amount;
  wallet.transactions.push({
    type: "withdrawal",
    amount: -amount,
    fee: Math.round(fee),
    netAmount: -Math.round(netAmount),
    reference: withdrawal._id.toString(),
    description: "Withdrawal request",
    status: "pending",
    balance: wallet.balance,
  });
  wallet.lastTransactionAt = new Date();
  await wallet.save();

  // Audit log
  await AuditLog.create({
    action: "withdrawal_requested",
    entity: "Withdrawal",
    entityId: withdrawal._id,
    performedBy: { type: "vendor", id: vendorId, name: vendor.name },
    description: `Withdrawal of ₦${amount} requested`,
  });

  res.status(201).json({
    success: true,
    message: "Withdrawal request submitted successfully",
    withdrawal,
  });
});

// ============= GET VENDOR'S WITHDRAWALS =============
const getWithdrawals = expressAsyncHandler(async (req, res) => {
  const vendorId = req.vendor._id;
  const { status, page = 1, limit = 20 } = req.query;

  const query = { vendor: vendorId };
  if (status) query.status = status;

  const total = await Withdrawal.countDocuments(query);
  const withdrawals = await Withdrawal.find(query)
    .sort({ createdAt: -1 })
    .skip((parseInt(page) - 1) * parseInt(limit))
    .limit(parseInt(limit));

  res.status(200).json({
    success: true,
    withdrawals,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / limit),
    },
  });
});

// ============= ADMIN: GET ALL WITHDRAWALS =============
const adminGetAllWithdrawals = expressAsyncHandler(async (req, res) => {
  const { status, page = 1, limit = 50 } = req.query;

  const query = {};
  if (status) query.status = status;

  const total = await Withdrawal.countDocuments(query);
  const withdrawals = await Withdrawal.find(query)
    .populate("vendor", "name email phoneNumber")
    .sort({ createdAt: -1 })
    .skip((parseInt(page) - 1) * parseInt(limit))
    .limit(parseInt(limit));

  res.status(200).json({
    success: true,
    withdrawals,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / limit),
    },
  });
});

// ============= ADMIN: APPROVE WITHDRAWAL =============
const adminApproveWithdrawal = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;
  const adminId = req.admin._id;

  const withdrawal = await Withdrawal.findById(id).populate("vendor");
  if (!withdrawal) {
    return res.status(404).json({ error: "Withdrawal not found" });
  }

  if (withdrawal.status !== "pending") {
    return res.status(400).json({ error: `Withdrawal is already ${withdrawal.status}` });
  }

  withdrawal.status = "approved";
  withdrawal.processedBy = adminId;
  withdrawal.processedAt = new Date();
  await withdrawal.save();

  // Update wallet: release pending balance to withdrawn
  const wallet = await Wallet.findOne({ vendor: withdrawal.vendor._id });
  if (wallet) {
    wallet.pendingBalance -= withdrawal.amount;
    wallet.totalWithdrawn += withdrawal.netAmount;
    wallet.lastTransactionAt = new Date();
    await wallet.save();
  }

  // Update the transaction in wallet history
  const tx = wallet.transactions.id(withdrawal._id);
  if (tx) {
    tx.status = "completed";
    await wallet.save();
  }

  await AuditLog.create({
    action: "withdrawal_approved",
    entity: "Withdrawal",
    entityId: withdrawal._id,
    performedBy: { type: "admin", id: adminId },
    description: `Withdrawal of ₦${withdrawal.amount} approved`,
  });

  res.status(200).json({
    success: true,
    message: "Withdrawal approved",
    withdrawal,
  });
});

// ============= ADMIN: REJECT WITHDRAWAL =============
const adminRejectWithdrawal = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;
  const { reason } = req.body;
  const adminId = req.admin._id;

  if (!reason) {
    return res.status(400).json({ error: "Rejection reason is required" });
  }

  const withdrawal = await Withdrawal.findById(id).populate("vendor");
  if (!withdrawal) {
    return res.status(404).json({ error: "Withdrawal not found" });
  }

  if (withdrawal.status !== "pending") {
    return res.status(400).json({ error: `Withdrawal is already ${withdrawal.status}` });
  }

  withdrawal.status = "failed";
  withdrawal.adminNote = reason;
  withdrawal.processedBy = adminId;
  withdrawal.processedAt = new Date();
  await withdrawal.save();

  // Restore funds to wallet
  const wallet = await Wallet.findOne({ vendor: withdrawal.vendor._id });
  if (wallet) {
    wallet.balance += withdrawal.amount;
    wallet.pendingBalance -= withdrawal.amount;
    wallet.transactions.push({
      type: "adjustment",
      amount: withdrawal.amount,
      fee: 0,
      netAmount: withdrawal.amount,
      reference: `REJECT-${withdrawal._id}`,
      description: `Withdrawal rejected: ${reason}`,
      status: "completed",
      balance: wallet.balance,
    });
    wallet.lastTransactionAt = new Date();
    await wallet.save();
  }

  await AuditLog.create({
    action: "withdrawal_rejected",
    entity: "Withdrawal",
    entityId: withdrawal._id,
    performedBy: { type: "admin", id: adminId },
    description: `Withdrawal of ₦${withdrawal.amount} rejected. Reason: ${reason}`,
  });

  res.status(200).json({
    success: true,
    message: "Withdrawal rejected and funds returned to vendor wallet",
    withdrawal,
  });
});

module.exports = {
  getVendorWallet,
  getWalletTransactions,
  requestWithdrawal,
  getWithdrawals,
  adminGetAllWithdrawals,
  adminApproveWithdrawal,
  adminRejectWithdrawal,
};

`


# FILE: models\adminModel.js

`javascript
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const validator = require("validator");

const adminSchema = new mongoose.Schema(
  {
    clerkUserId: {
      type: String,
      unique: true,
      sparse: true,
    },
    name: {
      type: String,
      required: [true, "Please enter a name"],
    },
    email: {
      type: String,
      required: [true, "Please enter an email"],
      unique: true,
      validate: [validator.isEmail, "Please enter a valid email"],
    },
    password: {
      type: String,
      required: false, 
      validate: {
        validator: function (value) {
          return !value || value.length >= 6;
        },
        message: "Minimum password length is 6 characters",
      },
    },
    phoneNumber: {
      type: String,
      default: "+46720000000",
    },
    role: {
      type: String,
      enum: ["admin", "superadmin"],
      default: "admin",
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    avatar: {
      public_id: {
        type: String,
        required: false,
      },
      url: {
        type: String,
        required: false,
      },
    },
    resetPasswordToken: String,
    resetPasswordExpire: Date,
  },
  {
    timestamps: true,
  }
);

// Pre-save middleware to hash password if it's modified
adminSchema.pre("save", async function (next) {
  if (!this.isModified("password") || !this.password) {
    return next();
  }

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare entered password with hashed one
adminSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

const Admin = mongoose.model("Admin", adminSchema);
module.exports = Admin;

`


# FILE: models\AdModel.js

`javascript
const mongoose = require("mongoose");

const adPackageSchema = new mongoose.Schema({
  vendor: { type: mongoose.Schema.Types.ObjectId, ref: "Vendor", required: true },
  product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
  package: { type: String, enum: ["bronze", "silver", "gold", "platinum"], required: true },
  badge: { type: String, default: "Sponsored" },
  startDate: { type: Date, default: Date.now },
  expiresAt: { type: Date, required: true },
  status: { type: String, enum: ["active", "expired", "pending_payment", "cancelled"], default: "pending_payment" },
  paystackReference: String,
  amountPaid: { type: Number },
  autoRenew: { type: Boolean, default: false },
  impressions: { type: Number, default: 0 },
  clicks: { type: Number, default: 0 },
  dailyBudget: { type: Number },
  totalBudget: { type: Number },
}, { timestamps: true });

adPackageSchema.index({ vendor: 1, status: 1 });
adPackageSchema.index({ product: 1 });
adPackageSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const Ad = mongoose.model("Ad", adPackageSchema);

// Package pricing configuration
const adPackages = {
  bronze: { label: "Bronze", durationDays: 7, priceKobo: 500000, priority: 1 },
  silver: { label: "Silver", durationDays: 14, priceKobo: 1000000, priority: 2 },
  gold: { label: "Gold", durationDays: 30, priceKobo: 2000000, priority: 3 },
  platinum: { label: "Platinum", durationDays: 60, priceKobo: 5000000, priority: 4 },
};

module.exports = { Ad, adPackages };

`


# FILE: models\auditLogModel.js

`javascript
const mongoose = require("mongoose");

const auditLogSchema = new mongoose.Schema({
  action: { type: String, required: true, index: true },
  entity: { type: String, required: true }, // Product, Order, User, Vendor, etc.
  entityId: { type: mongoose.Schema.Types.ObjectId },
  performedBy: {
    type: { type: String, enum: ["user", "vendor", "admin", "system"] },
    id: { type: mongoose.Schema.Types.ObjectId },
    email: String,
    name: String,
  },
  description: { type: String },
  changes: {
    before: { type: mongoose.Schema.Types.Mixed },
    after: { type: mongoose.Schema.Types.Mixed },
  },
  ip: { type: String },
  userAgent: { type: String },
  status: { type: String, enum: ["success", "failure", "pending"], default: "success" },
  metadata: { type: mongoose.Schema.Types.Mixed },
}, { timestamps: true });

auditLogSchema.index({ entity: 1, entityId: 1 });
auditLogSchema.index({ "performedBy.id": 1, createdAt: -1 });
auditLogSchema.index({ createdAt: -1 });

module.exports = mongoose.model("AuditLog", auditLogSchema);

`


# FILE: models\bidModel.js

`javascript
const mongoose = require("mongoose");

const bidSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true, index: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  amount: { type: Number, required: true },
  maxBid: { type: Number }, // For proxy bidding
  isAutoBid: { type: Boolean, default: false },
  isWinning: { type: Boolean, default: false },
  status: { type: String, enum: ["active", "outbid", "winning", "won", "lost", "cancelled"], default: "active" },
  bidderInfo: {
    name: String,
    email: String,
    rating: Number,
  },
  ip: String,
  userAgent: String,
}, { timestamps: true });

bidSchema.index({ product: 1, amount: -1 });
bidSchema.index({ user: 1, createdAt: -1 });
bidSchema.index({ product: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model("Bid", bidSchema);

`


# FILE: models\brandModel.js

`javascript
const mongoose = require('mongoose');

const brandSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide a brand name'],
      unique: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    logo: {
      type: String,
      require: false
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

const Brand = mongoose.model('Brand', brandSchema);

module.exports = Brand;

`


# FILE: models\categoryModel.js

`javascript
const mongoose = require("mongoose");

const categorySchema = new mongoose.Schema({
  name: { type: String, required: true },
  slug: { type: String, unique: true },
  description: { type: String },
  image: { url: String, publicId: String },
  icon: { type: String },
  isActive: { type: Boolean, default: true },
  isFeatured: { type: Boolean, default: false },
  sortOrder: { type: Number, default: 0 },
  parent: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Category",
    default: null,
  },
  ancestors: [{
    _id: { type: mongoose.Schema.Types.ObjectId, ref: "Category" },
    name: String,
    slug: String,
  }],
  level: { type: Number, default: 0 },
  path: { type: String }, // slug path e.g. "electronics/computers/laptops"
  productCount: { type: Number, default: 0 },
  seo: {
    metaTitle: String,
    metaDescription: String,
    metaKeywords: [String],
  },
  attributes: [{
    name: { type: String },
    type: { type: String, enum: ["text", "number", "boolean", "select", "multi_select", "color"] },
    required: { type: Boolean, default: false },
    options: [String],
    filterable: { type: Boolean, default: true },
    searchable: { type: Boolean, default: true },
  }],
  taxSettings: {
    taxClass: String,
    taxRate: { type: Number, default: 0 },
    isTaxable: { type: Boolean, default: false },
  },
  shippingSettings: {
    requiresShipping: { type: Boolean, default: true },
    weightUnit: { type: String, enum: ["g", "kg", "lb"], default: "g" },
    flatRate: Number,
    freeShipping: { type: Boolean, default: false },
  },
}, { timestamps: true });

categorySchema.index({ slug: 1 });
categorySchema.index({ parent: 1, sortOrder: 1 });
categorySchema.index({ path: 1 });
categorySchema.index({ level: 1 });

categorySchema.pre("save", async function (next) {
  if (!this.slug && this.name) {
    const slugify = require("slugify");
    this.slug = slugify(this.name, { lower: true, strict: true });

    // Ensure unique slug
    let existing = await this.constructor.findOne({ slug: this.slug, _id: { $ne: this._id } });
    let counter = 1;
    while (existing) {
      this.slug = `${slugify(this.name, { lower: true, strict: true })}-${counter}`;
      existing = await this.constructor.findOne({ slug: this.slug, _id: { $ne: this._id } });
      counter++;
    }
  }

  // Set path from ancestors
  if (this.ancestors && this.ancestors.length > 0) {
    this.path = [...this.ancestors.map(a => a.slug), this.slug].join("/");
  } else {
    this.path = this.slug;
  }

  // Set level from ancestors
  this.level = this.ancestors ? this.ancestors.length : 0;

  next();
});

module.exports = mongoose.model("Category", categorySchema);

`


# FILE: models\collectionModel.js

`javascript
const mongoose = require("mongoose");

const collectionSchema = new mongoose.Schema({
  name: { type: String, required: true },
  slug: { type: String, unique: true },
  description: { type: String },
  image: { url: String, publicId: String },
  banner: { url: String, publicId: String },
  type: {
    type: String,
    enum: ["manual", "automated", "smart"],
    default: "manual",
  },
  rules: [{
    field: { type: String },
    operator: { type: String, enum: ["equals", "contains", "greater_than", "less_than", "starts_with"] },
    value: mongoose.Schema.Types.Mixed,
  }],
  products: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }],
  isActive: { type: Boolean, default: true },
  isFeatured: { type: Boolean, default: false },
  sortOrder: { type: Number, default: 0 },
  seo: {
    title: String,
    description: String,
    keywords: [String],
  },
  vendor: { type: mongoose.Schema.Types.ObjectId, ref: "Vendor" },
  startDate: Date,
  endDate: Date,
}, { timestamps: true });

collectionSchema.index({ slug: 1 });
collectionSchema.index({ isActive: 1, isFeatured: 1, sortOrder: -1 });
collectionSchema.index({ vendor: 1 });

module.exports = mongoose.model("Collection", collectionSchema);

`


# FILE: models\conversationModel.js

`javascript
const mongoose = require("mongoose");

const ConversationSchema = new mongoose.Schema(
  {
    groupTitle: {
      type: String,
    },

    // ── Legacy field kept for vendor-portal compatibility ──────────────────
    // Stored as plain sorted string IDs. Vendor portal reads this; don't remove.
    members: {
      type: Array,
    },

    // ── Typed participants (used by admin-side logic) ──────────────────────
    // Each entry carries the ObjectId AND the collection it belongs to so that
    // manual lookup (or future populate with refPath) works correctly.
    participants: [
      {
        participantId: {
          type: mongoose.Schema.Types.ObjectId,
          required: true,
        },
        participantType: {
          type: String,
          enum: ["Vendor", "Admin", "User"],
          required: true,
        },
        _id: false, // no sub-document _id noise
      },
    ],

    lastMessage: {
      type: String,
    },
    lastMessageId: {
      type: String,
    },

    // ── Per-user unread counts ─────────────────────────────────────────────
    // Key = userId string, value = number of unread messages for that user.
    unreadCounts: {
      type: Map,
      of: Number,
      default: {},
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Conversation", ConversationSchema);

`


# FILE: models\couponCodeModel.js

`javascript
//couponCodeModel.js
const mongoose = require("mongoose");

const couponCodeSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, "Please enter your coupon code name!"],
        unique: true,
        trim: true,
    },
    value: {
        type: Number,
        required: true,
        min: [0, "Value must be a positive number"],
    },
    type: {
        type: String,  
        required: true,
    },
    validityStart: {
        type: Date,
        required: true,
    },
    validityEnd: {
        type: Date,
        required: true,
    },
    status: {
        type: String,  
        required: true,
    },
    vendorId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Vendor',
        required: true,
    },
    selectedProducts: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Product",
        },
    ],
    createdAt: {
        type: Date,
        default: Date.now(),
    },
});

module.exports = mongoose.model("CouponCode", couponCodeSchema);

`


# FILE: models\customerWalletModel.js

`javascript
const mongoose = require('mongoose');

const customerWalletTransactionSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['credit', 'debit'],
    required: true,
  },
  source: {
    type: String,
    enum: ['refund', 'cashback', 'gift_card', 'promo_credit', 'referral_bonus', 'loyalty_reward', 'checkout_payment', 'manual_adjustment'],
    required: true,
  },
  amount: { type: Number, required: true },
  description: { type: String },
  relatedOrderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
  relatedReturnId: { type: mongoose.Schema.Types.ObjectId, ref: 'Return' },
  relatedDisputeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Dispute' },
  reference: { type: String },
  balance: { type: Number }, // balance after this transaction
  status: { type: String, enum: ['pending', 'completed', 'failed'], default: 'completed' },
  createdAt: { type: Date, default: Date.now },
});

const customerWalletSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
  balance: { type: Number, default: 0 },
  pendingBalance: { type: Number, default: 0 },
  totalCredited: { type: Number, default: 0 },
  totalDebited: { type: Number, default: 0 },
  currency: { type: String, default: 'NGN' },
  isActive: { type: Boolean, default: true },
  lastTransactionAt: { type: Date },
  transactions: [customerWalletTransactionSchema],
}, { timestamps: true });

module.exports = mongoose.model('CustomerWallet', customerWalletSchema);

`


# FILE: models\deliveryPersonModel.js

`javascript
const mongoose = require('mongoose');

const deliveryPersonSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please add a name'],
    },
    email: {
      type: String,
      required: [true, 'Please add an email'],
      unique: true,
      match: [
        /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
        'Please add a valid email',
      ],
    },
    phoneNumber: {
      type: String,
      required: [true, 'Please add a phone number'],
    },
    vehicleType: {
      type: String,
      enum: ['Bike', 'Car', 'Van', 'Truck', 'Other'],
      required: [true, 'Please specify a vehicle type'],
    },
    licensePlate: {
      type: String,
    },
    status: {
      type: String,
      enum: ['Active', 'Inactive'],
      default: 'Active',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('DeliveryPerson', deliveryPersonSchema);

`


# FILE: models\disputeModel.js

`javascript
const mongoose = require('mongoose');

const disputeMessageSchema = new mongoose.Schema({
  senderId: { type: mongoose.Schema.Types.ObjectId, required: true },
  senderModel: { type: String, enum: ['User', 'Vendor', 'Admin'], required: true },
  senderName: String,
  message: { type: String, required: true, trim: true },
  attachments: [{ url: String, public_id: String }],
  createdAt: { type: Date, default: Date.now },
});

const disputeSchema = new mongoose.Schema({
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
  subOrderVendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor' },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', required: true, index: true },
  reason: {
    type: String,
    required: true,
    enum: ['item_not_received', 'item_not_as_described', 'defective_item', 'wrong_item', 'seller_fraud', 'payment_issue', 'other'],
  },
  description: { type: String, required: true, trim: true },
  evidence: [{ url: String, public_id: String, uploadedAt: { type: Date, default: Date.now } }],
  claimAmount: { type: Number },
  status: {
    type: String,
    enum: ['open', 'vendor_response_pending', 'under_review', 'resolved_customer', 'resolved_vendor', 'escalated', 'closed'],
    default: 'open',
    index: true,
  },
  messages: [disputeMessageSchema],
  vendorEvidence: [{ url: String, public_id: String }],
  vendorResponse: { type: String },
  adminDecision: {
    decision: { type: String, enum: ['favor_customer', 'favor_vendor', 'split', 'no_action', null], default: null },
    reasoning: String,
    refundAmount: Number,
    decidedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
    decidedAt: Date,
  },
  isFraudFlagged: { type: Boolean, default: false },
  fraudReason: String,
  resolvedAt: Date,
  escalatedAt: Date,
  deadlineAt: Date,
}, { timestamps: true });

disputeSchema.index({ status: 1, createdAt: -1 });
disputeSchema.index({ orderId: 1, customerId: 1 });

module.exports = mongoose.model('Dispute', disputeSchema);

`


# FILE: models\inventoryModel.js

`javascript
const mongoose = require("mongoose");

const inventoryMovementSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
  variant: { type: mongoose.Schema.Types.ObjectId, ref: "ProductVariant" },
  warehouse: { type: mongoose.Schema.Types.ObjectId, ref: "Warehouse", required: true },
  type: {
    type: String,
    enum: ["incoming", "outgoing", "transfer", "adjustment", "return", "reservation"],
    required: true,
  },
  quantity: { type: Number, required: true },
  previousStock: { type: Number },
  newStock: { type: Number },
  reference: { type: String }, // Order ID, Purchase Order, etc.
  reason: { type: String },
  performedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Vendor" },
  notes: String,
}, { timestamps: true });

inventoryMovementSchema.index({ product: 1, createdAt: -1 });
inventoryMovementSchema.index({ warehouse: 1 });
inventoryMovementSchema.index({ type: 1 });

const inventorySchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
  variant: { type: mongoose.Schema.Types.ObjectId, ref: "ProductVariant" },
  warehouse: { type: mongoose.Schema.Types.ObjectId, ref: "Warehouse", required: true },
  quantity: { type: Number, required: true, default: 0 },
  reservedQuantity: { type: Number, default: 0 },
  availableQuantity: { type: Number, default: 0 },
  lowStockThreshold: { type: Number, default: 10 },
  status: {
    type: String,
    enum: ["in_stock", "low_stock", "out_of_stock", "backorder", "discontinued"],
    default: "out_of_stock",
  },
  allowBackorder: { type: Boolean, default: false },
  allowPreorder: { type: Boolean, default: false },
  preorderDate: Date,
  location: { aisle: String, shelf: String, bin: String },
}, { timestamps: true });

inventorySchema.index({ product: 1, warehouse: 1 }, { unique: true });
inventorySchema.index({ variant: 1, warehouse: 1 });
inventorySchema.index({ status: 1 });
inventorySchema.index({ quantity: 1 });

// Virtual: available = quantity - reserved
inventorySchema.virtual("available").get(function () {
  return this.quantity - this.reservedQuantity;
});

inventorySchema.set("toJSON", { virtuals: true });
inventorySchema.set("toObject", { virtuals: true });

// Pre-save: auto-update available and status
inventorySchema.pre("save", function (next) {
  this.availableQuantity = this.quantity - this.reservedQuantity;
  if (this.quantity <= 0) {
    this.status = "out_of_stock";
  } else if (this.quantity <= this.lowStockThreshold) {
    this.status = "low_stock";
  } else {
    this.status = "in_stock";
  }
  next();
});

const Inventory = mongoose.model("Inventory", inventorySchema);
const InventoryMovement = mongoose.model("InventoryMovement", inventoryMovementSchema);

module.exports = { Inventory, InventoryMovement };

`


# FILE: models\jobApplicationModel.js

`javascript
const mongoose = require('mongoose');

const jobApplicationSchema = new mongoose.Schema(
  {
    jobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: true,
    },
    // Reference to registered user (login required to apply)
    applicantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    // Snapshot of user info at time of application (for admin readability)
    applicantName: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      default: '',
    },
    // Cloudinary URL for the uploaded CV/Resume
    resumeUrl: {
      type: String,
      default: null,
    },
    // Optional cover note / short answer
    coverNote: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['submitted', 'reviewing', 'shortlisted', 'rejected'],
      default: 'submitted',
    },
  },
  { timestamps: true }
);

// Prevent duplicate applications: one user per job
jobApplicationSchema.index({ jobId: 1, applicantId: 1 }, { unique: true });

module.exports = mongoose.model('JobApplication', jobApplicationSchema);

`


# FILE: models\jobModel.js

`javascript
const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
    },
    requirements: {
      type: String,
      required: true,
    },
    location: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      enum: ['Full-time', 'Part-time', 'Contract', 'Internship'],
      required: true,
    },
    department: {
      type: String,
      required: true,
    },
    salary: {
      type: String, // e.g. "₦80,000 – ₦120,000" — kept as string for flexibility
      default: '',
    },
    status: {
      type: String,
      enum: ['active', 'closed', 'draft'],
      default: 'draft',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
      required: false,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Job', jobSchema);

`


# FILE: models\loyaltyModel.js

`javascript
const mongoose = require('mongoose');

const loyaltyTransactionSchema = new mongoose.Schema({
  type: { type: String, enum: ['earn', 'redeem', 'expire', 'bonus', 'adjustment'], required: true },
  points: { type: Number, required: true },
  reason: { type: String, required: true },
  source: { type: String, enum: ['order_reward', 'vendor_referral', 'signup_bonus', 'redemption', 'other'], default: 'other' },
  referredUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  relatedOrderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
  expiresAt: { type: Date },
  balance: { type: Number }, // points balance after this transaction
  createdAt: { type: Date, default: Date.now },
});

const loyaltySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
  totalPoints: { type: Number, default: 0 },
  availablePoints: { type: Number, default: 0 },
  redeemedPoints: { type: Number, default: 0 },
  expiredPoints: { type: Number, default: 0 },
  vipLevel: {
    type: String,
    enum: ['standard', 'silver', 'gold', 'diamond'],
    default: 'standard',
  },
  vipThresholds: {
    silver: { type: Number, default: 500 },
    gold: { type: Number, default: 2000 },
    diamond: { type: Number, default: 5000 },
  },
  totalSpent: { type: Number, default: 0 }, // in kobo, for VIP calculation
  birthday: { type: Date },
  referralCode: { type: String, unique: true, sparse: true },
  transactions: [loyaltyTransactionSchema],
}, { timestamps: true });

loyaltySchema.methods.recalculateVip = function () {
  const p = this.totalPoints;
  if (p >= this.vipThresholds.diamond) this.vipLevel = 'diamond';
  else if (p >= this.vipThresholds.gold) this.vipLevel = 'gold';
  else if (p >= this.vipThresholds.silver) this.vipLevel = 'silver';
  else this.vipLevel = 'standard';
};

module.exports = mongoose.model('Loyalty', loyaltySchema);

`


# FILE: models\mainCategory.js

`javascript
const mongoose = require("mongoose");

const mainCategorySchema = new mongoose.Schema({
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  imageUrl: { type: String }, // Make imageUrl optional
  subcategories: [{ type: mongoose.Schema.Types.ObjectId, ref: 'SubCategory' }]
});

module.exports = mongoose.model('MainCategory', mainCategorySchema);

`


# FILE: models\messageModel.js

`javascript
const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
  {
    conversationId: { type: String },
    sender: { type: String },
    text: { type: String },
    images: {
      public_id: { type: String },
      url: { type: String },
    },

    // ── Array of userId strings who have read this message ─────────────────
    // On delivery to a participant their id is pushed here.
    // Used to compute unread counts per conversation.
    readBy: {
      type: [String],
      default: [],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Message", messageSchema);

`


# FILE: models\newsletterModel.js

`javascript
const mongoose = require('mongoose');

const newsletterSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Invalid email address'],
    },
    subscribedAt: {
      type: Date,
      default: Date.now,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Newsletter', newsletterSchema);

`


# FILE: models\notificationModel.js

`javascript
const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    // null = admin notification; set = user/vendor notification
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true, default: null },

    target: { type: String, enum: ["admin", "user", "vendor"], default: "admin" },

    type: {
      type: String,
      required: true,
      enum: [
        // ── Admin-facing types ──────────────────────────────────────────
        "new_user",
        "new_vendor",
        "new_order",
        "refund_request",
        "vendor_payment",
        "vendor_approved",
        "vendor_rejected",
        "payment_rejected",
        "withdrawal_requested",
        "system_alert",
        // ── Customer/user-facing types ──────────────────────────────────
        "order_update",
        "sub_order_accepted",
        "sub_order_shipped",
        "sub_order_delivered",
        "sub_order_rejected",
        "payment_received",
        "vendor_approval",
        "vendor_rejection",
        "delivery_update",
        "low_stock",
        "withdrawal_update",
        "return_update",
        "dispute_update",
        "refund_issued",
        "loyalty_points",
        "referral_reward",
      ],
    },

    message: { type: String, required: true },
    isRead: { type: Boolean, default: false },

    // Contextual link-back
    relatedEntityId: { type: mongoose.Schema.Types.ObjectId },
    relatedEntityType: { type: String }, // 'order', 'product', 'vendor', 'return', 'dispute', …
  },
  { timestamps: true }
);

notificationSchema.index({ userId: 1, isRead: 1 });
notificationSchema.index({ target: 1, createdAt: -1 });

module.exports = mongoose.model("Notification", notificationSchema);

`


# FILE: models\orderModel.js

`javascript
const mongoose = require("mongoose");

const orderItemSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
  variantId: { type: mongoose.Schema.Types.ObjectId, ref: "ProductVariant" },
  name: { type: String, required: true },
  quantity: { type: Number, required: true, min: 1 },
  price: { type: Number, required: true },
  total: { type: Number },
  image: { type: String },
  sku: { type: String },
  vendorId: { type: mongoose.Schema.Types.ObjectId, ref: "Vendor" },
  isDigital: { type: Boolean, default: false },
  digitalFile: {
    url: String,
    downloadLimit: Number,
    expiresAt: Date,
    licenseKey: String,
  },
  // For subscriptions
  subscriptionId: { type: mongoose.Schema.Types.ObjectId, ref: "Subscription" },
  // For rentals
  rentalStart: Date,
  rentalEnd: Date,
  // For auctions
  auctionId: { type: mongoose.Schema.Types.ObjectId, ref: "Bid" },
  // For crowdfunding
  rewardId: { type: mongoose.Schema.Types.ObjectId },
});

const orderSchema = new mongoose.Schema({
  orderNumber: { type: String, unique: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  vendorId: { type: mongoose.Schema.Types.ObjectId, ref: "Vendor", index: true },

  items: [orderItemSchema],

  // Shipping
  shippingAddress: {
    fullName: String,
    phone: String,
    address: String,
    city: String,
    state: String,
    country: String,
    zipCode: String,
    deliveryType: { type: String, enum: ["campus", "external", "pickup"] },
    hostelName: String,
    roomNumber: String,
    instructions: String,
  },
  shippingMethod: { type: String },
  shippingCost: { type: Number, default: 0 },
  handlingFee: { type: Number, default: 0 },

  // Pricing
  subtotal: { type: Number, required: true },
  taxAmount: { type: Number, default: 0 },
  taxBreakdown: [{
    name: String,
    rate: Number,
    amount: Number,
  }],
  discountAmount: { type: Number, default: 0 },
  couponCode: { type: String },
  couponDiscount: { type: Number, default: 0 },
  totalPrice: { type: Number, required: true },
  totalWeight: { type: Number },
  currency: { type: String, default: "NGN" },
  exchangeRate: { type: Number, default: 1 },

  // Status
  status: {
    type: String,
    enum: [
      "pending", "payment_pending", "confirmed", "processing", "shipped", "in_transit",
      "delivered", "cancelled", "refunded", "partially_refunded",
      "on_hold", "return_requested", "returned", "failed"
    ],
    default: "pending",
  },
  fulfillmentStatus: {
    type: String,
    enum: ["unfulfilled", "partially_fulfilled", "fulfilled"],
    default: "unfulfilled",
  },

  // Payment
  paymentInfo: {
    transactionId: String,
    status: { type: String, enum: ["Pending", "Completed", "Failed", "Refunded"], default: "Pending" },
    method: { type: String, enum: ["stripe", "paypal", "paystack", "flutterwave", "bank_transfer", "cod", "wallet"] },
    reference: String,
    currency: { type: String, default: "NGN" },
    paidAmount: Number,
    paidAt: Date,
    gatewayResponse: Object,
  },
  isPaid: { type: Boolean, default: false },
  paidAt: Date,

  // Escrow
  escrow: {
    isEnabled: { type: Boolean, default: false },
    status: { type: String, enum: ["held", "released", "partially_released", "disputed", "refunded"], default: "held" },
    releasedToVendor: { type: Boolean, default: false },
    releaseDate: Date,
    disputeReason: String,
    disputeFiledBy: { type: mongoose.Schema.Types.ObjectId },
  },

  // Commission & Payouts
  commission: {
    marketplaceFee: { type: Number, default: 0 }, // Any flat fee
    commissionRate: { type: Number }, // The percentage
    commissionAmount: { type: Number, default: 0 }, // Actual deducted
    vendorEarnedAmount: { type: Number, default: 0 }, // Net to vendor
    vendorPayout: { type: Number, default: 0 }, // Legacy/alias
    payoutStatus: { 
      type: String, 
      enum: ["pending", "processing", "cleared", "paid", "refunded", "failed"], 
      default: "pending" 
    },
    payoutDate: Date,
    payoutReference: String,
  },

  // Tracking
  trackingNumber: { type: String },
  trackingUrl: { type: String },
  carrier: { type: String },
  estimatedDelivery: Date,
  deliveredAt: Date,

  // Notes
  notes: { type: String },
  internalNotes: { type: String },
  cancellationReason: String,
  cancelledAt: Date,
  refundReason: String,
  refundedAt: Date,
  refundAmount: { type: Number, default: 0 },

  // Timelines
  timeline: [{
    status: String,
    date: { type: Date, default: Date.now },
    note: String,
    updatedBy: { type: mongoose.Schema.Types.ObjectId },
  }],
  createdAt: { type: Date, default: Date.now },

  // ── Campus delivery (spec §13.1) ────────────────────────────────────────────
  deliveryType: { type: String, enum: ['campus', 'external', 'pickup'], default: 'campus' },
  hostelName: { type: String, trim: true },
  roomNumber: { type: String, trim: true },
  deliveryNotes: { type: String },
  estimatedDeliveryAt: { type: Date },

  // ── Parent order status (spec §13.3) ────────────────────────────────────────
  parentStatus: {
    type: String,
    enum: [
      'awaiting_payment', 'payment_failed', 'paid', 'in_fulfillment',
      'partially_delivered', 'completed', 'cancelled', 'disputed',
    ],
    default: 'awaiting_payment',
  },

  // ── Status history for audit trail ──────────────────────────────────────────
  statusHistory: [{
    status: { type: String },
    changedBy: { type: mongoose.Schema.Types.ObjectId },
    changedByModel: { type: String, enum: ['User', 'Vendor', 'Admin'], default: 'User' },
    timestamp: { type: Date, default: Date.now },
    note: { type: String },
  }],

  // ── Sub-orders per vendor (embedded) ────────────────────────────────────────
  subOrders: [{
    vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', required: true },
    vendorName: { type: String },
    items: [{
      productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
      variantId: { type: mongoose.Schema.Types.ObjectId, ref: 'ProductVariant' },
      sku: { type: String },
      name: { type: String },
      quantity: { type: Number },
      price: { type: Number },
      total: { type: Number },
      image: { type: String },
    }],
    subtotal: { type: Number, default: 0 },
    status: {
      type: String,
      enum: [
        'payment_pending', 'pending_acceptance', 'accepted', 'processing', 'out_for_delivery',
        'delivered', 'completed', 'rejected_by_vendor', 'cancelled',
        'returned', 'refunded', 'refund_pending', 'refund_approved', 'refund_rejected'
      ],
      default: 'pending_acceptance',
    },
    statusHistory: [{
      status: { type: String },
      changedBy: { type: mongoose.Schema.Types.ObjectId },
      changedByModel: { type: String, default: 'Vendor' },
      timestamp: { type: Date, default: Date.now },
      note: { type: String },
    }],
    deliveryNotes: { type: String },
    estimatedDeliveryAt: { type: Date },
    rejectionReason: { type: String }
  }],

  // ── Payment reference (Paystack) ─────────────────────────────────────────────
  paymentReference: { type: String, index: true, sparse: true },
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'failed'],
    default: 'pending',
  },
  awaitingManualRefund: { type: Boolean, default: false },
}, { timestamps: true });

// Indexes
orderSchema.index({ vendorId: 1, status: 1 });
orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ "paymentInfo.status": 1 });
orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ "escrow.status": 1 });
orderSchema.index({ paymentReference: 1 });
orderSchema.index({ parentStatus: 1, createdAt: -1 });

// Pre-save: auto-generate order number
orderSchema.pre("save", async function (next) {
  if (!this.orderNumber) {
    const date = new Date();
    const prefix = `ORD-${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, "0")}`;
    const count = await this.constructor.countDocuments();
    this.orderNumber = `${prefix}-${String(count + 1).padStart(6, "0")}`;
  }
  next();
});

module.exports = mongoose.model("Order", orderSchema);

`


# FILE: models\platformBankInfoModel.js

`javascript
const mongoose = require("mongoose");

/**
 * Singleton document — enforced by a fixed `singleton: "platform"` field with
 * a unique index. There is always exactly one platform bank info record.
 * Use findOneAndUpdate with upsert: true to create or update it.
 */
const platformBankInfoSchema = new mongoose.Schema(
  {
    singleton: {
      type: String,
      default: "platform",
      unique: true,
      immutable: true,
    },
    bankName: {
      type: String,
      required: [true, "Bank name is required"],
      trim: true,
    },
    accountNumber: {
      type: String,
      required: [true, "Account number is required"],
      trim: true,
    },
    accountHolderName: {
      type: String,
      required: [true, "Account holder name is required"],
      trim: true,
    },
    bankCode: {
      type: String,
      trim: true,
      default: "",
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

const PlatformBankInfo = mongoose.model("PlatformBankInfo", platformBankInfoSchema);
module.exports = PlatformBankInfo;

`


# FILE: models\productBoostModel.js

`javascript
const mongoose = require('mongoose');

const productBoostSchema = new mongoose.Schema({
  vendorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vendor',
    required: true
  },
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true
  },
  tier: {
    type: String,
    enum: ['basic', 'standard', 'premium'],
    required: true
  },
  pricePaid: {
    type: Number,
    required: true
  },
  rankingBonus: {
    type: Number,
    required: true // snapshotted at purchase time
  },
  paidWith: {
    type: String,
    enum: ['paystack', 'promo_credit'],
    required: true
  },
  paystackReference: {
    type: String,
    default: null
  },
  expiresAt: {
    type: Date,
    required: true
  },
  status: {
    type: String,
    enum: ['active', 'expired', 'cancelled'],
    default: 'active'
  }
}, { timestamps: true });

module.exports = mongoose.model('ProductBoost', productBoostSchema);

`


# FILE: models\productModel.js

`javascript
const mongoose = require("mongoose");
const slugify = require("slugify");
// ==========================================
// 2. REVIEW SCHEMA
// ==========================================
const reviewSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  name: { type: String },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, default: "" },
  title: { type: String },
  images: [
    {
      url: { type: String, required: true },
      public_id: { type: String }, // Added for robust asset cleanup/moderation
    },
  ],
  videos: [{ url: String }],
  isVerifiedPurchase: { type: Boolean, default: false },
  isFeatured: { type: Boolean, default: false },
  helpfulCount: { type: Number, default: 0 },
  helpfulUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  status: { type: String, enum: ["pending", "approved", "rejected", "flagged"], default: "pending" },
  moderationNote: String,
  createdAt: { type: Date, default: Date.now },
});


// ==========================================
// 3. PRODUCT SCHEMA
// ==========================================
const productSchema = new mongoose.Schema(
  {
    // Core Configuration
    name: { type: String, required: true, index: true },
    slug: { type: String, unique: true },
    description: { type: String, required: true },
    shortDescription: { type: String },
    tags: [{ type: String, index: true }],
    
    // Product Type Architecture
    productType: {
      type: String,
      enum: [
        "physical", "digital", "service", "subscription", "rental",
        "ticket", "affiliate", "auction", "crowdfunding", "bundle", "gift_card",
      ],
      default: "physical",
      required: true,
    },

    // Identifiers & Spec Records
    sku: { type: String, unique: true, sparse: true },
    barcode: { type: String },
    upc: { type: String },
    ean: { type: String },
    isbn: { type: String },
    mpn: { type: String },
    brand: { type: String, index: true },
    manufacturer: { type: String },
    warranty: { type: String },
    condition: { type: String, enum: ["new", "refurbished", "used", "open_box"], default: "new" },
    countryOfOrigin: { type: String },

    // Vendor Association
    vendorId: { type: mongoose.Schema.Types.ObjectId, ref: "Vendor", required: true, index: true },
    vendor: {
      name: String,
      avatar: { url: String, public_id: String },
      phoneNumber: String,
      email: String,
    },

    // Categorization
    mainCategory: { type: mongoose.Schema.Types.ObjectId, ref: "MainCategory", index: true },
    subCategory: { type: mongoose.Schema.Types.ObjectId, ref: "SubCategory", index: true },
    subSubCategory: { type: mongoose.Schema.Types.ObjectId, ref: "SubSubCategory", index: true },
    collections: [{ type: mongoose.Schema.Types.ObjectId, ref: "Collection" }],

    // Financial Pricing Engine
    price: { type: Number, required: true, index: true },
    compareAtPrice: { type: Number },
    costPrice: { type: Number },
    discountPercent: { type: Number, default: 0 },
    taxRate: { type: Number, default: 0 },
    taxClass: { type: String },

    // Simple Inventory Configuration
    stock: { type: Number, default: 0 },
    trackQuantity: { type: Boolean, default: true },
    allowBackorder: { type: Boolean, default: false },
    lowStockThreshold: { type: Number, default: 10 },
    soldIndividually: { type: Boolean, default: false },

    // Native Media Arrays
    images: [{
      url: { type: String, required: true },
      alt: String,
      isPrimary: { type: Boolean, default: false },
      variantId: { type: mongoose.Schema.Types.ObjectId },
    }],
    videos: [{ url: String, type: { type: String, enum: ["youtube", "vimeo", "uploaded"] } }],
    thumbnail: { type: String },

    // SEO Data
    metaTitle: { type: String },
    metaDescription: { type: String },
    metaKeywords: [{ type: String }],

    // Digital Product Attributes
    digitalFile: {
      url: String,
      publicId: String,
      fileSize: Number,
      mimeType: String,
      downloadLimit: { type: Number, default: 0 },
      downloadExpiry: { type: Number, default: 0 }, 
      licenseKeyType: { type: String, enum: ["none", "single", "multi", "auto_generated"], default: "none" },
      licenseKeys: [{ key: String, isUsed: { type: Boolean, default: false }, usedBy: String }],
      watermarkEnabled: { type: Boolean, default: false },
      drmEnabled: { type: Boolean, default: false },
    },

    // Service Properties
    serviceDuration: { type: Number }, 
    serviceLocation: { type: String, enum: ["vendor_location", "customer_location", "online"] },
    serviceAddress: { type: String },
    onlineMeetingUrl: { type: String },

    // Subscription Properties
    subscriptionInterval: { type: String, enum: ["day", "week", "month", "year"] },
    subscriptionIntervalCount: { type: Number, default: 1 },
    trialPeriodDays: { type: Number, default: 0 },
    billingCycles: { type: Number, default: 0 }, 
    subscriptionFeatures: [{ type: String }],

    // Rental Specific Properties
    rentalPeriods: [{ type: String, enum: ["hourly", "daily", "weekly", "monthly"] }],
    rentalPrices: {
      hourly: Number,
      daily: Number,
      weekly: Number,
      monthly: Number,
    },
    deposit: { type: Number },
    lateFee: { type: Number },
    rentalTerms: { type: String },

    // Event Ticket Fields
    ticketType: { type: String, enum: ["regular", "vip", "early_bird", "group"] },
    eventDate: Date,
    eventEndDate: Date,
    venue: { name: String, address: String, city: String, country: String },
    maxTicketsPerOrder: { type: Number, default: 10 },
    availableTickets: { type: Number },

    // External Affiliate Configurations
    affiliateCommission: { type: Number },
    affiliateCommissionType: { type: String, enum: ["percentage", "fixed"], default: "percentage" },
    affiliateCookieDays: { type: Number, default: 30 },

    // Live Auction Setup
    auction: {
      startDate: Date,
      endDate: Date,
      reservePrice: Number,
      bidIncrement: { type: Number, default: 1 },
      startingBid: { type: Number, default: 0 },
      currentBid: { type: Number, default: 0 },
      minBid: { type: Number, default: 0 },
      bidCount: { type: Number, default: 0 },
      highestBidder: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      autoExtend: { type: Boolean, default: true },
      autoExtendMinutes: { type: Number, default: 5 },
      winner: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      status: { type: String, enum: ["pending", "active", "extended", "ended", "sold", "unsold"], default: "pending" },
    },

    // Crowdfunding Setup
    crowdfunding: {
      goal: { type: Number },
      minimumAmount: { type: Number },
      maximumAmount: { type: Number },
      currentAmount: { type: Number, default: 0 },
      backersCount: { type: Number, default: 0 },
      startDate: Date,
      endDate: Date,
      fundedPercentage: { type: Number, default: 0 },
      status: { type: String, enum: ["pending", "active", "funded", "failed", "cancelled"], default: "pending" },
      rewards: [{
        title: String,
        description: String,
        amount: Number,
        estimatedDelivery: Date,
        items: [{ name: String, quantity: Number }],
        limit: Number,
        claimed: { type: Number, default: 0 },
      }],
    },

    // Bundles
    bundleItems: [{
      product: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
      quantity: { type: Number, default: 1 },
      discountPercent: { type: Number, default: 0 },
    }],
    bundlePrice: { type: Number },
    bundleSavings: { type: Number },

    // Gift Cards
    giftCard: {
      denomination: [Number],
      minAmount: Number,
      maxAmount: Number,
      allowCustomAmount: { type: Boolean, default: false },
      expiryDays: { type: Number, default: 365 },
      template: String,
    },

    // Flexible Dynamic Mapping Attributes
    attributes: { type: Map, of: mongoose.Schema.Types.Mixed },
    specifications: [{
      name: String,
      value: String,
      group: String,
    }],

    // Product Variant Multi-Matrix
    hasVariants: { type: Boolean, default: false },
    variantCount: { type: Number, default: 0 },
    variantAttributes: [{
      name: { type: String },
      values: [{ type: String }],
    }],

    // ── Internal Visibility & Promo Tiers ───────────────────────────────────
    // isOfficialProduct is the SINGLE source of truth for official store products.
    // It replaces the former isAdminProduct field. Set automatically by adminController
    // when a System Vendor creates a product. RankingEngine reads this field.
    isOfficialProduct: { type: Boolean, default: false, index: true },

    // productSource tracks the origin of the product for analytics separation
    // (official store revenue vs vendor revenue in the dashboard).
    productSource: {
      type: String,
      enum: ['vendor', 'official_store'],
      default: 'vendor',
      index: true,
    },

    // officialStoreId links back to the specific system Vendor that owns this product,
    // enabling multi-store support (ABUAD Supply, Bookshop, ICT, etc.)
    officialStoreId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      default: null,
      index: true,
    },

    // officialPriority feeds into the RankingEngine score computation.
    // Higher values surface the product higher within official results.
    // RankingEngine remains the ONLY ranking authority.
    officialPriority: { type: Number, default: 0, min: 0, max: 100 },

    promotedUntil: { type: Date, index: true }, // Per-product paid boosts
    promotionTier: { type: Number, default: 1 }, // Multiplier for the paid boost
    isFeatured: { type: Boolean, default: false, index: true },
    isSponsored: {
      type: Boolean,
      default: false,
    },
    sponsorshipPackage: {
      type: String,
      enum: ["none", "bronze", "silver", "gold", "platinum"],
      default: "none",
    },
    sponsorshipExpiresAt: Date,

    activeBoost: {
      tier: { type: String, enum: ["basic", "standard", "premium", null], default: null },
      label: { type: String, default: null },
      rankingBonus: { type: Number, default: 0 },
      expiresAt: { type: Date, default: null },
      status: { type: String, enum: ["active", "expired", "cancelled", null], default: null }
    },

    // Dynamic Badge System (Phase 2)
    // Replaces the former single-value badge enum.
    // Multiple badges can apply simultaneously. Known values:
    // 'official' | 'featured' | 'sponsored' | 'trending' | 'best_seller' |
    // 'premium_vendor' | 'flash_sale' | 'verified' | 'new' | 'limited' | 'hot' | 'top_rated'
    badges: [{ type: String }],

    // Legacy badge field retained for backwards compatibility during transition.
    // TODO: Remove after frontend migrates to badges[]
    badge: { type: String, enum: ["", "best_seller", "trending", "top_rated", "hot", "new_arrival", "limited"] },

    saleStart: Date,
    saleEnd: Date,
    isOnSale: { type: Boolean, default: false },

    // Aggregated Review Analytics
    reviews: [reviewSchema],
    numReviews: { type: Number, default: 0 },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    ratingDistribution: {
      1: { type: Number, default: 0 },
      2: { type: Number, default: 0 },
      3: { type: Number, default: 0 },
      4: { type: Number, default: 0 },
      5: { type: Number, default: 0 },
    },

    // Marketplace Operations & Ranking Algorithm Inputs
    totalSales: { type: Number, default: 0 },
    totalRevenue: { type: Number, default: 0 },
    viewCount: { type: Number, default: 0 },
    wishlistCount: { type: Number, default: 0 },
    conversionRate: { type: Number, default: 0 },
    clickCount: { type: Number, default: 0 },
    engagementScore: { type: Number, default: 0 },
    searchScore: { type: Number, default: 0 },

    // Administrative States
    isActive: { type: Boolean, default: true, index: true },
    isApproved: { type: Boolean, default: false },
    isVirtual: { type: Boolean, default: false },
    requiresShipping: { type: Boolean, default: true },
    seoScore: { type: Number, default: 0 },

    // Logistic Dimensions
    weight: { type: Number },
    weightUnit: { type: String, enum: ["g", "kg", "lb", "oz"], default: "g" },
    dimensions: {
      length: Number,
      width: Number,
      height: Number,
      unit: { type: String, enum: ["cm", "in"], default: "cm" },
    },
    shippingClass: { type: String },
    freeShipping: { type: Boolean, default: false },
    flatShippingRate: { type: Number },

    // Relations Pipeline
    crossSellProducts: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }],
    upSellProducts: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }],
    relatedProducts: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }],
    frequentlyBoughtTogether: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }],
  },
  { timestamps: true }
);

// High-Performance Query Optimization Indexes
productSchema.index({ name: "text", description: "text", tags: "text", brand: "text", sku: "text" });
productSchema.index({ price: 1, rating: -1 });
productSchema.index({ isFeatured: 1, isSponsored: 1, promotedUntil: 1, searchScore: -1 });
productSchema.index({ productType: 1, isActive: 1 });
productSchema.index({ vendorId: 1, isActive: 1 });
productSchema.index({ createdAt: -1 });
productSchema.index({ totalSales: -1 });
productSchema.index({ "auction.endDate": 1, "auction.status": 1 });
productSchema.index({ "crowdfunding.status": 1, "crowdfunding.endDate": 1 });
productSchema.index({ saleStart: 1, saleEnd: 1 });
// Phase 2: Official store query optimisation
productSchema.index({ isOfficialProduct: 1, isActive: 1, isApproved: 1, officialPriority: -1 });
productSchema.index({ productSource: 1, isActive: 1, createdAt: -1 });
productSchema.index({ officialStoreId: 1, isActive: 1 });

// Automated Data Computations Hook Pipeline
productSchema.pre("save", function (next) {
  // Slug Generator
  if (this.isModified("name") && !this.slug) {
    this.slug = slugify(this.name, { lower: true, strict: true });
  }

  // Live Promotion Percentage Computations
  if (this.price && this.compareAtPrice && this.compareAtPrice > this.price) {
    this.discountPercent = Math.round((1 - this.price / this.compareAtPrice) * 100);
  }

  // Immediate Target Sale Validations
  const now = new Date();
  this.isOnSale = !!(this.saleStart && this.saleEnd && this.saleStart <= now && this.saleEnd >= now);

  // Crowdfunding Milestones Tracking Calculations
  if (this.crowdfunding?.goal && this.crowdfunding.goal > 0) {
    this.crowdfunding.fundedPercentage = Math.round((this.crowdfunding.currentAmount / this.crowdfunding.goal) * 100);
  }

  // UPDATED (Phase 2): Marketplace Ranking Algorithm Score Automation
  // Mirrors the weights used in the RankingEngine for static DB-level sorting.
  // isOfficialProduct is the single source of truth (replaces isAdminProduct).
  const isPromoted = this.promotedUntil && this.promotedUntil > now;
  
  this.searchScore =
    (this.isOfficialProduct ? 100000 + (this.officialPriority || 0) * 1000 : 0) +
    (isPromoted ? 25000 * (this.promotionTier || 1) : 0) +
    (this.isSponsored ? 10000 : 0) +
    (this.isFeatured ? 5000 : 0) +
    (this.totalSales * 15) +
    (this.conversionRate * 500) +
    (this.rating * 100) +
    (this.engagementScore * 10) +
    (this.viewCount * 0.1) +
    (this.wishlistCount * 5) +
    (this.numReviews * 5);

  next();
});

module.exports = mongoose.model("Product", productSchema);
`


# FILE: models\productVariantModel.js

`javascript
const mongoose = require("mongoose");
const slugify = require("slugify");

// ==========================================
// 1. VARIANT SCHEMA
// ==========================================
const variantSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Product",
    required: true,
  },
  sku: { type: String, unique: true, sparse: true },
  barcode: { type: String },
  price: { type: Number, required: true },
  compareAtPrice: { type: Number },
  costPrice: { type: Number },
  stock: { type: Number, required: true, default: 0 },
  weight: { type: Number },
  weightUnit: { type: String, enum: ["g", "kg", "lb", "oz"], default: "g" },
  isActive: { type: Boolean, default: true },
  images: [{ url: String, alt: String }],
  attributes: {
    type: Map,
    of: mongoose.Schema.Types.Mixed,
  },
  // For digital products
  digitalFile: {
    url: String,
    publicId: String,
    fileSize: Number,
    mimeType: String,
    downloadLimit: { type: Number, default: 0 },
    licenseKey: String,
  },
  // Shipping
  shipping: {
    width: Number,
    height: Number,
    length: Number,
    weight: Number,
    requiresShipping: { type: Boolean, default: true },
    shippingClass: String,
    freeShipping: { type: Boolean, default: false },
    flatRate: Number,
  },
  // Rental specific
  rentalPeriod: {
    type: String,
    enum: ["hourly", "daily", "weekly", "monthly"],
  },
  rentalPrice: Number,
  deposit: Number,
  // Subscription specific
  subscriptionInterval: { type: String, enum: ["day", "week", "month", "year"] },
  subscriptionIntervalCount: { type: Number, default: 1 },
  trialPeriodDays: { type: Number, default: 0 },
  // Auction specific
  reservePrice: Number,
  bidIncrement: Number,
  // Pre-order
  preOrderDate: Date,
  // Crowdfunding
  fundingGoal: Number,
  fundingCurrent: { type: Number, default: 0 },
  minFundingAmount: Number,
  maxFundingAmount: Number,
  // Affiliate
  affiliateCommission: { type: Number },
  affiliateCommissionType: { type: String, enum: ["percentage", "fixed"] },
}, { timestamps: true });

variantSchema.index({ product: 1, sku: 1 });
variantSchema.index({ barcode: 1 });
variantSchema.index({ "attributes.color": 1 });
variantSchema.index({ "attributes.size": 1 });

module.exports = mongoose.model("ProductVariant", variantSchema);
`


# FILE: models\referralModel.js

`javascript
const mongoose = require('mongoose');

const referralSchema = new mongoose.Schema({
  referrerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  refereeId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  referralCode: { type: String, required: true, unique: true, index: true },
  status: {
    type: String,
    enum: ['pending', 'registered', 'first_purchase', 'rewarded', 'expired', 'fraud_flagged'],
    default: 'pending',
    index: true,
  },
  referrerReward: {
    type: { type: String, enum: ['points', 'wallet_credit', 'discount'] },
    amount: Number,
    issued: { type: Boolean, default: false },
    issuedAt: Date,
  },
  refereeReward: {
    type: { type: String, enum: ['points', 'wallet_credit', 'discount'] },
    amount: Number,
    issued: { type: Boolean, default: false },
    issuedAt: Date,
  },
  fraudFlags: [{ flag: String, detectedAt: Date }],
  registeredAt: Date,
  firstPurchaseAt: Date,
  expiresAt: Date,
}, { timestamps: true });

referralSchema.index({ referrerId: 1, status: 1 });

module.exports = mongoose.model('Referral', referralSchema);

`


# FILE: models\reportModel.js

`javascript
const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema({
  reporterId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  targetType: { type: String, enum: ['product', 'vendor'], required: true },
  targetId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
  reason: {
    type: String,
    required: true,
    enum: ['counterfeit', 'inappropriate', 'spam', 'scam', 'offensive', 'wrong_info', 'poor_quality', 'other'],
  },
  description: { type: String, trim: true },
  status: {
    type: String,
    enum: ['pending', 'reviewed', 'actioned', 'dismissed'],
    default: 'pending',
    index: true,
  },
  adminNote: { type: String },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
  reviewedAt: { type: Date },
  actionTaken: { type: String },
}, { timestamps: true });

reportSchema.index({ reporterId: 1, targetId: 1 });
reportSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('Report', reportSchema);

`


# FILE: models\saleModel.js

`javascript
const mongoose = require("mongoose");
const slugify = require("slugify");

const reviewSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.Mixed },
  rating: { type: Number, required: true },
  comment: { type: String, required: true },
  productId: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});

const saleSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true }, // <- make it required
    description: { type: String, required: true },
    mainCategory: { type: String, required: true },
    subCategory: { type: String, required: true },
    subSubCategory: { type: String },
    brand: { type: String },
    originalPrice: { type: Number },
    discountPrice: { type: Number, required: true },
    saleStart: { type: Date },
    saleEnd: { type: Date },
    stock: { type: Number, required: true },
    vendorId: { type: mongoose.Schema.Types.ObjectId, ref: "Vendor", required: true },
    isFeatured: { type: Boolean, default: false },
    images: [{ url: { type: String, required: true } }],
    attributes: { type: Map, of: String },
    reviews: [reviewSchema],
    numReviews: { type: Number, default: 0 },
    rating: { type: Number, default: 0 },
    activeBoost: {
      tier: { type: String, enum: ["basic", "standard", "premium", null], default: null },
      label: { type: String, default: null },
      rankingBonus: { type: Number, default: 0 },
      expiresAt: { type: Date, default: null },
      status: { type: String, enum: ["active", "expired", "cancelled", null], default: null }
    },
  },
  { timestamps: true }
);

// 1) set base slug from name
saleSchema.pre("validate", function (next) {
  if (!this.slug && this.name) {
    this.slug = slugify(this.name, { lower: true, strict: true });
  }
  next();
});

// 2) ensure uniqueness (append -1, -2, … if needed)
saleSchema.pre("save", async function (next) {
  if (!this.isModified("slug")) return next();

  let base = this.slug || slugify(this.name || "", { lower: true, strict: true });
  if (!base) base = `sale-${Date.now().toString(36)}`;

  let candidate = base;
  let i = 1;
  while (await this.constructor.exists({ slug: candidate })) {
    candidate = `${base}-${i++}`;
  }
  this.slug = candidate;
  next();
});

module.exports = mongoose.model("Sale", saleSchema);

`


# FILE: models\serviceModel.js

`javascript
const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
    },
    image: {
      url: { type: String, required: true },
      publicId: { type: String, required: true },
    },
    phoneNumber: {
      type: String,
      required: true,
    },
    startingPrice: {
      type: Number,
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
      required: false,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Service', serviceSchema);

`


# FILE: models\siteSettingModel.js

`javascript
const mongoose = require('mongoose');

const siteSettingSchema = new mongoose.Schema(
  {
    siteName: {
      type: String,
      default: "AbuadSupply",
    },

    siteDescription: {
      type: String,
      default:
        "AbuadSupply is your trusted marketplace for quality products, connecting buyers with reliable vendors across multiple categories.",
    },

    logo: {
      url: {
        type: String,
        default: "",
      },
      public_id: {
        type: String,
        default: "",
      },
    },

    defaultCurrency: {
      type: String,
      default: "NGN",
    },

    contactEmail: {
      type: String,
      default: "support@abuadsupply.com",
    },

    supportPhone: {
      type: String,
      default: "+2349039557658", // Replace with actual support number
    },

    notifications: {
      newUserRegistered: {
        type: Boolean,
        default: true,
      },
      newVendorRegistered: {
        type: Boolean,
        default: true,
      },
      newOrderPlaced: {
        type: Boolean,
        default: true,
      },
      refundRequested: {
        type: Boolean,
        default: true,
      },
      productReviewSubmitted: {
        type: Boolean,
        default: true,
      },
    },

    advanced: {
      maintenanceMode: {
        type: Boolean,
        default: false,
      },

      defaultMetaTitle: {
        type: String,
        default: "AbuadSupply - Your Trusted Marketplace",
      },

      defaultMetaDescription: {
        type: String,
        default:
          "Shop quality products from trusted vendors on AbuadSupply. Fast, secure, and convenient online marketplace.",
      },

      enableErrorLogging: {
        type: Boolean,
        default: true,
      },

      adminOnlyMode: {
        type: Boolean,
        default: false,
      },

      maintenanceEndTime: {
        type: Date,
      },
    },
    vendorRegistration: {
      fees: {
        student: { type: Number, default: 5000 },
        external: { type: Number, default: 15000 },
        renewal: { type: Number, default: 5000 },
        featured: { type: Number, default: 10000 }
      },
      commissionPercentage: { type: Number, default: 5 },
      maxUploadSizeMb: { type: Number, default: 5 }
    },

    // Delivery fee configuration (spec §12)
    deliveryFees: {
      campusDeliveryFee: { type: Number, default: 1000 },     // ₦1,000 flat campus fee
      externalDeliveryFee: { type: Number, default: 5000 },   // ₦5,000 standard external
      freeShippingThreshold: { type: Number, default: 50000 }, // ₦50,000+ free shipping
      pickupDiscount: { type: Number, default: 0 },
    },

    // Ranking algorithm weights (spec §10 — tunable by super admin)
    rankingWeights: {
      salesPerUnit: { type: Number, default: 15 },
      conversion: { type: Number, default: 500 },
      rating: { type: Number, default: 100 },
      review: { type: Number, default: 5 },
      views: { type: Number, default: 0.1 },
      wishlist: { type: Number, default: 5 },
      engagement: { type: Number, default: 10 },
      freshness: { type: Number, default: 50 },
      officialProduct: { type: Number, default: 100000 },
      productPromotion: { type: Number, default: 25000 },
      sponsorshipPackage: { type: Number, default: 10000 },
    },

    // Feature flags (spec §12 — toggle features without code deploys)
    featureFlags: {
      wishlistEnabled: { type: Boolean, default: true },
      couponsEnabled: { type: Boolean, default: true },
      flashSalesEnabled: { type: Boolean, default: true },
      customerWalletEnabled: { type: Boolean, default: true },
      loyaltyProgramEnabled: { type: Boolean, default: true },
      referralsEnabled: { type: Boolean, default: true },
      // Points credited to a referrer when their referee becomes a vendor
      vendorConversionPoints: { type: Number, default: 100 },
      returnsEnabled: { type: Boolean, default: true },
      disputesEnabled: { type: Boolean, default: true },
      reviewsEnabled: { type: Boolean, default: true },
      vendorSubscriptionsEnabled: { type: Boolean, default: true },
      productPromotionsEnabled: { type: Boolean, default: true },
    },

    // Configurable Boost Tiers for Vendors
    boostTiers: {
      basic: {
        price: { type: Number, default: 1000 },
        durationDays: { type: Number, default: 7 },
        rankingBonus: { type: Number, default: 25000 },
        label: { type: String, default: "Boosted" }
      },
      standard: {
        price: { type: Number, default: 1800 },
        durationDays: { type: Number, default: 14 },
        rankingBonus: { type: Number, default: 50000 },
        label: { type: String, default: "Popular" }
      },
      premium: {
        price: { type: Number, default: 3500 },
        durationDays: { type: Number, default: 30 },
        rankingBonus: { type: Number, default: 100000 },
        label: { type: String, default: "Featured" }
      }
    },

    // Review thresholds (spec §14)
    reviewSettings: {
      minRatingForBestSeller: { type: Number, default: 4 },
      minReviewsForTopRated: { type: Number, default: 5 },
      autoFlagSuspiciousReviews: { type: Boolean, default: true },
      reviewWindowDays: { type: Number, default: 30 },  // days after delivery to leave review
    },

    // Wallet settings (spec §16)
    walletSettings: {
      pendingHoldDays: { type: Number, default: 5 },  // days before moving to available
      minWithdrawalAmount: { type: Number, default: 1000 }, // ₦1,000
      maxWithdrawalAmount: { type: Number, default: 500000 }, // ₦500,000
      withdrawalFeePercent: { type: Number, default: 0 },
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("SiteSetting", siteSettingSchema);
`


# FILE: models\subCategory.js

`javascript
const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const subCategorySchema = new Schema({
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  imageUrl: { type: String }, // Make imageUrl optional
  mainCategory: { type: Schema.Types.ObjectId, ref: 'MainCategory', required: true },
  subsubcategories: [{ type: Schema.Types.ObjectId, ref: 'SubSubCategory' }]
});

module.exports = mongoose.model('SubCategory', subCategorySchema);

`


# FILE: models\subscriptionHistoryModel.js

`javascript
const mongoose = require("mongoose");

const subscriptionHistorySchema = new mongoose.Schema(
  {
    vendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vendor",
      required: true,
    },
    subscription: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "VendorSubscription",
    },
    action: {
      type: String,
      enum: [
        "created",
        "activated",
        "renewed",
        "upgraded",
        "downgraded",
        "expired",
        "cancelled",
        "suspended",
        "reactivated",
        "payment_failed",
        "grace_period_started",
        "grace_period_ended",
        "downgrade_scheduled",
        "downgrade_applied",
        "auto_downgraded_free",
        "plan_updated_by_admin",
      ],
      required: true,
    },
    fromPlan: {
      slug: String,
      name: String,
    },
    toPlan: {
      slug: String,
      name: String,
    },
    fromStatus: String,
    toStatus: String,
    billingCycle: {
      type: String,
      enum: ["monthly", "yearly"],
    },
    amount: {
      type: Number,
    },
    paystackReference: {
      type: String,
    },
    reason: {
      type: String,
    },
    changedBy: {
      type: String,
      enum: ["vendor", "admin", "system"],
      default: "vendor",
    },
    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
    },
    metadata: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

subscriptionHistorySchema.index({ vendor: 1, createdAt: -1 });
subscriptionHistorySchema.index({ subscription: 1 });
subscriptionHistorySchema.index({ action: 1 });

module.exports = mongoose.model("SubscriptionHistory", subscriptionHistorySchema);

`


# FILE: models\subscriptionPaymentModel.js

`javascript
const mongoose = require("mongoose");

const subscriptionPaymentSchema = new mongoose.Schema(
  {
    vendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vendor",
      required: true,
    },
    subscription: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "VendorSubscription",
      required: true,
    },
    plan: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SubscriptionPlan",
      required: true,
    },
    planSlug: {
      type: String,
      required: true,
    },
    billingCycle: {
      type: String,
      enum: ["monthly", "yearly"],
      required: true,
    },
    amount: {
      type: Number,
      required: true,
    },
    currency: {
      type: String,
      default: "NGN",
    },
    paystackReference: {
      type: String,
      required: true,
      unique: true,
    },
    paymentStatus: {
      type: String,
      enum: ["pending", "completed", "failed", "refunded"],
      default: "pending",
    },
    paymentMethod: {
      type: String,
      default: "paystack",
    },
    paystackResponse: {
      type: Object,
      default: {},
    },
    metadata: {
      vendorEmail: String,
      vendorName: String,
      paymentCycle: {
        type: String,
        enum: ["new", "renewal", "upgrade", "downgrade"],
        default: "new",
      },
      previousPlan: String,
      newPlan: String,
    },
    invoiceNumber: {
      type: String,
      unique: true,
      sparse: true,
    },
    paidAt: {
      type: Date,
      default: null,
    },
    periodStart: {
      type: Date,
    },
    periodEnd: {
      type: Date,
    },
  },
  { timestamps: true }
);

subscriptionPaymentSchema.index({ vendor: 1, createdAt: -1 });
subscriptionPaymentSchema.index({ paymentStatus: 1 });

module.exports = mongoose.model("SubscriptionPayment", subscriptionPaymentSchema);

`


# FILE: models\subscriptionPlanModel.js

`javascript
const mongoose = require("mongoose");

const subscriptionPlanSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      enum: ["FREE", "STARTER", "GROWTH", "BUSINESS", "PREMIUM"],
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
    },
    monthlyPrice: {
      type: Number,
      required: true,
      default: 0,
    },
    yearlyPrice: {
      type: Number,
      required: true,
      default: 0,
    },
    rankingMultiplier: {
      type: Number,
      required: true,
      default: 1.0,
    },
    productLimit: {
      type: Number,
      default: 10,
    },
    sponsoredEligibility: {
      type: Boolean,
      default: false,
    },
    sponsoredBoost: {
      type: Number,
      default: 0,
    },
    promoCredits: {
      type: Number,
      default: 0,
    },
    homepageVisibility: {
      type: Boolean,
      default: false,
    },
    advancedAnalytics: {
      type: Boolean,
      default: false,
    },
    vendorBadge: {
      type: String,
      default: "",
    },
    prioritySearch: {
      type: Boolean,
      default: false,
    },
    dedicatedSupport: {
      type: Boolean,
      default: false,
    },
    earlyAccess: {
      type: Boolean,
      default: false,
    },
    commissionReduction: {
      type: Number,
      default: 0,
    },
    featuredSlotGuaranteed: {
      type: Boolean,
      default: false,
    },
    permanentSponsored: {
      type: Boolean,
      default: false,
    },
    maxSponsoredSlots: {
      type: Number,
      default: 0,
    },
    features: {
      type: [String],
      default: [],
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    metadata: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

// Seed data helper
subscriptionPlanSchema.statics.getDefaultPlans = function () {
  return [
    {
      name: "FREE",
      slug: "free",
      monthlyPrice: 0,
      yearlyPrice: 0,
      rankingMultiplier: 1.0,
      productLimit: 10,
      sponsoredEligibility: false,
      sponsoredBoost: 0,
      promoCredits: 0,
      homepageVisibility: false,
      advancedAnalytics: false,
      vendorBadge: "",
      prioritySearch: false,
      dedicatedSupport: false,
      earlyAccess: false,
      commissionReduction: 0,
      featuredSlotGuaranteed: false,
      permanentSponsored: false,
      maxSponsoredSlots: 0,
      sortOrder: 1,
      features: [
        "Basic product listing",
        "Lowest ranking priority",
        "No sponsored boost",
        "Limited analytics",
        "Standard support",
        "10 product limit",
      ],
    },
    {
      name: "STARTER",
      slug: "starter",
      monthlyPrice: 5000,
      yearlyPrice: 50000,
      rankingMultiplier: 1.2,
      productLimit: 50,
      sponsoredEligibility: true,
      sponsoredBoost: 10,
      promoCredits: 1,
      homepageVisibility: false,
      advancedAnalytics: false,
      vendorBadge: "",
      prioritySearch: false,
      dedicatedSupport: false,
      earlyAccess: false,
      commissionReduction: 0.5,
      featuredSlotGuaranteed: false,
      permanentSponsored: false,
      maxSponsoredSlots: 1,
      sortOrder: 2,
      features: [
        "Moderate ranking boost",
        "Small sponsored visibility",
        "50 product limit",
        "Basic analytics",
        "Reduced commission fee",
      ],
    },
    {
      name: "GROWTH",
      slug: "growth",
      monthlyPrice: 15000,
      yearlyPrice: 150000,
      rankingMultiplier: 1.5,
      productLimit: 200,
      sponsoredEligibility: true,
      sponsoredBoost: 25,
      promoCredits: 2,
      homepageVisibility: true,
      advancedAnalytics: true,
      vendorBadge: "",
      prioritySearch: true,
      dedicatedSupport: false,
      earlyAccess: false,
      commissionReduction: 1.0,
      featuredSlotGuaranteed: false,
      permanentSponsored: false,
      maxSponsoredSlots: 2,
      sortOrder: 3,
      features: [
        "Higher ranking boost",
        "Sponsored placement eligibility",
        "200 product limit",
        "Advanced analytics",
        "Homepage visibility in rotation",
        "Priority search ranking",
      ],
    },
    {
      name: "BUSINESS",
      slug: "business",
      monthlyPrice: 30000,
      yearlyPrice: 300000,
      rankingMultiplier: 2.0,
      productLimit: -1, // unlimited
      sponsoredEligibility: true,
      sponsoredBoost: 50,
      promoCredits: 5,
      homepageVisibility: true,
      advancedAnalytics: true,
      vendorBadge: "Verified Business",
      prioritySearch: true,
      dedicatedSupport: false,
      earlyAccess: false,
      commissionReduction: 2.0,
      featuredSlotGuaranteed: true,
      permanentSponsored: false,
      maxSponsoredSlots: 5,
      sortOrder: 4,
      features: [
        "High ranking boost multiplier",
        "Guaranteed sponsored slots (rotational)",
        "Unlimited products",
        "Full analytics dashboard",
        'Vendor badge ("Verified Business")',
        "Priority in search + category ranking",
      ],
    },
    {
      name: "PREMIUM",
      slug: "premium",
      monthlyPrice: 50000,
      yearlyPrice: 500000,
      rankingMultiplier: 3.0,
      productLimit: -1, // unlimited
      sponsoredEligibility: true,
      sponsoredBoost: 100,
      promoCredits: 10,
      homepageVisibility: true,
      advancedAnalytics: true,
      vendorBadge: "Elite Vendor",
      prioritySearch: true,
      dedicatedSupport: true,
      earlyAccess: true,
      commissionReduction: 3.0,
      featuredSlotGuaranteed: true,
      permanentSponsored: true,
      maxSponsoredSlots: 10,
      sortOrder: 5,
      features: [
        "Highest ranking boost multiplier",
        "Permanent sponsored eligibility",
        "Top homepage placement priority",
        'Featured vendor badge ("Elite Vendor")',
        "Maximum search ranking boost",
        "Dedicated support priority",
        "Early access to platform features",
      ],
    },
  ];
};

module.exports = mongoose.model("SubscriptionPlan", subscriptionPlanSchema);

`


# FILE: models\subSubCategory.js

`javascript
const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const subSubCategorySchema = new Schema({
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  imageUrl: { type: String }, // Make imageUrl optional
  subCategory: { type: Schema.Types.ObjectId, ref: 'SubCategory', required: true }
});

module.exports = mongoose.model('SubSubCategory', subSubCategorySchema);

`


# FILE: models\userModel.js

`javascript
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const validator = require("validator");

const userSchema = new mongoose.Schema(
  {
    clerkUserId: {
      type: String,
      unique: true,
      sparse: true,
    },
    name: {
      type: String,
      required: [true, "Please enter a name"],
    },
    email: {
      type: String,
      required: [true, "Please enter an email"],
      unique: true,
      validate: [validator.isEmail, "Please enter a valid email"],
    },
    password: {
      type: String,
      required: false, // Allow Google users to skip password
      validate: {
        validator: function (value) {
          // Only validate length if password is provided
          return !value || value.length >= 6;
        },
        message: "Minimum password length is 6 characters",
      },
    },
    
    phoneNumber: {
      type: String,
      default: 72000000
    },
    addresses: [
      {
        deliveryType: { type: String, enum: ["campus", "external"], default: "external" },
        country: String,
        state: String,
        city: String,
        street: String,
        zipCode: Number,
        addressType: String,
        hostelName: String,
        roomNumber: String,
        phoneNumber: String,
        landmark: String,
        isDefault: { type: Boolean, default: false },
      },
    ],
    role: {
      type: String,
      default: "user",
    },
    followingVendors: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Vendor'
      }
    ],
    avatar: {
      public_id: {
        type: String,
        required: true,
      },
      url: {
        type: String,
        required: true,
      },
    },
    // Payment method - only stores a reference/token, never raw card details
    paymentMethod: {
      type: { type: String, enum: ["card", "bank", "paystack", "stripe", ""], default: "" },
      lastFour: { type: String, default: "" },
      cardBrand: { type: String, default: "" },
      expiryMonth: { type: String, default: "" },
      expiryYear: { type: String, default: "" },
      paystackAuthorization: { type: Object, default: null },
      stripePaymentMethodId: { type: String, default: "" },
    },
    // Referral system
    referralCode: {
      type: String,
      unique: true,
      sparse: true,
    },
    referredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },

    resetPasswordToken: String,
    resetPasswordExpire: Date,
    
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Pre-save middleware to hash password
userSchema.pre('save', async function (next) {
  if (!this.isModified('password') || !this.password) {
    return next();
  }

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare user entered password to hashed password in database
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model("User", userSchema);

`


# FILE: models\vendorApplicationModel.js

`javascript
const mongoose = require("mongoose");

const vendorApplicationSchema = new mongoose.Schema({
  vendorType: { 
    type: String, 
    enum: ["student", "external", "company", "organization", "faculty"], 
    default: "student" 
  },
  
  // Base fields
  clerkUserId: { type: String, sparse: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: false },
  fullName: { type: String, required: true },
  phoneNumber: { type: String, required: true },
  email: { type: String }, // For external vendors
  
  // Student Vendor fields
  matricNumber: { type: String, unique: true, sparse: true },
  department: { type: String },
  level: { type: String },
  faculty: { type: String },
  studentIdCard: {
    url: { type: String },
    publicId: { type: String },
    mimeType: { type: String },
    originalName: { type: String },
    fileSize: { type: Number },
  },
  selfieHoldingId: {
    url: { type: String },
    publicId: { type: String },
    mimeType: { type: String },
    originalName: { type: String },
    fileSize: { type: Number },
  },

  // External Vendor fields
  businessName: { type: String },
  businessType: { type: String },
  cacNumber: { type: String },
  socialMediaUrl: { type: String },
  governmentId: {
    url: { type: String },
    publicId: { type: String },
    mimeType: { type: String },
    originalName: { type: String },
    fileSize: { type: Number },
  },
  utilityBill: {
    url: { type: String },
    publicId: { type: String },
    mimeType: { type: String },
    originalName: { type: String },
    fileSize: { type: Number },
  },
  cacCertificate: {
    url: { type: String },
    publicId: { type: String },
    mimeType: { type: String },
    originalName: { type: String },
    fileSize: { type: Number },
  },

  // Payment
  registrationFee: {
    amount: { type: Number }, // Set dynamically based on vendorType
    currency: { type: String, default: "NGN" },
    paystackReference: { type: String },
    paidAt: { type: Date },
    status: { type: String, enum: ["pending", "paid", "failed", "refunded"], default: "pending" },
  },
  // Status and Review
  status: {
    type: String,
    enum: ["pending_payment", "payment_received", "pending_verification", "needs_more_info", "approved", "rejected"],
    default: "pending_payment",
  },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Admin" },
  reviewedAt: { type: Date },
  rejectionReason: { type: String },
  adminNotes: { type: String },
  verificationNotes: { type: String }, // Used when asking for more info
  // Timelines
  statusHistory: [{
    status: String,
    changedBy: { type: mongoose.Schema.Types.ObjectId, refPath: "statusHistory.changedByModel" },
    changedByModel: { type: String, enum: ["Admin", "User", "System"] },
    note: String,
    changedAt: { type: Date, default: Date.now },
  }],
  submittedAt: { type: Date },
  createdAt: { type: Date, default: Date.now },
}, { timestamps: true });

vendorApplicationSchema.index({ status: 1, createdAt: -1 });



module.exports = mongoose.model("VendorApplication", vendorApplicationSchema);

`


# FILE: models\vendorModel.js

`javascript
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const validator = require('validator');

const vendorSchema = new mongoose.Schema(
  {
    clerkUserId: {
      type: String,
      unique: true,
      sparse: true,
    },
    name: {
      type: String,
      required: [true, 'Please enter a name'],
      trim: true,
    },

    email: {
      type: String,
      required: [true, 'Please enter an email'],
      unique: true,
      lowercase: true,
      trim: true,
      validate: [validator.isEmail, 'Please enter a valid email'],
    },

    password: {
      type: String,
      required: false, // Optional due to Clerk integration
      minlength: [6, 'Minimum password length is 6 characters'],
    },

    description: {
      type: String,
      default: '',
    },

    address: {
      type: String,
      default: "",
      trim: true,
    },

    phoneNumber: {
      type: String,
      required: true,
      trim: true,
    },
    storeNameColor: {
      type: String,
      default: "#111827", // Default tailwind gray-900
    },

    role: {
      type: String,
      default: 'Vendor',
    },

    avatar: {
      url: { type: String, default: '' },
      public_id: { type: String, default: '' },
    },

    banner: {
      url: { type: String, default: '' },
      public_id: { type: String, default: '' },
    },

    followers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    ],

    vendorType: { 
      type: String, 
      enum: ["student", "external", "company", "organization", "faculty"], 
      default: "student" 
    },
    matricNumber: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },

    department: {
      type: String,
      trim: true,
    },
    level: { type: String, trim: true },
    faculty: { type: String, trim: true },
    selfieHoldingId: {
      url: { type: String, default: '' },
      public_id: { type: String, default: '' },
    },
    businessName: { type: String, trim: true },
    businessType: { type: String, trim: true },
    cacNumber: { type: String, trim: true },
    socialMediaUrl: { type: String, trim: true },
    governmentId: {
      url: { type: String, default: '' },
      public_id: { type: String, default: '' },
    },
    guarantorName: { type: String }, guarantorPhone: { type: String }, guarantorRelationship: { type: String }, utilityBill: {
      url: { type: String, default: '' },
      public_id: { type: String, default: '' },
    },
    cacCertificate: {
      url: { type: String, default: '' },
      public_id: { type: String, default: '' },
    },

    studentIdCard: {
      url: { type: String, default: '' },
      public_id: { type: String, default: '' },
    },

    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },

    isVerified: {
      type: Boolean,
      default: false,
      index: true,
    },

    // ── Official University Store Fields (Phase 2) ──────────────────────────
    // When isSystemVendor is true, this vendor represents an official university
    // store (e.g. ABUAD Supply, Bookshop, ICT Centre). These accounts are seeded
    // at server startup, cannot be deleted, and do not require registration fees.
    isSystemVendor: {
      type: Boolean,
      default: false,
      index: true,
    },

    // storeType identifies which official store this is, enabling multi-store
    // support. Future stores (Bookshop, ICT, Medical Centre) simply get a new slug.
    storeType: {
      type: String,
      enum: [
        null, // null = regular vendor
        'abuad_supply',
        'bookshop',
        'ict_centre',
        'medical_centre',
        'admissions',
        'hostels',
      ],
      default: null,
    },

    // Human-readable display config for the official store badge and label
    officialStoreConfig: {
      displayName: { type: String }, // e.g. "ABUAD Supply"
      tagline: { type: String },     // e.g. "Sold directly by the university"
      logoUrl: { type: String },
      accentColor: { type: String, default: '#1a56db' },
      isLocked: { type: Boolean, default: true }, // prevents admin deletion
    },
    // ───────────────────────────────────────────────────────────────────────

    rejectionReason: {
      type: String,
      default: null,
    },

    registrationFeePaid: {
      type: Boolean,
      default: false,
    },

    paystackReference: {
      type: String,
      default: null,
    },

    subscription: {
      plan: {
        type: String,
        default: 'starter',
      },
      price: {
        type: Number,
        default: 25000,
      },
      status: {
        type: String,
        enum: ['active', 'inactive', 'expired'],
        default: 'inactive',
      },
      startDate: {
        type: Date,
        default: null,
      },
      expiresAt: {
        type: Date,
        default: null,
      },
    },

    promoCredits: {
      type: Number,
      default: 0,
      min: 0,
    },

    zipCode: {
      type: String,
      default: "",
      trim: true,
    },

    vendorBankInfo: {
      accountHolderName: { type: String, default: '' },
      bankName: { type: String, default: '' },
      bankAccountNumber: { type: String, default: '' },
      iban: { type: String, default: '' },
      recipientCode: { type: String, default: '' },
    },
    bankDetailsLastUpdatedAt: { type: Date },

    isBlocked: {
      type: Boolean,
      default: false,
    },

    resetPasswordToken: String,
    resetPasswordExpire: Date,
  },
  { timestamps: true }
);

vendorSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

vendorSchema.statics.login = async function (email, password) {
  if (!email || !password) {
    throw Error('All fields must be filled');
  }

  const user = await this.findOne({ email });

  if (!user) {
    throw Error('Incorrect email');
  }

  const match = await bcrypt.compare(password, user.password);
  if (!match) {
    throw Error('Incorrect password');
  }

  return user;
};

module.exports = mongoose.model('Vendor', vendorSchema);

`


# FILE: models\vendorNotificationModel.js

`javascript
const mongoose = require("mongoose");

const vendorNotificationSchema = new mongoose.Schema(
  {
    vendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vendor",
      required: true,
    },
    type: {
      type: String,
      required: true,
      enum: [
        "new_order", "refund_request", "product_review", "account_approved",
        "payment_rejected", "payment_approved", "withdrawal_approved",
        "withdrawal_rejected", "subscription_expired", "subscription_activated", "system_alert",
      ],
    },
    message: {
      type: String,
      required: true,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("VendorNotification", vendorNotificationSchema);

`


# FILE: models\vendorPaymentModel.js

`javascript
const mongoose = require('mongoose');

const vendorPaymentSchema = new mongoose.Schema(
  {
    vendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      required: true,
    },
    
    type: {
      type: String,
      enum: ['registration_fee', 'subscription'],
      default: 'registration_fee',
    },

    amount: {
      type: Number,
      required: true,
    },

    currency: {
      type: String,
      default: 'NGN',
    },

    paystackReference: {
      type: String,
      required: true,
      unique: true,
    },

    paymentStatus: {
      type: String,
      enum: ['pending', 'completed', 'failed'],
      default: 'pending',
    },

    approvalStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },

    rejectionReason: {
      type: String,
      default: null,
    },

    approvedAt: {
      type: Date,
      default: null,
    },

    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
      default: null,
    },
    subscription: {
      status: {
      type: String,
      enum: ['inactive', 'active', 'expired', 'cancelled'],
      default: 'inactive',
    },
    plan: {
      type: String,
      enum: ['intro-3-months', 'standard'],
      default: 'intro-3-months',
      },
    startDate: Date,
    expiresAt: Date,
    autoRenew: { type: Boolean, default: false },
  },

    paystackResponse: {
      type: Object,
      default: {},
    },

    metadata: {
      vendorEmail: String,
      vendorName: String,
      paymentCycle: String,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('VendorPayment', vendorPaymentSchema);

`


# FILE: models\vendorSubscriptionModel.js

`javascript
const mongoose = require("mongoose");

const vendorSubscriptionSchema = new mongoose.Schema(
  {
    vendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vendor",
      required: true,
      unique: true,
    },
    plan: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SubscriptionPlan",
      required: true,
    },
    planSlug: {
      type: String,
      required: true,
      enum: ["free", "starter", "growth", "business", "premium"],
      default: "free",
    },
    status: {
      type: String,
      enum: ["active", "inactive", "expired", "cancelled", "suspended", "grace_period"],
      default: "inactive",
    },
    billingCycle: {
      type: String,
      enum: ["monthly", "yearly"],
      default: "monthly",
    },
    startDate: {
      type: Date,
      default: null,
    },
    expiresAt: {
      type: Date,
      default: null,
    },
    gracePeriodEndsAt: {
      type: Date,
      default: null,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    autoRenew: {
      type: Boolean,
      default: true,
    },
    paystackSubscriptionCode: {
      type: String,
      default: null,
    },
    lastPaymentReference: {
      type: String,
      default: null,
    },
    lastPaymentDate: {
      type: Date,
      default: null,
    },
    usage: {
      currentProducts: {
        type: Number,
        default: 0,
      },
      currentSponsored: {
        type: Number,
        default: 0,
      },
      totalSpent: {
        type: Number,
        default: 0,
      },
    },
    productLimits: {
      maxProducts: { type: Number, default: 10 },
      maxSponsoredSlots: { type: Number, default: 0 },
    },
    features: {
      sponsoredEligibility: { type: Boolean, default: false },
      homepageVisibility: { type: Boolean, default: false },
      advancedAnalytics: { type: Boolean, default: false },
      prioritySearch: { type: Boolean, default: false },
      dedicatedSupport: { type: Boolean, default: false },
      earlyAccess: { type: Boolean, default: false },
      featuredSlotGuaranteed: { type: Boolean, default: false },
      permanentSponsored: { type: Boolean, default: false },
    },
    previousPlan: {
      slug: { type: String, default: null },
      name: { type: String, default: null },
    },
    downgradeScheduled: {
      toPlan: { type: String, default: null },
      atDate: { type: Date, default: null },
    },
    metadata: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

vendorSubscriptionSchema.index({ status: 1, expiresAt: 1 });
vendorSubscriptionSchema.index({ planSlug: 1, status: 1 });

module.exports = mongoose.model("VendorSubscription", vendorSubscriptionSchema);

`


# FILE: models\walletModel.js

`javascript
const mongoose = require("mongoose");

const walletSchema = new mongoose.Schema({
  vendor: { type: mongoose.Schema.Types.ObjectId, ref: "Vendor", required: true, unique: true },
  balance: { type: Number, default: 0 },
  pendingBalance: { type: Number, default: 0 }, // earnings not yet available
  availableBalance: { type: Number, default: 0 }, // earnings ready for withdrawal
  totalEarned: { type: Number, default: 0 },
  totalWithdrawn: { type: Number, default: 0 },
  totalCommissionDeducted: { type: Number, default: 0 },
  currency: { type: String, default: "NGN" },
  isActive: { type: Boolean, default: true },
  lastTransactionAt: { type: Date },
}, { timestamps: true });

// Update balance fields before save
walletSchema.pre("save", function (next) {
  // Use getter-safe values. If this is a new doc with defaults, availableBalance 
  // computed here will be 0-0=0 which is correct.
  if (this.isModified("balance") || this.isModified("pendingBalance")) {
    this.availableBalance = Math.max(0, this.balance - this.pendingBalance);
  }
  next();
});

const Wallet = mongoose.model("Wallet", walletSchema);

module.exports = Wallet;

`


# FILE: models\walletTransactionModel.js

`javascript
const mongoose = require("mongoose");

const walletTransactionSchema = new mongoose.Schema({
  walletId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Wallet",
    required: true,
    index: true,
  },
  type: {
    type: String,
    enum: ["sale", "commission", "withdrawal", "refund", "adjustment", "sponsored_fee", "registration_fee", "payout"],
    required: true,
  },
  amount: { type: Number, required: true }, // Negative for deductions, positive for additions
  fee: { type: Number, default: 0 },
  netAmount: { type: Number, required: true },
  referenceId: { type: String, index: true }, // Order ID, Withdrawal ID, etc.
  description: { type: String },
  status: {
    type: String,
    enum: ["pending", "cleared", "failed", "cancelled", "completed"],
    default: "pending", 
  },
  balanceAfter: { type: Number }, // Snapshot of balance after transaction
  metadata: { type: mongoose.Schema.Types.Mixed },
}, { timestamps: true });

walletTransactionSchema.index({ walletId: 1, createdAt: -1 });
walletTransactionSchema.index({ type: 1 });
walletTransactionSchema.index({ status: 1 });

module.exports = mongoose.model("WalletTransaction", walletTransactionSchema);

`


# FILE: models\warehouseModel.js

`javascript
const mongoose = require("mongoose");

const warehouseSchema = new mongoose.Schema({
  name: { type: String, required: true },
  vendor: { type: mongoose.Schema.Types.ObjectId, ref: "Vendor", required: true },
  location: {
    address: String,
    city: String,
    state: String,
    country: { type: String, default: "NG" },
    zipCode: String,
    lat: Number,
    lng: Number,
  },
  isPrimary: { type: Boolean, default: false },
  status: { type: String, enum: ["active", "inactive"], default: "active" },
  contactPerson: { name: String, phone: String, email: String },
}, { timestamps: true });

warehouseSchema.index({ vendor: 1 });
warehouseSchema.index({ vendor: 1, isPrimary: 1 });

module.exports = mongoose.model("Warehouse", warehouseSchema);

`


# FILE: models\wishlistModel.js

`javascript
const mongoose = require("mongoose");

const wishlistItemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
  variant: { type: mongoose.Schema.Types.ObjectId, ref: "ProductVariant" },
  addedAt: { type: Date, default: Date.now },
});

const wishlistSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  items: [wishlistItemSchema],
  isPublic: { type: Boolean, default: false },
}, { timestamps: true });

wishlistSchema.index({ user: 1 }, { unique: true });

module.exports = mongoose.model("Wishlist", wishlistSchema);

`


# FILE: models\withdrawalRequestModel.js

`javascript
const mongoose = require("mongoose");

const withdrawalRequestSchema = new mongoose.Schema({
  vendorId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: "Vendor", 
    required: true,
    index: true
  },
  amount: { type: Number, required: true },
  fee: { type: Number, default: 0 },
  netAmount: { type: Number },
  
  // Snapshot at time of request, do NOT just link in case they change it later
  bankAccountDetails: {
    accountName: { type: String },
    bankName: { type: String },
    accountNumber: { type: String },
    recipientCode: { type: String },
  },
  
  status: {
    type: String,
    enum: ["pending", "processing", "approved", "paid", "failed", "cancelled"],
    default: "pending",
  },
  paystackTransferId: { type: String },
  adminNotes: { type: String },
  
  processedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Admin" },
  processedAt: { type: Date },
  reference: { type: String },
  metadata: { type: mongoose.Schema.Types.Mixed },
}, { timestamps: true });

withdrawalRequestSchema.index({ vendorId: 1, status: 1 });
withdrawalRequestSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model("WithdrawalRequest", withdrawalRequestSchema);

`


# FILE: routes\adminFinanceRoutes.js

`javascript
const express = require('express');
const router = express.Router();
const { 
  getFinanceSummary, 
  getWithdrawalRequests, 
  getLedger, 
  approveWithdrawal, 
  rejectWithdrawal, 
  bulkApproveWithdrawals, 
  forceReverseTransaction 
} = require('../controllers/adminFinanceController');

const { isAdmin, requireSuperAdmin } = require('../middleware/authMiddleware');

router.use(isAdmin);

router.get('/summary', getFinanceSummary);
router.get('/withdrawal-requests', getWithdrawalRequests);
router.get('/transactions', getLedger);

router.post('/withdrawals/:id/approve', approveWithdrawal);
router.post('/withdrawals/:id/reject', rejectWithdrawal);
router.post('/withdrawals/bulk-approve', bulkApproveWithdrawals);

router.post('/transactions/:id/force-reverse', requireSuperAdmin, forceReverseTransaction);

module.exports = router;

`


# FILE: routes\adminRoutes.js

`javascript
const express = require("express");
const { isAdmin } = require("../middleware/authMiddleware"); 
const path = require('path');
const multer = require('multer');
const { AUTH_MESSAGES } = require("../utils/errorMessages");
const {
     registerAdmin, 
    loginAdmin, 
    forgotPasswordAdmin,
    resetPasswordAdmin,
    getAdminProfile,
    updateAdminProfile,
    logoutAdmin,
    getAllUsers, 
    getUserById,
    updateUser, 
    deleteUser, 
    getAllVendors,
    getVendorById, 
    updateVendor, 
    deleteVendor, 
    blockVendor,
    unblockVendor,
    getAllProducts,
    createProduct,
    getProductById,
    editProduct,
    deleteProduct,
    archiveOfficialProduct,
    publishOfficialProduct,
    duplicateOfficialProduct,
    getOfficialProductAnalytics,
    getAllOrders,
    getOrderById,
    deleteOrder,
    updateOrderStatus,
    updateOrder,
    getUserOrders,
    getAllCategories,
    addCategory,
    getCategoryById,
    editCategory,
    deleteCategory,
    getAllSubCategories,
    createSubCategory,
    getSubCategoryById,
    updateSubCategory,
    deleteSubCategory,
    getAllSubSubCategories,
    createSubSubCategory,
    getSubSubCategoryById,
    updateSubSubCategory,
    deleteSubSubCategory,
    getAllCoupons,
    getCouponById,
    addCoupon,
    updateCoupon,
    deleteCoupon,
    createSale,
    getAllSales,
    getSaleById,
    updateSale,
    deleteSale,
    createBrand,
    getAllBrands,
    getBrandById,
    updateBrand,
    deleteBrand,
    updateAdminSecurity,
    getAdminDashboardStats,
    getWeeklyTrends,
    getAnalyticsOverview,
    getAdminNotificationCount,
    getAdminNotifications,
    markNotificationAsRead,
    deleteAdminNotification,
    getPendingVendorPayments,
    getAllVendorPayments,
    getVendorPaymentById,
    approveVendorPayment,
    rejectVendorPayment,
    getVendorPaymentStats,
    getVendorsPendingApproval,
    getCurrentAdmin,
    linkAdminClerkId,
 } = require("../controllers/adminController");

const {
  getAdminConversations,
  startAdminVendorConversation,
  getAdminConversationById,
  adminSendMessage,
  adminGetMessages,
} = require("../controllers/conversationController");

// Import admin subscription controller
const {
  getAllPlans,
  createPlan,
  updatePlan,
  deletePlan,
  getAllVendorSubscriptions,
  getVendorSubscriptionById,
  adminUpdateVendorSubscription,
  forceDowngrade,
  suspendSubscription,
  getRevenueAnalytics,
  getSubscriptionHistory,
  getSubscriptionDashboardStats,
} = require("../controllers/adminSubscriptionController");

const router = express.Router();

// ─── Clerk-synced admin endpoints ────────────────────────────────────────────
router.get("/me", isAdmin, getCurrentAdmin);
router.post("/link-clerk", linkAdminClerkId);

// ─── Existing admin routes ────────────────────────────────────────────────────
router.get("/profile", isAdmin, getAdminProfile); 
router.put("/profile", isAdmin, updateAdminProfile);

// User Management
router.get("/users", isAdmin, getAllUsers);
router.get("/users/:id", isAdmin, getUserById);
router.put("/users/:id", isAdmin, updateUser);
router.delete("/users/:id", isAdmin, deleteUser);

// Vendor Management
router.get("/vendors", isAdmin, getAllVendors);
router.get("/vendors/pending-approval", isAdmin, getVendorsPendingApproval);
router.get("/vendors/:id", isAdmin, getVendorById);
router.put("/vendors/:id", isAdmin, updateVendor);
router.delete("/vendors/:id", isAdmin, deleteVendor);
router.patch("/vendors/:id/block", isAdmin, blockVendor);  
router.patch("/vendors/:id/unblock", isAdmin, unblockVendor);  

// ========== ADMIN CONVERSATIONS & MESSAGES ==========
// Get all conversations for admin (inbox)
router.get("/conversations", isAdmin, getAdminConversations);
// Start a conversation with a specific vendor
router.post("/conversations/start", isAdmin, startAdminVendorConversation);
// Get a single conversation by ID (with messages)
router.get("/conversations/:id", isAdmin, getAdminConversationById);
// Get all messages in a conversation (marks as read)
router.get("/messages/:conversationId", isAdmin, adminGetMessages);
// Send a new message in a conversation (HTTP fallback when socket unavailable)
router.post("/messages/:conversationId", isAdmin, adminSendMessage);

// Order Management
router.get("/orders", isAdmin, getAllOrders);
router.get("/orders/:id", isAdmin, getOrderById);
router.get("/orders/user/:userId", isAdmin, getUserOrders);  
router.put("/orders/:id/status", isAdmin, updateOrderStatus);
router.put("/orders/:id", isAdmin, updateOrder);

router.delete("/orders/:id", isAdmin, deleteOrder);

// Configure multer to use memory storage
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 5,
  },
  fileFilter: function (req, file, cb) {
    const filetypes = /jpeg|jpg|png/;
    const isValid = filetypes.test(path.extname(file.originalname).toLowerCase()) && filetypes.test(file.mimetype);
    cb(isValid ? null : new Error("Only images are allowed"), isValid);
  },
});

// Product Management
router.get("/products", isAdmin, getAllProducts);
router.post("/products", isAdmin, upload.array("images", 5), createProduct);
router.get("/products/:id", isAdmin, getProductById);
router.put("/products/:id", isAdmin, editProduct);
router.delete("/products/:id", isAdmin, deleteProduct);

// Phase 2: Official Product Management
router.get("/official-products/analytics", isAdmin, getOfficialProductAnalytics);
router.patch("/official-products/:id/archive", isAdmin, archiveOfficialProduct);
router.patch("/official-products/:id/publish", isAdmin, publishOfficialProduct);
router.post("/official-products/:id/duplicate", isAdmin, duplicateOfficialProduct);

// Phase 2: Dynamic Badge Management
const badgeService = require("../services/badgeService");
router.post("/products/:id/badges", isAdmin, async (req, res) => {
  const { badge } = req.body;
  if (!badge) return res.status(400).json({ message: "badge is required" });
  const product = await badgeService.addBadge(req.params.id, badge);
  if (!product) return res.status(404).json({ message: "Product not found" });
  res.json({ success: true, badges: product.badges });
});
router.delete("/products/:id/badges/:badge", isAdmin, async (req, res) => {
  const product = await badgeService.removeBadge(req.params.id, req.params.badge);
  if (!product) return res.status(404).json({ message: "Product not found" });
  res.json({ success: true, badges: product.badges });
});
router.post("/badges/refresh-all", isAdmin, async (req, res) => {
  const stats = await badgeService.refreshAllBadges();
  res.json({ success: true, ...stats });
});

// Category Management
router.get("/categories", isAdmin, getAllCategories);
router.post("/categories", isAdmin, addCategory);
router.get("/categories/:id", isAdmin, getCategoryById);
router.put("/categories/:id", isAdmin, editCategory);
router.delete("/categories/:id", isAdmin, deleteCategory);

// SubCategory Management
router.get("/subcategories", isAdmin, getAllSubCategories);
router.post("/subcategories", isAdmin, createSubCategory);
router.get("/subcategories/:id", isAdmin, getSubCategoryById);
router.put("/subcategories/:id", isAdmin, updateSubCategory);
router.delete("/subcategories/:id", isAdmin, deleteSubCategory);

// Sub-SubCategory Management
router.get("/subsubcategories", isAdmin, getAllSubSubCategories);
router.post("/subsubcategories", isAdmin, createSubSubCategory);
router.get("/subsubcategories/:id", isAdmin, getSubSubCategoryById);
router.put("/subsubcategories/:id", isAdmin, updateSubSubCategory); 
router.delete("/subsubcategories/:id", isAdmin, deleteSubSubCategory);

// Coupon Management
router.get("/coupons", isAdmin, getAllCoupons);
router.get("/coupons/:id", isAdmin, getCouponById);
router.post("/coupons", isAdmin, addCoupon);
router.put("/coupons/:id", isAdmin, updateCoupon);
router.delete("/coupons/:id", isAdmin, deleteCoupon);

// Sale Management
router.post("/sales", isAdmin, upload.array("images", 5), createSale);
router.get("/sales", isAdmin, getAllSales);
router.get("/sales/:id", isAdmin, getSaleById);
router.put("/sales/:id", isAdmin, updateSale);
router.delete("/sales/:id", isAdmin, deleteSale);

// Brand Routes (admin only)
router.post('/brands', isAdmin, createBrand);
router.get('/brands', isAdmin, getAllBrands);
router.get('/brands/:id', isAdmin, getBrandById);
router.put('/brands/:id', isAdmin, updateBrand);
router.delete('/brands/:id', isAdmin, deleteBrand);

// Refund Management

router.put("/security", isAdmin, updateAdminSecurity);

router.get("/dashboard", isAdmin, getAdminDashboardStats);

router.get("/analytics/weekly-trends", isAdmin, getWeeklyTrends);
router.get("/analytics/overview", isAdmin, getAnalyticsOverview);

//Notifications
router.get("/notifications/count", isAdmin, getAdminNotificationCount);
router.get("/notifications", isAdmin, getAdminNotifications);
router.put("/notifications/:id/read", isAdmin, markNotificationAsRead);
router.delete("/notifications/:id", isAdmin, deleteAdminNotification);

// ---------- VENDOR PAYMENT MANAGEMENT ----------
// Get all pending vendor payments
router.get("/vendor-payments/pending", isAdmin, getPendingVendorPayments);

// Get all vendor payments with filters
router.get("/vendor-payments", isAdmin, getAllVendorPayments);

// Get vendor payment statistics
router.get("/vendor-payments/stats", isAdmin, getVendorPaymentStats);

// Get single vendor payment
router.get("/vendor-payments/:id", isAdmin, getVendorPaymentById);

// Approve vendor payment (also approves vendor account)
router.post("/vendor-payments/:id/approve", isAdmin, approveVendorPayment);

// Reject vendor payment
router.post("/vendor-payments/:id/reject", isAdmin, rejectVendorPayment);

// ========== ADMIN SUBSCRIPTION MANAGEMENT ==========

// Subscription Dashboard & Analytics
router.get("/subscription-stats", isAdmin, getSubscriptionDashboardStats);
router.get("/subscription-analytics", isAdmin, getRevenueAnalytics);
router.get("/subscription-history", isAdmin, getSubscriptionHistory);

// Subscription Plans
router.get("/subscription-plans", isAdmin, getAllPlans);
router.post("/subscription-plans", isAdmin, createPlan);
router.put("/subscription-plans/:id", isAdmin, updatePlan);
router.delete("/subscription-plans/:id", isAdmin, deletePlan);

// Vendor Subscriptions
router.get("/vendor-subscriptions", isAdmin, getAllVendorSubscriptions);
router.get("/vendor-subscriptions/:id", isAdmin, getVendorSubscriptionById);
router.put("/vendor-subscriptions/:id", isAdmin, adminUpdateVendorSubscription);
router.post("/vendor-subscriptions/:id/force-downgrade", isAdmin, forceDowngrade);
router.post("/vendor-subscriptions/:id/suspend", isAdmin, suspendSubscription);

// ── Review Moderation (spec §14.3) ──────────────────────────────────────────
const { adminGetAllReviews, adminModerateReview } = require('../controllers/productController');
router.get("/reviews", isAdmin, adminGetAllReviews);
router.put("/reviews/:productId/:reviewId", isAdmin, adminModerateReview);

// ========== NEW FEATURE ADMIN ROUTES ==========

// Import new controllers
const { adminGetAllReports, adminGetReportById, adminReviewReport } = require('../controllers/reportController');

const { adminGetAllDisputes, adminDecideDispute, adminEscalateDispute } = require('../controllers/disputeController');
const { adminGetAllCustomerWallets, adminAdjustCustomerWallet } = require('../controllers/customerWalletController');
const { adminGetAllLoyalty, adminAdjustLoyalty } = require('../controllers/loyaltyController');
const { adminGetReferrals } = require('../controllers/referralController');
const {
  createService,
  updateService,
  deleteService,
  toggleServiceStatus,
  getAllServicesAdmin,
} = require('../controllers/adminServiceController');

// Reports (Trust & Safety)
router.get('/reports', isAdmin, adminGetAllReports);
router.get('/reports/:id', isAdmin, adminGetReportById);
router.put('/reports/:id', isAdmin, adminReviewReport);



// Disputes
router.get('/disputes', isAdmin, adminGetAllDisputes);
router.put('/disputes/:id/decide', isAdmin, adminDecideDispute);
router.put('/disputes/:id/escalate', isAdmin, adminEscalateDispute);

// Customer Wallets
router.get('/customer-wallets', isAdmin, adminGetAllCustomerWallets);
router.put('/customer-wallets/:id/adjust', isAdmin, adminAdjustCustomerWallet);

// Loyalty
router.get('/loyalty', isAdmin, adminGetAllLoyalty);
router.put('/loyalty/:id/adjust', isAdmin, adminAdjustLoyalty);

// Referrals
router.get('/referrals', isAdmin, adminGetReferrals);

// Campus Services
router.get('/services', isAdmin, getAllServicesAdmin);
router.post('/services', isAdmin, upload.array('images', 5), createService);
router.put('/services/:id', isAdmin, upload.array('images', 5), updateService);
router.delete('/services/:id', isAdmin, deleteService);
router.patch('/services/:id/toggle', isAdmin, toggleServiceStatus);

module.exports = router;


`


# FILE: routes\adminSubscriptionRoutes.js

`javascript
const express = require("express");
const router = express.Router();
const { isAdmin } = require("../middleware/authMiddleware");
const {
  getAllPlans,
  createPlan,
  updatePlan,
  deletePlan,
  getAllVendorSubscriptions,
  getVendorSubscriptionById,
  adminUpdateVendorSubscription,
  forceDowngrade,
  suspendSubscription,
  getRevenueAnalytics,
  getSubscriptionHistory,
  getSubscriptionDashboardStats,
} = require("../controllers/adminSubscriptionController");

// Plan management
router.get("/plans", isAdmin, getAllPlans);
router.post("/plans", isAdmin, createPlan);
router.put("/plans/:id", isAdmin, updatePlan);
router.delete("/plans/:id", isAdmin, deletePlan);

// Vendor subscriptions
router.get("/vendor-subscriptions", isAdmin, getAllVendorSubscriptions);
router.get("/vendor-subscriptions/:id", isAdmin, getVendorSubscriptionById);
router.put("/vendor-subscriptions/:id", isAdmin, adminUpdateVendorSubscription);
router.post("/vendor-subscriptions/:id/force-downgrade", isAdmin, forceDowngrade);
router.post("/vendor-subscriptions/:id/suspend", isAdmin, suspendSubscription);

// Analytics
router.get("/revenue-analytics", isAdmin, getRevenueAnalytics);
router.get("/history", isAdmin, getSubscriptionHistory);
router.get("/dashboard-stats", isAdmin, getSubscriptionDashboardStats);

module.exports = router;

`


# FILE: routes\boostRoutes.js

`javascript
const express = require('express');
const router = express.Router();
const { 
  initiateBoostPayment, 
  purchaseBoostWithCredit, 
  cancelBoost, 
  getAdminBoosts, 
  getActiveBoosts 
} = require('../controllers/boostController');
const { isVendor, isAdmin } = require('../middleware/authMiddleware');

// Public route for homepage
router.get('/active', getActiveBoosts);

// Vendor routes
router.post('/initiate', isVendor, initiateBoostPayment);
router.post('/credit', isVendor, purchaseBoostWithCredit);

// Admin routes
router.get('/', isAdmin, getAdminBoosts);
router.post('/:id/cancel', isAdmin, cancelBoost);

module.exports = router;

`


# FILE: routes\brandRoutes.js

`javascript
const express = require('express');
const {
  getAllBrands,
  createBrand,
  getBrandById,
  updateBrand,
  deleteBrand,
} = require('../controllers/brandController');

const router = express.Router();

router.route('/')
  .get(getAllBrands)
  .post(createBrand);

router.route('/:id')
  .get(getBrandById)
  .put(updateBrand)
  .delete(deleteBrand);

module.exports = router;

`


# FILE: routes\categoryRoutes.js

`javascript
const express = require('express');
const router = express.Router();
const {
    createCategory, 
    getCategories, 
    getCategoryById, 
    updateCategory, 
    deleteCategory
} = require('../controllers/mainCategoryController')


router.post('/create-category', createCategory);
router.get('/', getCategories);
router.get('/:id', getCategoryById);
router.put('/:id', updateCategory);
router.delete('/:id', deleteCategory);

module.exports = router;

`


# FILE: routes\clerkWebhookRoutes.js

`javascript
const express = require("express");
const { clerkWebhookHandler } = require("../controllers/clerkWebhookController");

const router = express.Router();

// Clerk webhook expects raw body, which will be handled in server.js
router.post("/", clerkWebhookHandler);

module.exports = router;

`


# FILE: routes\contactRoutes.js

`javascript
const express = require('express');
const router = express.Router();
const nodemailer = require('nodemailer');

router.post('/contact', async (req, res) => {
  const { subject, message } = req.body;

  try {
    const transporter = nodemailer.createTransport({
        service: process.env.SMTP_SERVICE,
        port: Number(process.env.SMTP_PORT) || 465,
        secure: true, // true for 465, false for 587
        auth: {
          user: process.env.SMTP_EMAIL,
          pass: process.env.SMTP_PASSWORD,
        },
      });      

      await transporter.sendMail({
        from: `"Multimart Support" <${process.env.SMTP_EMAIL}>`,
        to: process.env.ADMIN_EMAIL,
        replyTo: req.body.email, // ← this lets admin reply to customer directly
        subject: `Customer Support Request: ${subject}`,
        text: message,
      });
      

    res.status(200).json({ message: 'Email sent successfully.' });
  } catch (error) {
    console.error('Email error:', error);
    res.status(500).json({ message: 'Email sending failed.' });
  }
});

module.exports = router;

`


# FILE: routes\conversationRoutes.js

`javascript
const express = require('express');
const router = express.Router();
const {
  createNewConversation,
  getAllStoreAllConversations,
  getAllUserConversations,
  updateLastMessage,
} = require('../controllers/conversationController');

router.post('/create-new-conversation', createNewConversation);
router.get('/get-all-store-conversations/:id', getAllStoreAllConversations);
router.get('/get-all-user-conversations/:id', getAllUserConversations);
router.put('/update-last-message/:id', updateLastMessage);

module.exports = router;
`


# FILE: routes\couponCodeRoutes.js

`javascript
const express = require('express')
const router = express.Router()
const {
  createCouponCode,
  getAllCouponCodes,
  deleteCouponCode,
  getCouponCodeValue,
  updateCouponCode
} = require('../controllers/couponCodeController')
const { isVendor } = require('../middleware/authMiddleware')

router.post("/create", isVendor, createCouponCode);
router.get("/vendor/:vendorId", isVendor, getAllCouponCodes);
router.get("/:name/value", getCouponCodeValue);
router.delete("/:id", isVendor, deleteCouponCode);
router.put("/:id", isVendor, updateCouponCode);

module.exports = router;

`


# FILE: routes\customerWalletRoutes.js

`javascript
const express = require('express');
const router = express.Router();
const { isAuthenticated } = require('../middleware/authMiddleware');
const {
  getCustomerWallet,
  getWalletTransactions,
  deductFromWallet,
} = require('../controllers/customerWalletController');

router.get('/', isAuthenticated, getCustomerWallet);
router.get('/transactions', isAuthenticated, getWalletTransactions);
router.post('/pay', isAuthenticated, deductFromWallet);

module.exports = router;

`


# FILE: routes\debugRoutes.js

`javascript
const express = require('express');
const router = express.Router();
const VendorApplication = require('../models/vendorApplicationModel');
const Vendor = require('../models/vendorModel');

router.get('/', async (req, res) => {
  try {
    const apps = await VendorApplication.find().populate('user', 'name email');
    const vendors = await Vendor.find();
    
    // Simulate what adminGetApplications does exactly:
    const adminApps = await VendorApplication.find({})
      .populate("user", "name email avatar")
      .sort({ createdAt: -1 })
      .select("-studentIdCard.publicId");
      
    res.json({ appsCount: apps.length, vendorsCount: vendors.length, adminApps });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
module.exports = router;

`


# FILE: routes\deliveryPersonRoutes.js

`javascript
const express = require('express');
const router = express.Router();
const {
  getDeliveryPersonnel,
  createDeliveryPerson,
  updateDeliveryPerson,
  deleteDeliveryPerson,
} = require('../controllers/deliveryPersonController');
const { isAuthenticated: protect, isAdmin: admin } = require('../middleware/authMiddleware');

router.route('/')
  .get(protect, admin, getDeliveryPersonnel)
  .post(protect, admin, createDeliveryPerson);

router.route('/:id')
  .put(protect, admin, updateDeliveryPerson)
  .delete(protect, admin, deleteDeliveryPerson);

module.exports = router;

`


# FILE: routes\disputeRoutes.js

`javascript
const express = require('express');
const router = express.Router();
const { isAuthenticated, isVendor } = require('../middleware/authMiddleware');
const {
  createDispute,
  getCustomerDisputes,
  getVendorDisputes,
  getDisputeById,
  addDisputeMessage,
  vendorRespondToDispute,
} = require('../controllers/disputeController');

router.post('/', isAuthenticated, createDispute);
router.get('/my', isAuthenticated, getCustomerDisputes);
router.get('/vendor', isVendor, getVendorDisputes);
router.get('/:id', isAuthenticated, getDisputeById);
router.post('/:id/message', isAuthenticated, addDisputeMessage);
router.put('/:id/vendor-respond', isVendor, vendorRespondToDispute);

module.exports = router;

`


# FILE: routes\jobRoutes.js

`javascript
const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const multer = require('multer');
const {
  createJob,
  updateJob,
  deleteJob,
  getJobs,
  getJobById,
  applyForJob,
  getJobApplications,
  updateApplicationStatus,
} = require('../controllers/jobController');
const { isAuthenticated, isAdmin } = require('../middleware/authMiddleware');

// In-memory storage for resume uploads (passed to Cloudinary in the controller)
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } }); // 10 MB max

// Rate limiter: max 5 applications per IP per hour
const applyLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  message: { success: false, message: 'Too many applications from this IP, please try again after an hour' },
});

// ── Public routes ─────────────────────────────────────────────────────────────
router.get('/', getJobs);
router.get('/:id', getJobById);

// ── Admin-only routes (must come before /:id to avoid collision) ──────────────
router.get('/admin/applications', isAdmin, getJobApplications);
router.put('/admin/applications/:id', isAdmin, updateApplicationStatus);
router.post('/', isAdmin, createJob);
router.put('/:id', isAdmin, updateJob);
router.delete('/:id', isAdmin, deleteJob);

// ── Authenticated user routes ─────────────────────────────────────────────────
// Supports both file upload (multipart) and JSON body with resumeUrl
router.post('/:id/apply', applyLimiter, isAuthenticated, upload.single('resume'), applyForJob);

module.exports = router;

`


# FILE: routes\loyaltyRoutes.js

`javascript
const express = require('express');
const router = express.Router();
const { isAuthenticated } = require('../middleware/authMiddleware');
const {
  getLoyaltyAccount,
  getLoyaltyTransactions,
  redeemPoints,
} = require('../controllers/loyaltyController');

router.get('/', isAuthenticated, getLoyaltyAccount);
router.get('/transactions', isAuthenticated, getLoyaltyTransactions);
router.post('/redeem', isAuthenticated, redeemPoints);

module.exports = router;

`


# FILE: routes\mainCategoryRoutes.js

`javascript
const express = require('express');
const router = express.Router();
const {
    createCategory, 
    getCategories, 
    getCategoryById, 
    updateCategory, 
    deleteCategory
} = require('../controllers/mainCategoryController')

router.post('/create-category', createCategory);
router.get('/', getCategories);
router.get('/:id', getCategoryById);
router.put('/:id', updateCategory);
router.delete('/:id', deleteCategory);

module.exports = router;

`


# FILE: routes\messageRoutes.js

`javascript
const express = require('express')
const router = express.Router()
const { createNewMessage, getAllMessagesWithConversation } = require('../controllers/messageController')

router.post('/create-new-message', createNewMessage )
router.get('/get-all-messages/:id', getAllMessagesWithConversation)

module.exports = router

`


# FILE: routes\newsletterRoutes.js

`javascript
const express = require('express');
const router = express.Router();
const { subscribe, getSubscribers, unsubscribe } = require('../controllers/newsletterController');
const { isAuthenticated } = require('../middleware/authMiddleware');
const { isAdmin } = require('../middleware/authMiddleware');

// Public
router.post('/subscribe', subscribe);
router.post('/unsubscribe', unsubscribe);

// Admin only
router.get('/subscribers', isAuthenticated, isAdmin, getSubscribers);

module.exports = router;

`


# FILE: routes\orderRoutes.js

`javascript
const express = require("express");
const router = express.Router();
const { 
  getVendorOrders, 
  getMyOrderById, 
  getSingleOrder, 
  updateOrderStatus, 
  deleteOrder, 
  createOrder, 
  getUserOrders,
  getSubOrdersForVendor,
  cancelPendingOrder,
} = require("../controllers/orderController");
const { isVendor, isAuthenticated } = require("../middleware/authMiddleware");

router.post("/", isAuthenticated, createOrder);
router.put("/:orderId/cancel", isAuthenticated, cancelPendingOrder);
router.get("/vendor-orders/:vendorId", isVendor, getVendorOrders);
// Customer route
router.get("/my/:orderId", isAuthenticated, getMyOrderById);
// Vendor route (unchanged)
router.get("/:orderId", isVendor, getSingleOrder);
router.delete("/:orderId", isVendor, deleteOrder);
router.get("/user-orders/:userId", isAuthenticated, getUserOrders);

// ── Sub-order management (spec §13) ──────────────────────────────────────────
// Vendor: Get all sub-orders across all parent orders (for vendor order dashboard)
router.get("/vendor-suborders/all", isVendor, getSubOrdersForVendor);

module.exports = router;


`


# FILE: routes\paystackRoutes.js

`javascript
const express = require('express');
const router = express.Router();

const {
  initializePayment,
  handleWebhook,
  verifyVendorPayment,
  handlePaymentCallback,
  verifyOrderPayment
} = require('../controllers/paystackController');

// Initialize payment
router.post('/initialize', initializePayment);

// Verify vendor payment (API call from frontend)
router.get('/verify-vendor-payment', verifyVendorPayment);

// Payment callback (Redirect from Paystack after payment)
router.get('/callback', handlePaymentCallback);

// Verify order payment (API call from frontend after Paystack inline payment)
router.post('/verify-order-payment', verifyOrderPayment);

// Verify product boost payment (API call from frontend after redirect)
router.get('/verify-boost-payment', require('../controllers/paystackController').verifyBoostPayment);

// Paystack webhook
router.post('/webhook', handleWebhook);

module.exports = router;
`


# FILE: routes\productRoutes.js

`javascript
const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');

const Product = require('../models/productModel');
const {
  createProduct,
  getVendorAllProducts,
  deleteProduct,
  getAllProducts,
  createProductReview,
  getProductById,
  getProductsBySubSubCategory,
  updateProduct,
  getVendorSingleProduct,
  getRankedProducts,
  getOfficialProducts, // Phase 2
  getDiscoverProducts,
  getTrending,
  getBestSellers,
  getTopRated,
  getNewArrivals,
  getRecommendations,
  getSimilarProducts,
  searchProducts,
  getFrequentlyBoughtTogether,
  adminGetAllReviews,
  adminModerateReview,
} = require('../controllers/productController');


const { isVendor, isAuthenticated } = require('../middleware/authMiddleware');
const { requireFeature } = require('../middleware/subscriptionMiddleware');

// Multer memory storage
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024,
    fieldSize: 25 * 1024 * 1024,
    files: 5,
  },
  fileFilter: function (req, file, cb) {
    const filetypes = /jpeg|jpg|png/;
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = filetypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    }
    cb(new Error('Only images are allowed (jpeg, jpg, png)'));
  },
});

// ── Search ─────────────────────────────────────────────────────────────────
router.get('/search', searchProducts);

// ── Ranked product listing (powers the /products page) ────────────────────
// GET /api/products/ranked
// Query params:
//   page, limit, category (id or slug, comma-separated), search,
//   minPrice, maxPrice, rating (1-5), sort, excludeSponsored, brand
//
// MUST stay above /:id so Express doesn't treat "ranked" as a product ID.
router.get('/ranked', getRankedProducts);

// Phase 2: Official store products — GET /api/products/official
// ?storeType=abuad_supply&category=electronics&page=1&limit=20
// Powered by RankingEngine — no manual priority sorting.
// MUST stay above /:id catch-all.
router.get('/official', getOfficialProducts);

// ── Phase 4: Ranking Engine Endpoints ─────────────────────────────────────
router.get('/discover', getDiscoverProducts);
router.get('/trending', getTrending);
router.get('/best-sellers', getBestSellers);
router.get('/top-rated', getTopRated);
router.get('/new-arrivals', getNewArrivals);
router.get('/recommendations', getRecommendations);
router.get('/:id/similar', getSimilarProducts);
router.get('/frequently-bought/:id', getFrequentlyBoughtTogether);


// ── Reviews ───────────────────────────────────────────────────────────────
router.post('/reviews', isAuthenticated, upload.array('images', 5), createProductReview);

// ── Vendor-specific ───────────────────────────────────────────────────────
router.get('/vendor/product/:id', isVendor, getVendorSingleProduct);
router.get('/:vendorId/products', getVendorAllProducts);

// ── Create / update / delete ──────────────────────────────────────────────
router.post(
  '/create-product',
  isVendor,
  upload.array('images', 5),
  requireFeature('featuredSlotGuaranteed', { ifBodyField: 'isFeatured' }),
  requireFeature('sponsoredEligibility', { ifBodyField: 'isSponsored' }),
  createProduct
);
router.put(
  '/update-product/:id',
  isVendor,
  requireFeature('featuredSlotGuaranteed', { ifBodyField: 'isFeatured' }),
  requireFeature('sponsoredEligibility', { ifBodyField: 'isSponsored' }),
  updateProduct
);
router.delete('/:id', isVendor, deleteProduct);

// ── Generic (must stay last) ──────────────────────────────────────────────
router.get('/', async (req, res, next) => {
  if (req.query.subSubCategory) {
    return getProductsBySubSubCategory(req, res, next);
  }
  return getAllProducts(req, res, next);
});

router.get('/:id', getProductById);

module.exports = router;
`


# FILE: routes\referralRoutes.js

`javascript
const express = require('express');
const router = express.Router();
const { isAuthenticated, isAdmin } = require('../middleware/authMiddleware');
const {
  generateReferralCode,
  getReferralStats,
  validateReferralCode,
  applyReferral,
  adminGetReferrals,
} = require('../controllers/referralController');

// User routes
router.post('/generate', isAuthenticated, generateReferralCode);
router.get('/my', isAuthenticated, getReferralStats);
router.get('/validate/:code', validateReferralCode);
router.post('/apply', isAuthenticated, applyReferral);

// Admin routes
router.get('/admin/all', isAdmin, adminGetReferrals);

module.exports = router;

`


# FILE: routes\reportRoutes.js

`javascript
const express = require('express');
const router = express.Router();
const { isAuthenticated, isAdmin } = require('../middleware/authMiddleware');
const { submitReport, getUserReports, adminGetAllReports, adminGetReportById, adminReviewReport } = require('../controllers/reportController');

router.post('/', isAuthenticated, submitReport);
router.get('/my', isAuthenticated, getUserReports);

module.exports = router;

`


# FILE: routes\saleRoutes.js

`javascript
const express = require('express');
const router = express.Router();
const multer = require('multer');
const { createSale, getAllVendorSales, getAllSales, getSingleSale, deleteSale, updateSale, getSingleSaleByVendor } = require('../controllers/saleController');
const { isVendor } = require('../middleware/authMiddleware');

// Multer configuration
const storage = multer.memoryStorage();

const upload = multer({ storage: storage, limits: { fieldSize: 25 * 1024 * 1024 } });


router.post('/create-sale', isVendor, upload.array("images"), createSale);
router.get('/vendor/:id', isVendor, getAllVendorSales); 
router.get('/', getAllSales);
router.get('/:id', getSingleSale); 
router.delete('/sale/:id', isVendor, deleteSale); 
router.put('/sale/:id', isVendor, updateSale);
router.get('/vendor-sale/:id', isVendor, getSingleSaleByVendor); 


module.exports = router;

`


# FILE: routes\serviceRoutes.js

`javascript
const express = require('express');
const router = express.Router();
const {
  getActiveServices,
  getServiceById,
} = require('../controllers/publicServiceController');

router.get('/', getActiveServices);
router.get('/:id', getServiceById);

module.exports = router;

`


# FILE: routes\siteSettingRoutes.js

`javascript
const express = require("express");
const router = express.Router();
const { getPublicSiteSettings, getSiteSettings, updateSiteSettings } = require("../controllers/siteSettingController");
const { isAdmin } = require("../middleware/authMiddleware");

// Multer configuration for file upload
const multer = require("multer");
const storage = multer.memoryStorage();
const upload = multer({ storage });

// Public read-only
router.get("/public", getPublicSiteSettings);

// Admin endpoints
router.get("/", isAdmin, getSiteSettings);
router.put("/", isAdmin, upload.single("logo"), updateSiteSettings);

module.exports = router;

`


# FILE: routes\subCategoryRoutes.js

`javascript
const express = require('express');
const router = express.Router();
const {
    createSubCategory, 
    getSubCategories, 
    getSubCategoryBySlug, 
    updateSubCategory, 
    deleteSubCategory
} = require('../controllers/subCategoryController');

// Define routes
router.get('/', getSubCategories); 
router.get('/:slug', getSubCategoryBySlug);
router.put('/:slug', updateSubCategory); 
router.delete('/:slug', deleteSubCategory); 
router.post('/create-subcategory', createSubCategory);

module.exports = router;

`


# FILE: routes\subscriptionRoutes.js

`javascript
const express = require("express");
const router = express.Router();
const { isVendor } = require("../middleware/authMiddleware");
const {
  getPlans,
  getPlan,
  getMySubscription,
  initiatePayment,
  paymentCallback,
  webhook,
  scheduleDowngrade,
  cancelSubscription,
  getPaymentHistory,
  getSubscriptionHistory,
  initPlans,
} = require("../controllers/subscriptionController");

// Public routes
router.get("/plans", getPlans);
router.get("/plans/:slug", getPlan);

// Vendor routes (protected)
router.get("/my-subscription", isVendor, getMySubscription);
router.post("/initiate-payment", isVendor, initiatePayment);
router.post("/schedule-downgrade", isVendor, scheduleDowngrade);
router.post("/cancel", isVendor, cancelSubscription);
router.get("/payments", isVendor, getPaymentHistory);
router.get("/history", isVendor, getSubscriptionHistory);

// Paystack callback & webhook (no auth — Paystack calls these)
router.get("/callback", paymentCallback);
router.post("/webhook", webhook);

// Admin: init plans
router.post("/init-plans", initPlans);

module.exports = router;

`


# FILE: routes\subSubCategoryRoutes.js

`javascript
const express = require('express');
const router = express.Router();
const { createSubSubcategory, getAllSubSubcategories, getSubSubcategoryById, deleteSubSubCategory, updateSubSubCategory } = require('../controllers/subSubCategoryCtrl');

router.post('/create-sub-subcategory', createSubSubcategory);
router.get('/', getAllSubSubcategories);
router.get('/:id', getSubSubcategoryById);
router.put('/:id', updateSubSubCategory);
router.delete('/:id', deleteSubSubCategory);

module.exports = router;

`


# FILE: routes\superAdminRoutes.js

`javascript
const express = require("express");
const { isAdmin, requireSuperAdmin } = require("../middleware/authMiddleware");
const {
  listAdmins,
  createAdmin,
  updateAdmin,
  deactivateAdmin,
  getPlatformBankInfo,
  upsertPlatformBankInfo,
} = require("../controllers/superAdminController");

const router = express.Router();

// All routes in this file require: (1) a valid admin session via isAdmin,
// and (2) the role === "superadmin" check via requireSuperAdmin.
// isAdmin must come first so req.admin is populated before requireSuperAdmin reads it.
const guard = [isAdmin, requireSuperAdmin];

// ─── Admin Management ─────────────────────────────────────────────────────────
router.get("/admins", guard, listAdmins);
router.post("/admins", guard, createAdmin);
router.put("/admins/:id", guard, updateAdmin);
router.patch("/admins/:id/deactivate", guard, deactivateAdmin);

// ─── Platform Banking ─────────────────────────────────────────────────────────
router.get("/bank-info", guard, getPlatformBankInfo);
router.put("/bank-info", guard, upsertPlatformBankInfo);

module.exports = router;

`


# FILE: routes\uploadRoutes.js

`javascript
import path from 'path';
import multer from 'multer';

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
      cb(null, 'uploads/')
    },
    filename: function (req, file, cb) {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
      const filename = file.originalname.split(".")[0];
      cb(null, filename + '-' + uniqueSuffix + ".png");
    }
  })

  function fileFilter(req, file, cb) {
    const filetypes = /jpe?g|png|webp/;
    const mimetypes = /image\/jpe?g|image\/png|image\/webp/;
  
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = mimetypes.test(file.mimetype);
  
    if (extname && mimetype) {
      cb(null, true);
    } else {
      cb(new Error('Images only!'), false);
    }
  }
  
  const upload = multer({ storage, fileFilter });
  // const uploadSingleImage = upload.single('image');

  // export default router;
`


# FILE: routes\userNotificationRoutes.js

`javascript
const express = require('express');
const router = express.Router();
const { isAuthenticated } = require('../middleware/authMiddleware');
const {
  getUserNotifications,
  getNotificationCount,
  markNotificationRead,
  markAllRead,
  deleteNotification,
} = require('../controllers/userNotificationController');

router.get('/', isAuthenticated, getUserNotifications);
router.get('/count', isAuthenticated, getNotificationCount);
router.put('/read-all', isAuthenticated, markAllRead);
router.put('/:id/read', isAuthenticated, markNotificationRead);
router.delete('/:id', isAuthenticated, deleteNotification);

module.exports = router;

`


# FILE: routes\userRoutes.js

`javascript
const express = require('express');
const router = express.Router();
const {
  updateUserProfile,
  updateUserAvatar,
  addUserAddress,
  deleteUserAddress,
  getUser,
  addPaymentMethod,
  deletePaymentMethod,
  toggleWishlist,
  syncUser,
  getCurrentUser,
  followVendor,
  unfollowVendor,
} = require('../controllers/userController');
const { isAuthenticated } = require('../middleware/authMiddleware');

const multer = require('multer');

const storage = multer.memoryStorage();

const upload = multer({ storage: storage, limits: { fieldSize: 25 * 1024 * 1024 } });

// ─── Clerk-synced endpoints ───────────────────────────────────────────────────
router.get('/me', isAuthenticated, getCurrentUser);
router.post('/sync', isAuthenticated, syncUser);

// ─── Existing routes ──────────────────────────────────────────────────────────
router.get('/get-user-info/:id', getUser);
router.post('/add-address', isAuthenticated, addUserAddress);
router.delete('/delete-user-address/:id', isAuthenticated, deleteUserAddress);
router.put('/update-user-info', isAuthenticated, updateUserProfile);
router.put('/update-avatar/:id', isAuthenticated, upload.single("avatar"), updateUserAvatar);
router.post("/add-payment-method", isAuthenticated, addPaymentMethod);
router.delete("/delete-payment-method", isAuthenticated, deletePaymentMethod);
router.post('/wishlist', isAuthenticated, toggleWishlist);

router.put('/follow/:vendorId', isAuthenticated, followVendor);
router.put('/unfollow/:vendorId', isAuthenticated, unfollowVendor);

module.exports = router;

`


# FILE: routes\vendorAnalyticsRoutes.js

`javascript
const express = require("express");
const router = express.Router();
const { getVendorDashboardAnalytics, getVendorSalesAnalytics } = require("../controllers/vendorAnalyticsController");
const { isVendor } = require("../middleware/authMiddleware");
const { requireFeature } = require("../middleware/subscriptionMiddleware");

router.get("/dashboard/analytics", isVendor, getVendorDashboardAnalytics);
router.get("/sales-analytics", isVendor, requireFeature('advancedAnalytics'), getVendorSalesAnalytics);

module.exports = router;
`


# FILE: routes\vendorConversationRoutes.js

`javascript
const express = require("express");
const router = express.Router();
const { isVendor } = require("../middleware/authMiddleware");

const conversationCtrl = require("../controllers/conversationController");
const messageCtrl = require("../controllers/messageController");

const {
  getVendorConversations,   // ✅ correct exported name
  updateLastMessage,
  getConversationById,
  createNewConversation,
  ensureVendorAdminConversation,
  vendorSendMessage,
} = conversationCtrl;

const {
  createNewMessage,
  getAllMessagesWithConversation,
} = messageCtrl;

// Routes
router.get("/conversations", isVendor, getVendorConversations);
// Idempotent get-or-create the single vendor↔admin thread (never creates duplicates)
router.post("/conversations/ensure-admin", isVendor, ensureVendorAdminConversation);
// Generic create (for future user-vendor threads)
router.post("/conversations", isVendor, createNewConversation);
router.get("/conversations/:id", isVendor, getConversationById);
// Send message endpoint via HTTP fallback
router.post("/messages/:conversationId", isVendor, vendorSendMessage);
router.put("/conversations/:id/last-message", isVendor, updateLastMessage);
router.get("/messages/:conversationId", isVendor, getAllMessagesWithConversation);

module.exports = router;
`


# FILE: routes\vendorRoutes.js

`javascript
const express = require("express");
const multer = require("multer");
const path = require("path");

const {
  getVendorInfo,
  getVendorProfile,
  updateVendorProfile,
  updateVendorAvatar,
  updateVendorBanner,
  getAllVendors,
  getVendorStatistics,
  createOrUpdateBankInfo,
  getVendorNotifications,
  getVendorNotificationCount,
  markVendorNotificationAsRead,
  deleteVendorNotification,
} = require("../controllers/vendorController");

const {
  submitApplication,
  getApplicationStatus,
  adminApproveApplication,
  adminRejectApplication,
  adminNeedsMoreInfo,
  adminViewStudentId,
  adminGetApplications,
  adminGetApplicationById,
  initiatePayment,
  verifyPayment, adminDeleteApplication
} = require("../controllers/vendorApplicationController");

const { approveVendor, rejectVendor } = require("../controllers/adminController");
const { isVendor, isAdmin, isAuthenticated } = require("../middleware/authMiddleware");

const router = express.Router();

// ================= MULTER CONFIGURATION =================
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const allowed = ["image/jpeg", "image/png", "image/jpg", "image/webp", "application/pdf"];
  if (allowed.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Only JPG, PNG, WEBP, or PDF files are allowed"));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
});

// ================= NOTIFICATIONS =================
router.get("/notifications", isVendor, getVendorNotifications);
router.get("/notifications/count", isVendor, getVendorNotificationCount);
router.put("/notifications/:id/read", isVendor, markVendorNotificationAsRead);
router.delete("/notifications/:id", isVendor, deleteVendorNotification);


// ================= PROFILE MANAGEMENT =================
router.get("/profile", isVendor, getVendorProfile);
router.put("/update-vendor-info", isVendor, updateVendorProfile);
router.put("/update-avatar/:id", isVendor, upload.single("avatar"), updateVendorAvatar);
router.put("/update-banner/:id", isVendor, upload.single("banner"), updateVendorBanner);

// ================= AI VERIFICATION & APPLICATION =================
router.post("/apply", isAuthenticated, upload.fields([{ name: "studentIdCard", maxCount: 1 }, { name: "selfieHoldingId", maxCount: 1 }, { name: "governmentId", maxCount: 1 }, { name: "utilityBill", maxCount: 1 }, { name: "cacCertificate", maxCount: 1 }]), submitApplication);
router.get("/apply/status/:id", getApplicationStatus);
router.post("/apply/pay/:id", initiatePayment);
router.get("/verify-payment", verifyPayment, adminDeleteApplication);

// ================= ADMIN: VENDOR APPLICATIONS =================
router.get("/admin/applications", isAdmin, adminGetApplications);
router.get("/admin/applications/:id", isAdmin, adminGetApplicationById);
router.put("/admin/applications/:id/approve", isAdmin, adminApproveApplication);
router.put("/admin/applications/:id/reject", isAdmin, adminRejectApplication);
router.delete("/admin/applications/:id", isAdmin, adminDeleteApplication);
router.put("/admin/applications/:id/more-info", isAdmin, adminNeedsMoreInfo);

// ================= ADMIN ACTIONS =================
router.put("/:id/approve", isAdmin, approveVendor);
router.put("/:id/reject", isAdmin, rejectVendor);

// ================= PUBLIC VENDOR INFO =================
router.get("/", getAllVendors);
router.get("/:id/statistics", getVendorStatistics);
router.get("/:id", getVendorInfo);

// ================= BANK INFORMATION =================
router
  .route("/:vendorId/bank-info")
  .post(isVendor, createOrUpdateBankInfo)
  .put(isVendor, createOrUpdateBankInfo);

module.exports = router;

`


# FILE: routes\walletRoutes.js

`javascript
const express = require("express");
const router = express.Router();
const { isVendor, isAdmin } = require("../middleware/authMiddleware");
const {
  getVendorWallet,
  getWalletTransactions,
  requestWithdrawal,
  getWithdrawals,
  adminGetAllWithdrawals,
  adminApproveWithdrawal,
  adminRejectWithdrawal,
} = require("../controllers/walletController");

// Vendor wallet
router.get("/", isVendor, getVendorWallet);
router.get("/transactions", isVendor, getWalletTransactions);
router.post("/withdraw", isVendor, requestWithdrawal);
router.get("/withdrawals", isVendor, getWithdrawals);

// Admin withdrawal management
router.get("/admin/withdrawals", isAdmin, adminGetAllWithdrawals);
router.post("/admin/withdrawals/:id/approve", isAdmin, adminApproveWithdrawal);
router.post("/admin/withdrawals/:id/reject", isAdmin, adminRejectWithdrawal);

module.exports = router;

`


# FILE: middleware\authMiddleware.js

`javascript
const ErrorHandler = require('../utils/errorHandler');
const expressAsyncHandler = require("express-async-handler");
const { ClerkExpressWithAuth } = require('@clerk/clerk-sdk-node');
const User = require('../models/userModel');
const Vendor = require('../models/vendorModel');
const Admin = require('../models/adminModel');

const isAuthenticated = [
  ClerkExpressWithAuth(),
  expressAsyncHandler(async (req, res, next) => {
    if (!req.auth || !req.auth.userId) {
      return res.status(401).json({
        message: "Please sign in to continue.",
        code: "AUTH_REQUIRED",
      });
    }

    try {
      let user = await User.findOne({ clerkUserId: req.auth.userId });

      if (!user) {
        // Auto-create a minimal user record for new Clerk signups
        // The frontend /api/users/sync endpoint will fill in the full profile
        // This prevents 401s on first login before sync completes
        const { clerkClient } = require('@clerk/clerk-sdk-node');
        let clerkUser;
        try {
          clerkUser = await clerkClient.users.getUser(req.auth.userId);
        } catch (e) {
          // If we can't fetch Clerk user details, return 401 and let frontend call /sync first
          return res.status(401).json({
            message: "User not yet synced. Please refresh and try again.",
            code: "USER_NOT_SYNCED",
          });
        }

        const email = clerkUser.emailAddresses?.[0]?.emailAddress;
        if (!email) {
          return res.status(401).json({ message: "No email found in Clerk user.", code: "AUTH_REQUIRED" });
        }

        // Check for existing user by email (migration case)
        user = await User.findOne({ email });

        if (user) {
          // Bind clerkUserId to existing account
          user.clerkUserId = req.auth.userId;
          await user.save();
        } else {
          // Create brand-new user
          const firstName = clerkUser.firstName || "";
          const lastName = clerkUser.lastName || "";
          const name = [firstName, lastName].filter(Boolean).join(" ") || email.split("@")[0];
          const avatar = clerkUser.imageUrl || "";

          user = await User.create({
            clerkUserId: req.auth.userId,
            name,
            email,
            avatar: {
              public_id: `clerk_${req.auth.userId}`,
              url: avatar || "https://res.cloudinary.com/demo/image/upload/v1/avatars/default.png",
            },
            role: "user",
          });
        }
      }

      // Ensure every user always has a referral code (lazy-generate on first request)
      if (!user.referralCode) {
        const crypto = require('crypto');
        let code, exists;
        do {
          code = crypto.randomBytes(4).toString('hex').toUpperCase();
          exists = await User.findOne({ referralCode: code });
        } while (exists);
        user.referralCode = code;
        await User.findByIdAndUpdate(user._id, { referralCode: code });
      }

      req.user = user;
      next();
    } catch (error) {
      console.error("isAuthenticated error:", error.message);
      return next(new ErrorHandler("Authentication failed.", 401));
    }
  })
];

// Vendor Authentication
const isVendor = [
  ClerkExpressWithAuth(),
  expressAsyncHandler(async (req, res, next) => {
    if (!req.auth || !req.auth.userId) {
      return res.status(401).json({ error: "Vendor not authenticated. Please log in." });
    }

    try {
      const vendor = await Vendor.findOne({ clerkUserId: req.auth.userId }).select("-password");
      if (!vendor) {
        return res.status(401).json({ error: "Vendor not found or session expired." });
      }
      req.vendor = vendor;
      next();
    } catch (error) {
      console.error("Auth error:", error.message);
      return res.status(401).json({ error: "Invalid or expired session. Please log in again." });
    }
  })
];

// Admin Authentication
const isAdmin = [
  ClerkExpressWithAuth(),
  expressAsyncHandler(async (req, res, next) => {
    const log = (msg) => console.log(new Date().toISOString() + ' ' + msg);

    log(`isAdmin check started. req.auth.userId: ${req.auth?.userId}`);

    if (!req.auth || !req.auth.userId) {
      log('No req.auth.userId');
      return next(new ErrorHandler("Admin session required", 401));
    }

    try {
      let admin = await Admin.findOne({ clerkUserId: req.auth.userId });
      log(`Found admin by clerkUserId: ${!!admin}`);

      if (!admin) {
        log('Attempting to fetch clerkUser...');
        // Try to find admin by email (first-time Clerk login for existing admin accounts)
        const { clerkClient } = require('@clerk/clerk-sdk-node');
        let clerkUser;
        try {
          clerkUser = await clerkClient.users.getUser(req.auth.userId);
          log(`Fetched clerkUser successfully.`);
        } catch (e) {
          log(`Failed to fetch clerkUser: ${e.message}`);
          return next(new ErrorHandler("Admin not found", 404));
        }

        const email = clerkUser.emailAddresses?.[0]?.emailAddress;
        log(`clerkUser email: ${email}`);
        
        if (email) {
          admin = await Admin.findOne({ email });
          log(`Found admin by email: ${!!admin}`);
          if (admin) {
            // Bind clerkUserId to the existing admin account
            admin.clerkUserId = req.auth.userId;
            await admin.save();
            log(`Bound clerkUserId to admin.`);
          }
        }

        if (!admin) {
          log(`Admin is still null. Returning 403.`);
          return res.status(403).json({
            error: "Access denied. You do not have admin privileges.",
            code: "NOT_ADMIN",
          });
        }
      }

      log(`Setting req.admin and proceeding.`);
      req.admin = admin;

      // ── isActive gate (narrow exception — deactivated admins must be blocked here) ──
      if (admin.isActive === false) {
        log(`Admin is deactivated. Returning 403.`);
        return res.status(403).json({
          error: "This admin account has been deactivated.",
          code: "ADMIN_DEACTIVATED",
        });
      }

      next();
    } catch (error) {
      log(`Caught error in isAdmin: ${error.message}`);
      console.error("isAdmin error:", error.message);
      return next(new ErrorHandler("Invalid admin session", 401));
    }
  })
];


// ─── Superadmin gate ─────────────────────────────────────────────────────────
// Always used AFTER isAdmin in route chains (req.admin is guaranteed set).
// Apply ONLY to /api/superadmin/* routes — never retrofit onto existing routes.
const requireSuperAdmin = expressAsyncHandler(async (req, res, next) => {
  if (req.admin?.role !== "superadmin") {
    return res.status(403).json({
      error: "Access denied. Superadmin privileges required.",
      code: "NOT_SUPERADMIN",
    });
  }
  next();
});

module.exports = { isAuthenticated, isVendor, isAdmin, requireSuperAdmin };


`


# FILE: middleware\errorMiddleware.js

`javascript
const ErrorHandler = require('../utils/errorHandler');

const notFound = (req, res, next) => {
  const error = new Error(`Route ${req.originalUrl} not found`);
  res.status(404);
  next(error);
};

const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;
  
  // Log error to console for dev
  console.error('Error Details:', err);

  // Mongoose bad ObjectId
  if (err.name === 'CastError') {
    const message = `Resource not found. Invalid: ${err.path}`;
    error = new ErrorHandler(message, 400);
  }

  // Mongoose duplicate key
  if (err.code === 11000) {
    const message = `Duplicate field value entered`;
    error = new ErrorHandler(message, 400);
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors).map((val) => val.message);
    error = new ErrorHandler(message, 400);
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    const message = 'JSON Web Token is invalid. Try Again!!!';
    error = new ErrorHandler(message, 400);
  }

  if (err.name === 'TokenExpiredError') {
    const message = 'JSON Web Token is expired. Try Again!!!';
    error = new ErrorHandler(message, 400);
  }

  const statusCode = error.statusCode || res.statusCode === 200 ? 500 : res.statusCode;

  res.status(statusCode).json({
    success: false,
    error: error.message || 'Server Error',
    stack: process.env.NODE_ENV === 'production' ? null : err.stack,
  });
};

module.exports = { notFound, errorHandler };

`


# FILE: middleware\subscriptionMiddleware.js

`javascript
const expressAsyncHandler = require("express-async-handler");
const VendorSubscription = require("../models/vendorSubscriptionModel");
const subscriptionService = require("../services/subscriptionService");

/**
 * Middleware factory to require a specific feature flag
 * Example: router.get('/analytics', isVendor, requireFeature('advancedAnalytics'), controller)
 */
const requireFeature = (featureName, options = {}) => {
  return expressAsyncHandler(async (req, res, next) => {
    // If the check is conditional based on the request body (e.g. creating a featured product)
    if (options.ifBodyField) {
      const val = req.body[options.ifBodyField];
      if (val !== true && val !== "true") {
        return next(); // The feature is not being requested, let them pass
      }
    }

    // req.vendor should already be populated by isVendor auth middleware
    if (!req.vendor) {
      return res.status(401).json({ error: "Not authorized as a vendor" });
    }

    const sub = await subscriptionService.getVendorSubscription(req.vendor._id);
    
    // Always bypass subscription check for development
    req.vendorSubscription = sub || { status: "active", planSlug: "premium", features: {} }; 
    req.vendorSubscription.status = "active";
    if (!req.vendorSubscription.features) req.vendorSubscription.features = {};
    req.vendorSubscription.features[featureName] = true;
    
    next();
  });
};

/**
 * Middleware factory to require a minimum plan tier
 * Example: router.post('/premium', isVendor, requirePlan('business'), controller)
 */
const requirePlan = (minPlanSlug) => {
  return expressAsyncHandler(async (req, res, next) => {
    if (!req.vendor) {
      return res.status(401).json({ error: "Not authorized as a vendor" });
    }

    const sub = await subscriptionService.getVendorSubscription(req.vendor._id);
    
    // Always bypass subscription check for development
    req.vendorSubscription = sub || { status: "active", planSlug: "premium", features: {} };
    req.vendorSubscription.status = "active";
    req.vendorSubscription.planSlug = "premium";

    next();
  });
};

module.exports = {
  requireFeature,
  requirePlan,
};

`


# FILE: utils\adminToken.js

`javascript
const jwt = require('jsonwebtoken');

const createAdminToken = (res, id) => {
  const token = jwt.sign({ id, role: 'admin' }, process.env.JWT_SECRET, {
    expiresIn: '7d', // Admin token expires in 7 days
  });

  // Set JWT as an HTTP-Only cookie
  const isProduction = process.env.NODE_ENV === 'production';
  res.cookie('admin_token', token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
};

module.exports = createAdminToken;

`


# FILE: utils\cacheService.js

`javascript
/**
 * Cache Service - In-memory caching with TTL support
 * In production, swap with Redis using ioredis
 */

const NodeCache = require("node-cache");

class CacheService {
  constructor(ttlSeconds = 600) {
    this.cache = new NodeCache({
      stdTTL: ttlSeconds,
      checkperiod: ttlSeconds * 0.2,
      useClones: false,
    });
  }

  get(key) {
    const value = this.cache.get(key);
    if (value) {
      return value;
    }
    return null;
  }

  set(key, value, ttlSeconds) {
    if (ttlSeconds) {
      this.cache.set(key, value, ttlSeconds);
    } else {
      this.cache.set(key, value);
    }
  }

  del(key) {
    this.cache.del(key);
  }

  delByPattern(pattern) {
    const keys = this.cache.keys();
    const regex = new RegExp(pattern);
    keys.forEach((key) => {
      if (regex.test(key)) {
        this.cache.del(key);
      }
    });
  }

  flush() {
    this.cache.flushAll();
  }

  getStats() {
    return {
      keys: this.cache.keys().length,
      hits: this.cache.getStats().hits,
      misses: this.cache.getStats().misses,
    };
  }
}

// Singleton instance
const cache = new CacheService();

module.exports = cache;

// Standalone TTL cache for expensive queries
const productCache = new CacheService(300); // 5 minutes
const categoryCache = new CacheService(1800); // 30 minutes
const vendorCache = new CacheService(600); // 10 minutes
const settingsCache = new CacheService(3600); // 1 hour

module.exports = { cache, productCache, categoryCache, vendorCache, settingsCache };

`


# FILE: utils\cloudinary.js

`javascript
const cloudinary = require("cloudinary").v2;

cloudinary.config({
  cloud_name: process.env.CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  timeout: 90000, // 90 seconds
});

module.exports = cloudinary;

`


# FILE: utils\emailTemplate.js

`javascript
// utils/emailTemplate.js
// Shared branded HTML email template for AbuadSupply platform notifications.
// Every notification email goes through this so branding is always consistent.

/**
 * @param {Object} opts
 * @param {string} opts.title      - Heading shown inside the email card
 * @param {string} opts.body       - Inner HTML for the main content block
 * @param {string} [opts.preheader]- Short preview text (hidden, shown in inbox preview)
 * @returns {string} Full HTML email string
 */
const buildEmailTemplate = ({ title, body, preheader = '' }) => {
  const currentYear = new Date().getFullYear();
  const brandColor = '#10b981'; // emerald-500, matches site theme
  const darkBg    = '#111827'; // gray-900
  const cardBg    = '#ffffff';
  const textDark  = '#1f2937'; // gray-800
  const textMuted = '#6b7280'; // gray-500
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title} — AbuadSupply</title>
  <!--[if mso]><noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><![endif]-->
</head>
<body style="margin:0;padding:0;background-color:${darkBg};font-family:'Segoe UI',Arial,sans-serif;">
  <!-- Pre-header (hidden preview text) -->
  ${preheader ? `<span style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${preheader}</span>` : ''}

  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:${darkBg};min-height:100vh;">
    <tr>
      <td align="center" style="padding:40px 16px;">
        <table width="100%" style="max-width:600px;" cellpadding="0" cellspacing="0">

          <!-- Header / Logo area -->
          <tr>
            <td align="center" style="padding-bottom:24px;">
              <a href="${frontendUrl}" style="text-decoration:none;">
                <span style="display:inline-block;font-size:26px;font-weight:800;color:${brandColor};letter-spacing:-0.5px;">
                  Abuad<span style="color:#ffffff;">Supply</span>
                </span>
              </a>
            </td>
          </tr>

          <!-- Main card -->
          <tr>
            <td style="background:${cardBg};border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.3);">
              <!-- Accent top bar -->
              <div style="height:4px;background:linear-gradient(90deg,${brandColor},#0d9488);"></div>

              <div style="padding:36px 40px;">
                <!-- Title -->
                <h1 style="margin:0 0 20px;font-size:22px;font-weight:700;color:${textDark};line-height:1.3;">
                  ${title}
                </h1>

                <!-- Body content injected here -->
                <div style="color:${textDark};font-size:15px;line-height:1.7;">
                  ${body}
                </div>
              </div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="padding:28px 0 0;">
              <p style="margin:0 0 6px;font-size:12px;color:${textMuted};">
                This is an automated notification from AbuadSupply. Please do not reply to this email.
              </p>
              <p style="margin:0;font-size:12px;color:${textMuted};">
                &copy; ${currentYear} AbuadSupply. All rights reserved.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
};

module.exports = { buildEmailTemplate };

`


# FILE: utils\errorHandler.js

`javascript
class ErrorHandler extends Error {
    constructor(message, statusCode) {
      super(message);
      this.statusCode = statusCode;
  
      Error.captureStackTrace(this, this.constructor);
    }
  }
  
  module.exports = ErrorHandler;
  
`


# FILE: utils\errorMessages.js

`javascript
/**
 * Generic error messages to prevent information leakage (enumeration attacks).
 * All auth endpoints should use these instead of revealing whether an email exists.
 */
const AUTH_MESSAGES = {
  INVALID_CREDENTIALS: "Invalid email or password",
  ACCOUNT_DISABLED: "This account has been deactivated. Please contact support.",
  INVALID_TOKEN: "Invalid or expired session. Please log in again.",
  SESSION_EXPIRED: "Session expired. Please log in again.",
  NOT_AUTHENTICATED: "Authentication required. Please log in.",
  EMAIL_IN_USE: "An account with this email already exists",
  REGISTRATION_FAILED: "Registration failed. Please check your input and try again.",
};

module.exports = { AUTH_MESSAGES };

`


# FILE: utils\orderEmailHelper.js

`javascript
const User = require('../models/userModel');
const Product = require('../models/productModel');
const Order = require('../models/orderModel');
const sendEmail = require('./sendEmail');
const { buildEmailTemplate } = require('./emailTemplate');

async function sendOrderConfirmationEmails(orderId) {
  console.log('[sendOrderConfirmationEmails] Entered helper with orderId:', orderId);
  try {
    const savedOrder = await Order.findById(orderId).lean();
    console.log('[sendOrderConfirmationEmails] Found savedOrder:', !!savedOrder);
    if (!savedOrder) return;

    const buyer = await User.findById(savedOrder.user).select('name email').lean();
    console.log('[sendOrderConfirmationEmails] Found buyer:', !!buyer, 'Email:', buyer?.email);
    const buyerEmail = buyer?.email;
    const buyerName  = buyer?.name || 'Customer';

    const productIds = savedOrder.items.map(item => item.productId);
    
    // Find the first product to get a category for recommendations
    let firstCategoryId = null;
    if (productIds.length > 0) {
      const firstProduct = await Product.findById(productIds[0]).select('mainCategory').lean();
      if (firstProduct) firstCategoryId = firstProduct.mainCategory;
    }

    const recommendations = await Product.find(
      firstCategoryId ? { mainCategory: firstCategoryId, _id: { $nin: productIds } } : {}
    )
      .sort({ totalSales: -1 })
      .limit(3)
      .select('name price images')
      .lean();

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    const adminFrontendUrl = process.env.ADMIN_FRONTEND_URL || 'http://localhost:3001';
    const orderAdminLink    = `${adminFrontendUrl}/orders/${savedOrder._id}`;
    const orderCustomerLink = `${frontendUrl}/user/orders/${savedOrder._id}`;

    const itemRowsHtml = savedOrder.items.map(item => `
      <tr>
        <td style="padding:10px 0;color:#111827;font-size:14px;border-bottom:1px solid #f3f4f6;">${item.name}</td>
        <td style="padding:10px 0;color:#6b7280;font-size:14px;text-align:center;border-bottom:1px solid #f3f4f6;">${item.quantity}</td>
        <td style="padding:10px 0;color:#111827;font-size:14px;text-align:right;border-bottom:1px solid #f3f4f6;">₦${Number(item.price).toLocaleString()}</td>
      </tr>`).join('');

    const recoRowsHtml = recommendations.length > 0
      ? recommendations.map(p => {
          const img = p.images?.find(i => i.isPrimary)?.url || p.images?.[0]?.url || '';
          return `<td style="padding:0 8px;text-align:center;vertical-align:top;width:${Math.floor(100/recommendations.length)}%;">
            ${img ? `<img src="${img}" alt="${p.name}" width="80" height="80" style="border-radius:8px;object-fit:cover;display:block;margin:0 auto 8px;" />` : ''}
            <p style="margin:0 0 4px;font-size:13px;font-weight:600;color:#111827;">${p.name}</p>
            <p style="margin:0 0 8px;font-size:13px;color:#10b981;">₦${Number(p.price).toLocaleString()}</p>
            <a href="${frontendUrl}/product/${p._id}" style="font-size:12px;color:#10b981;text-decoration:none;font-weight:600;">View →</a>
          </td>`;
        }).join('')
      : '';

    const subOrdersCount = savedOrder.subOrders ? savedOrder.subOrders.length : 1;

    // --- Admin email ---
    const adminOrderBodyHtml = `
      <p style="margin:0 0 16px;color:#374151;">A new order has been placed on the platform.</p>
      <table style="width:100%;border-collapse:collapse;margin-bottom:20px;">
        <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;width:140px;">Order ID</td><td style="padding:8px 0;color:#111827;font-family:monospace;font-size:13px;">${savedOrder._id}</td></tr>
        <tr style="background:#f9fafb;"><td style="padding:8px 6px;color:#6b7280;font-size:14px;">Buyer</td><td style="padding:8px 6px;color:#111827;">${buyerName} (${buyerEmail || '—'})</td></tr>
        <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Items</td><td style="padding:8px 0;color:#111827;">${savedOrder.items.length} item(s) across ${subOrdersCount} vendor(s)</td></tr>
        <tr style="background:#f9fafb;"><td style="padding:8px 6px;color:#6b7280;font-size:14px;">Subtotal</td><td style="padding:8px 6px;color:#111827;">₦${Number(savedOrder.subtotal).toLocaleString()}</td></tr>
        <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Shipping</td><td style="padding:8px 0;color:#111827;">₦${Number(savedOrder.shippingCost || 0).toLocaleString()}</td></tr>
        <tr style="background:#f9fafb;"><td style="padding:8px 6px;color:#6b7280;font-size:14px;font-weight:700;">Total</td><td style="padding:8px 6px;color:#10b981;font-size:16px;font-weight:700;">₦${Number(savedOrder.totalPrice).toLocaleString()}</td></tr>
        <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Payment</td><td style="padding:8px 0;color:#111827;">${savedOrder.isPaid ? '✅ Paid' : '⏳ Awaiting payment'}</td></tr>
      </table>
      <a href="${orderAdminLink}" style="display:inline-block;background:#10b981;color:#ffffff;font-weight:600;padding:12px 24px;border-radius:8px;text-decoration:none;font-size:14px;">View Order in Admin →</a>
    `;
    
    console.log('[sendOrderConfirmationEmails] Admin email env var:', process.env.ADMIN_EMAIL);
    if (process.env.ADMIN_EMAIL) {
      console.log('[sendOrderConfirmationEmails] Triggering sendEmail for admin...');
      await sendEmail({
        to: process.env.ADMIN_EMAIL,
        subject: `New Order Placed (₦${Number(savedOrder.totalPrice).toLocaleString()}) — ${savedOrder.items.length} item(s)`,
        html: buildEmailTemplate({ title: 'New Order Received', body: adminOrderBodyHtml, preheader: `${buyerName} just placed an order for ₦${Number(savedOrder.totalPrice).toLocaleString()}.` }),
      }).then(res => console.log('[sendOrderConfirmationEmails] Admin email sent successfully!'))
        .catch(err => console.error('[sendOrderConfirmationEmails] Admin email REJECTED:', err));
    }

    // --- Buyer confirmation email ---
    if (buyerEmail) {
      console.log('[sendOrderConfirmationEmails] Triggering sendEmail for buyer...');
      const buyerOrderBodyHtml = `
        <p style="margin:0 0 8px;color:#374151;font-size:16px;">Hi <strong>${buyerName}</strong>, your order has been received! 🎉</p>
        <p style="margin:0 0 24px;color:#6b7280;font-size:14px;">Thank you for shopping with AbuadSupply. We’ll get it to your room as soon as possible!</p>

        <div style="background:#f9fafb;border-radius:12px;padding:16px 20px;margin-bottom:24px;">
          <p style="margin:0 0 12px;font-weight:700;color:#111827;">Order Summary</p>
          <p style="margin:0 0 12px;color:#6b7280;font-size:13px;">Order ID: <span style="font-family:monospace;color:#111827;">${savedOrder._id}</span></p>
          <table style="width:100%;border-collapse:collapse;">
            <thead>
              <tr>
                <th style="padding:8px 0;text-align:left;font-size:13px;color:#6b7280;font-weight:600;border-bottom:2px solid #e5e7eb;">Item</th>
                <th style="padding:8px 0;text-align:center;font-size:13px;color:#6b7280;font-weight:600;border-bottom:2px solid #e5e7eb;">Qty</th>
                <th style="padding:8px 0;text-align:right;font-size:13px;color:#6b7280;font-weight:600;border-bottom:2px solid #e5e7eb;">Price</th>
              </tr>
            </thead>
            <tbody>${itemRowsHtml}</tbody>
            <tfoot>
              <tr><td colspan="2" style="padding:10px 0;font-size:13px;color:#6b7280;">Shipping</td><td style="padding:10px 0;font-size:13px;color:#111827;text-align:right;">₦${Number(savedOrder.shippingCost||0).toLocaleString()}</td></tr>
              <tr><td colspan="2" style="padding:10px 0;font-size:15px;font-weight:700;color:#111827;">Total</td><td style="padding:10px 0;font-size:15px;font-weight:700;color:#10b981;text-align:right;">₦${Number(savedOrder.totalPrice).toLocaleString()}</td></tr>
            </tfoot>
          </table>
        </div>

        <a href="${orderCustomerLink}" style="display:inline-block;background:#10b981;color:#ffffff;font-weight:600;padding:12px 24px;border-radius:8px;text-decoration:none;font-size:14px;margin-bottom:32px;">Track My Order →</a>

        ${recoRowsHtml ? `
        <div style="border-top:1px solid #e5e7eb;padding-top:24px;margin-top:8px;">
          <p style="margin:0 0 16px;font-size:14px;color:#6b7280;">You might also like</p>
          <table style="width:100%;border-collapse:collapse;"><tr>${recoRowsHtml}</tr></table>
        </div>` : ''}
      `;
      await sendEmail({
        to: buyerEmail,
        subject: `Order Confirmed — Thank you, ${buyerName}! ✅`,
        html: buildEmailTemplate({ title: 'Order Confirmed!', body: buyerOrderBodyHtml, preheader: `Your order has been placed. We’ll deliver it to your room.` }),
      }).then(res => console.log('[sendOrderConfirmationEmails] Buyer email sent successfully!'))
        .catch(err => console.error('[sendOrderConfirmationEmails] Buyer email REJECTED:', err));
    }
    console.log('[sendOrderConfirmationEmails] Completed helper execution.');
  } catch (error) {
    console.error('[sendOrderConfirmationEmails] Fatal Error:', error);
  }
}

async function sendOrderStatusEmail(order, statusFormatted) {
  try {
    const buyer = await User.findById(order.userId || order.user).select('name email').lean();
    if (!buyer || !buyer.email) return;

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    const orderCustomerLink = `${frontendUrl}/user/orders/${order._id}`;

    const buyerOrderBodyHtml = `
      <p style="margin:0 0 8px;color:#374151;font-size:16px;">Hi <strong>${buyer.name || 'Customer'}</strong>,</p>
      <p style="margin:0 0 24px;color:#6b7280;font-size:14px;">The status of your order <strong>#${order.orderNumber || order._id.toString().substring(0, 8)}</strong> has been updated.</p>
      
      <div style="background:#f9fafb;border-radius:12px;padding:16px 20px;margin-bottom:24px;text-align:center;">
        <p style="margin:0 0 8px;font-weight:700;color:#111827;font-size:16px;">New Status</p>
        <p style="margin:0;color:#10b981;font-size:18px;font-weight:700;">${statusFormatted}</p>
      </div>

      <p style="margin:0 0 24px;color:#6b7280;font-size:14px;">You can track your order's progress by clicking the button below.</p>
      <a href="${orderCustomerLink}" style="display:inline-block;background:#10b981;color:#ffffff;font-weight:600;padding:12px 24px;border-radius:8px;text-decoration:none;font-size:14px;margin-bottom:32px;">Track My Order →</a>
    `;

    await sendEmail({
      to: buyer.email,
      subject: `Order Update — Status: ${statusFormatted} 📦`,
      html: buildEmailTemplate({ 
        title: 'Order Status Updated', 
        body: buyerOrderBodyHtml, 
        preheader: `Your order #${order.orderNumber || order._id.toString().substring(0, 8)} is now ${statusFormatted}.` 
      }),
    });
  } catch (error) {
    console.error('[sendOrderStatusEmail] Fatal Error:', error);
  }
}

module.exports = {
  sendOrderConfirmationEmails,
  sendOrderStatusEmail
};

`


# FILE: utils\paystack.js

`javascript
const axios = require('axios');

const PAYSTACK_SECRET_KEY = process.env.PAYSTACK_SECRET_KEY;

const paystackClient = axios.create({
  baseURL: 'https://api.paystack.co',
  headers: {
    Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
    'Content-Type': 'application/json'
  }
});

/**
 * Create a Transfer Recipient on Paystack
 * @param {Object} data - { type, name, account_number, bank_code, currency }
 * @returns {Promise<Object>} Paystack Recipient Data
 */
exports.createTransferRecipient = async (data) => {
  try {
    const response = await paystackClient.post('/transferrecipient', {
      type: data.type || 'nuban',
      name: data.name,
      account_number: data.account_number,
      bank_code: data.bank_code,
      currency: data.currency || 'NGN'
    });
    return response.data.data;
  } catch (error) {
    console.error('Error creating transfer recipient:', error.response?.data || error.message);
    throw new Error(error.response?.data?.message || 'Failed to create transfer recipient');
  }
};

/**
 * Initiate a Transfer on Paystack
 * @param {Object} data - { amount, recipientCode, reason, reference }
 * @returns {Promise<Object>} Paystack Transfer Data
 */
exports.initiateTransfer = async (data) => {
  try {
    const response = await paystackClient.post('/transfer', {
      source: 'balance',
      amount: data.amount * 100, // Convert to kobo
      recipient: data.recipientCode,
      reason: data.reason,
      reference: data.reference // Ensure unique reference from caller
    });
    return response.data.data;
  } catch (error) {
    console.error('Error initiating transfer:', error.response?.data || error.message);
    throw new Error(error.response?.data?.message || 'Failed to initiate transfer');
  }
};

`


# FILE: utils\security.js

`javascript
const helmet = require("helmet");
const crypto = require("crypto");
const { Redis } = require("@upstash/redis");
const { Ratelimit } = require("@upstash/ratelimit");

// Initialize Upstash Redis
// Falls back to dummy URL to prevent crashes in development without credentials
const redisUrl = process.env.UPSTASH_REDIS_REST_URL || "https://dummy-url.upstash.io";
const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN || "dummy-token";

const redis = new Redis({
  url: redisUrl,
  token: redisToken,
});

// Helper to create an express middleware from Upstash Ratelimit
const createUpstashLimiter = (options) => {
  const ratelimit = new Ratelimit({
    redis,
    limiter: options.limiter,
    analytics: true,
    prefix: options.prefix || "@upstash/ratelimit",
  });

  return async (req, res, next) => {
    // Bypass rate limiting entirely in development to prevent 429s during local testing
    if (process.env.NODE_ENV !== "production") {
      return next();
    }

    try {
      const identifier = req.ip || req.headers["x-forwarded-for"] || "127.0.0.1";
      const { success, limit, remaining, reset } = await ratelimit.limit(identifier);

      res.setHeader("X-RateLimit-Limit", limit);
      res.setHeader("X-RateLimit-Remaining", remaining);
      res.setHeader("X-RateLimit-Reset", reset);

      if (!success) {
        return res.status(429).json(options.message || { error: "Too many requests, please try again later." });
      }
      next();
    } catch (error) {
      console.error("Upstash rate limiting error:", error);
      // Fail open so the app doesn't go down if Redis is temporarily unreachable
      next();
    }
  };
};

// Rate limiting for general API: 100 req per 15 min
const apiLimiter = createUpstashLimiter({
  limiter: Ratelimit.slidingWindow(
    process.env.RATE_LIMIT_MAX ? parseInt(process.env.RATE_LIMIT_MAX) : 100,
    "15 m"
  ),
  prefix: "api_limit",
  message: { error: "Too many requests, please try again later." }
});

// Stricter rate limit for auth routes: 20 req per 15 min
const authLimiter = createUpstashLimiter({
  limiter: Ratelimit.slidingWindow(20, "15 m"),
  prefix: "auth_limit",
  message: { error: "Too many authentication attempts, please try again later." }
});

// Rate limit for password reset endpoints: 5 req per 15 min
const passwordResetLimiter = createUpstashLimiter({
  limiter: Ratelimit.slidingWindow(5, "15 m"),
  prefix: "pw_reset_limit",
  message: { error: "Too many password reset attempts, please try again later." }
});

// Rate limit for product creation: 50 req per 1 hr
const createProductLimiter = createUpstashLimiter({
  limiter: Ratelimit.slidingWindow(50, "1 h"),
  prefix: "create_prod_limit",
  message: { error: "Product creation limit reached. Please try again later." }
});

// Rate limit for search endpoints: 30 req per 1 min
const searchLimiter = createUpstashLimiter({
  limiter: Ratelimit.slidingWindow(30, "1 m"),
  prefix: "search_limit",
  message: { error: "Too many search requests, please slow down." }
});

// Rate limit for order creation: 20 req per 1 hr
const orderLimiter = createUpstashLimiter({
  limiter: Ratelimit.slidingWindow(20, "1 h"),
  prefix: "order_limit",
  message: { error: "Order creation limit reached. Please try again later." }
});

// CSRF token generation (requires cookie-parser)
const generateCSRFToken = (req, res, next) => {
  if (!req.session) {
    req.session = {};
  }
  if (!req.session.csrfToken) {
    req.session.csrfToken = crypto.randomBytes(32).toString("hex");
  }
  res.locals.csrfToken = req.session.csrfToken;
  next();
};

// Validate CSRF token for state-changing requests
const validateCSRFToken = (req, res, next) => {
  // Skip CSRF for GET/HEAD/OPTIONS
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  
  const token = req.body._csrf || req.headers["x-csrf-token"];
  if (!token || token !== req.session?.csrfToken) {
    return res.status(403).json({ error: "Invalid CSRF token" });
  }
  next();
};

// Security headers configuration
const securityHeaders = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'", "https://js.paystack.co", "https://checkout.paystack.com"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      imgSrc: ["'self'", "data:", "https://res.cloudinary.com", "https://*.paystack.com"],
      connectSrc: ["'self'", "https://api.paystack.co", "https://*.paystack.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      frameSrc: ["'self'", "https://standard.paystack.com"],
    },
  },
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: { policy: "cross-origin" },
});

// Input sanitization middleware
const sanitizeInput = (req, res, next) => {
  if (req.body) {
    Object.keys(req.body).forEach((key) => {
      if (typeof req.body[key] === "string") {
        // Strip potential XSS but preserve safe characters
        req.body[key] = req.body[key]
          .replace(/[<>]/g, "")
          .trim();
      }
    });
  }
  if (req.query) {
    Object.keys(req.query).forEach((key) => {
      if (typeof req.query[key] === "string") {
        req.query[key] = req.query[key].trim();
      }
    });
  }
  next();
};

// JWT token blacklist (Using Upstash Redis)
const checkTokenBlacklist = async (req, res, next) => {
  const token = req.cookies?.user_token || req.cookies?.vendor_token || req.cookies?.admin_token;
  if (token) {
    try {
      if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
        const isBlacklisted = await redis.get(`blacklist:${token}`);
        if (isBlacklisted) {
          return res.status(401).json({ error: "Token has been revoked" });
        }
      }
    } catch (err) {
      console.error("Redis blacklist check error:", err);
    }
  }
  next();
};

const addToBlacklist = async (token) => {
  try {
    if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
      // Auto-remove after token expiry (7 days)
      await redis.set(`blacklist:${token}`, "true", { ex: 7 * 24 * 60 * 60 });
    }
  } catch (err) {
    console.error("Redis blacklist set error:", err);
  }
};

// Prevent MongoDB injection in query parameters
const preventNoSQLInjection = (req, res, next) => {
  const dangerous = ['$where', '$gt', '$gte', '$lt', '$lte', '$ne', '$regex', '$exists', '$in', '$nin'];
  
  const checkValue = (obj) => {
    if (!obj || typeof obj !== 'object') return false;
    return Object.keys(obj).some(key => {
      if (dangerous.includes(key)) return true;
      if (typeof obj[key] === 'object') return checkValue(obj[key]);
      return false;
    });
  };

  if (checkValue(req.query) || checkValue(req.body)) {
    return res.status(400).json({ error: "Invalid query parameters" });
  }
  next();
};

module.exports = {
  apiLimiter,
  authLimiter,
  passwordResetLimiter,
  createProductLimiter,
  searchLimiter,
  orderLimiter,
  generateCSRFToken,
  validateCSRFToken,
  securityHeaders,
  sanitizeInput,
  checkTokenBlacklist,
  addToBlacklist,
  preventNoSQLInjection,
};

`


# FILE: utils\sendEmail.js

`javascript
// utils/sendEmail.js
// Fire-and-forget email sender for AbuadSupply platform notifications.
// Uses Nodemailer with SMTP credentials from environment variables.
//
// CRITICAL: This function NEVER throws. Any failure is logged and silently
// swallowed so that no business operation (order creation, product creation,
// vendor registration) can be blocked by an email failure.
//
// Required .env variables:
//   SMTP_HOST    - e.g. smtp.gmail.com | smtp.zoho.com | smtp.mailtrap.io
//   SMTP_PORT    - e.g. 465 (SSL) or 587 (STARTTLS)
//   SMTP_USER    - full email address used to authenticate
//   SMTP_PASS    - password or app-specific password
//   ADMIN_EMAIL  - destination address for all admin notification emails

const nodemailer = require('nodemailer');

// Lazily create the transporter once and reuse it across calls.
let _transporter = null;

function getTransporter() {
  if (_transporter) return _transporter;

  const port = parseInt(process.env.SMTP_PORT || '465', 10);
  const secure = port === 465; // true for SSL, false for STARTTLS (587)

  _transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  return _transporter;
}

/**
 * Send a platform notification email.
 *
 * @param {Object} opts
 * @param {string}  opts.to       - Recipient email address
 * @param {string}  opts.subject  - Email subject line
 * @param {string}  opts.html     - Full HTML body (use buildEmailTemplate)
 * @param {string}  [opts.text]   - Optional plain-text fallback
 *
 * @returns {Promise<void>} Always resolves — never rejects.
 */
async function sendEmail({ to, subject, html, text }) {
  // Skip silently if SMTP is not configured (e.g. in dev without .env setup)
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.warn('[sendEmail] SMTP not configured — skipping email to:', to);
    return;
  }

  try {
    const transporter = getTransporter();
    const info = await transporter.sendMail({
      from: `"AbuadSupply" <${process.env.SMTP_USER}>`,
      to,
      subject,
      html,
      text: text || html.replace(/<[^>]*>/g, ''), // strip tags as plain-text fallback
    });
    console.log(`[sendEmail] ✉️  Sent to ${to} — messageId: ${info.messageId}`);
  } catch (err) {
    // Log but never propagate — email failure must not block business operations
    console.error(`[sendEmail] ❌ Failed to send to ${to} (subject: "${subject}"):`, err.message);
  }
}

module.exports = sendEmail;

`


# FILE: utils\sendMail.js

`javascript
// utils/sendMail.js
const nodemailer = require("nodemailer");

const sendEmail = async ({ to, subject, text }) => {
  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      port: 465,
      secure: true,
      auth: {
        user: process.env.SMTP_EMAIL,
        pass: process.env.SMTP_PASSWORD,
      },
    });

    await transporter.sendMail({
      from: process.env.SMTP_EMAIL,
      to,
      subject,
      text,
    });

    console.log("✅ Email sent successfully");
  } catch (error) {
    console.log("❌ Email not sent");
    console.error(error);
  }
};

module.exports = sendEmail;

`


# FILE: utils\subscriptionCron.js

`javascript
const cron = require("node-cron");
const VendorSubscription = require("../models/vendorSubscriptionModel");
const subscriptionService = require("../services/subscriptionService");
const sendEmail = require("./sendEmail");
const { buildEmailTemplate } = require("./emailTemplate");

const startSubscriptionCron = () => {
  // Every hour — check expiry and grace periods
  cron.schedule(
    "0 * * * *",
    async () => {
      console.log("🔁 [SubscriptionCron] Running hourly check...");
      const now = new Date();

      try {
        // 1. Mark EXPIRED subscriptions (past expiry + not in grace period)
        const expired = await VendorSubscription.find({
          status: "active",
          planSlug: { $ne: "free" }, // free never expires
          expiresAt: { $lt: now },
          $or: [
            { gracePeriodEndsAt: null },
            { gracePeriodEndsAt: { $lt: now } },
          ],
        });

        for (const sub of expired) {
          console.log(`  → Expiring sub ${sub._id} (vendor ${sub.vendor}) - ${sub.planSlug}`);
          try {
            await subscriptionService.handleExpiry(sub);
          } catch (err) {
            console.error(`  ❌ Error handling expiry for ${sub._id}:`, err.message);
          }
        }

        // 2. Handle GRACE PERIOD ended
        const graceEnded = await VendorSubscription.find({
          status: "grace_period",
          gracePeriodEndsAt: { $lt: now },
        });

        for (const sub of graceEnded) {
          console.log(`  → Grace period ended for sub ${sub._id} (vendor ${sub.vendor})`);
          try {
            await subscriptionService.handleGracePeriodEnd(sub);
          } catch (err) {
            console.error(`  ❌ Error handling grace period for ${sub._id}:`, err.message);
          }
        }

        // 3. Apply SCHEDULED DOWNGRADES
        const scheduledDowngrades = await VendorSubscription.find({
          status: "active",
          "downgradeScheduled.atDate": { $lte: now },
          "downgradeScheduled.toPlan": { $ne: null },
        });

        for (const sub of scheduledDowngrades) {
          console.log(`  → Applying scheduled downgrade for sub ${sub._id} to ${sub.downgradeScheduled.toPlan}`);
          try {
            await subscriptionService.applyDowngrade(sub);
          } catch (err) {
            console.error(`  ❌ Error applying downgrade for ${sub._id}:`, err.message);
          }
        }

        // 4. Send EXPIRY WARNINGS (7 days before)
        const expiringSoon = await VendorSubscription.find({
          status: { $in: ["active", "grace_period"] },
          planSlug: { $ne: "free" },
          expiresAt: {
            $gte: now,
            $lte: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
          },
        });

        for (const sub of expiringSoon) {
          const daysLeft = Math.ceil((sub.expiresAt - now) / (1000 * 60 * 60 * 24));
          console.log(`  ⚠️ Subscription ${sub._id} expires in ${daysLeft} days (vendor ${sub.vendor})`);
          // VendorNotification is created by the controller on payment page load
          // (We could add notification creation here in the future)
        }

        console.log("✅ [SubscriptionCron] Hourly check complete");
      } catch (error) {
        console.error("🔥 [SubscriptionCron] Fatal error:", error.message);
      }
    },
    {
      timezone: "Africa/Lagos",
    }
  );

  // Also keep the daily midnight run for the original cron behavior
  cron.schedule(
    "0 0 * * *",
    async () => {
      console.log("🔁 [SubscriptionCron] Running daily cleanup + digest...");
      try {
        const now = new Date();

        // ── Failsafe: mark overdue subscriptions as expired ──
        const result = await VendorSubscription.updateMany(
          {
            status: { $in: ["active", "grace_period"] },
            planSlug: { $ne: "free" },
            expiresAt: { $lt: now },
            $or: [
              { gracePeriodEndsAt: null },
              { gracePeriodEndsAt: { $lt: now } },
            ],
          },
          { $set: { status: "expired" } }
        );
        if (result.modifiedCount > 0) {
          console.log(`  → Failsafe: marked ${result.modifiedCount} subscriptions as expired`);
        }

        // ── Email digest: expiring in next 3 days + expired in last 24h ──
        const threeDaysFromNow = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
        const yesterday        = new Date(now.getTime() - 24 * 60 * 60 * 1000);

        const [expiringSoon, recentlyExpired] = await Promise.all([
          VendorSubscription.find({
            status: { $in: ["active", "grace_period"] },
            planSlug: { $ne: "free" },
            expiresAt: { $gte: now, $lte: threeDaysFromNow },
          }).populate("vendor", "name email storeName").lean(),

          VendorSubscription.find({
            status: "expired",
            updatedAt: { $gte: yesterday },
          }).populate("vendor", "name email storeName").lean(),
        ]);

        if (expiringSoon.length > 0 || recentlyExpired.length > 0) {
          const fmtDate = (d) => new Date(d).toLocaleDateString("en-NG", { day: "2-digit", month: "short", year: "numeric" });

          const buildRows = (subs) =>
            subs.map((s) => {
              const v = s.vendor || {};
              return `<tr>
                <td style="padding:8px 6px;color:#111827;font-size:14px;">${v.storeName || v.name || "Unknown"}</td>
                <td style="padding:8px 6px;color:#6b7280;font-size:14px;">${v.email || "—"}</td>
                <td style="padding:8px 6px;color:#111827;font-size:14px;">${s.planSlug}</td>
                <td style="padding:8px 6px;font-size:14px;">${fmtDate(s.expiresAt)}</td>
              </tr>`;
            }).join("");

          const tableHeader = `
            <thead>
              <tr>
                <th style="padding:8px 6px;text-align:left;font-size:13px;color:#6b7280;border-bottom:2px solid #e5e7eb;">Store</th>
                <th style="padding:8px 6px;text-align:left;font-size:13px;color:#6b7280;border-bottom:2px solid #e5e7eb;">Email</th>
                <th style="padding:8px 6px;text-align:left;font-size:13px;color:#6b7280;border-bottom:2px solid #e5e7eb;">Plan</th>
                <th style="padding:8px 6px;text-align:left;font-size:13px;color:#6b7280;border-bottom:2px solid #e5e7eb;">Expiry Date</th>
              </tr>
            </thead>`;

          let digestBodyHtml = `<p style="margin:0 0 20px;color:#374151;">Daily subscription status digest for <strong>${now.toDateString()}</strong>.</p>`;

          if (expiringSoon.length > 0) {
            digestBodyHtml += `
              <p style="margin:0 0 8px;font-weight:700;color:#b45309;">⚠️ Expiring in the next 3 days (${expiringSoon.length})</p>
              <table style="width:100%;border-collapse:collapse;margin-bottom:24px;background:#fffbeb;border-radius:8px;overflow:hidden;">
                ${tableHeader}
                <tbody>${buildRows(expiringSoon)}</tbody>
              </table>`;
          }

          if (recentlyExpired.length > 0) {
            digestBodyHtml += `
              <p style="margin:0 0 8px;font-weight:700;color:#dc2626;">🔴 Expired in the last 24 hours (${recentlyExpired.length})</p>
              <table style="width:100%;border-collapse:collapse;margin-bottom:24px;background:#fef2f2;border-radius:8px;overflow:hidden;">
                ${tableHeader}
                <tbody>${buildRows(recentlyExpired)}</tbody>
              </table>`;
          }

          const adminUrl = process.env.ADMIN_FRONTEND_URL || "http://localhost:3001";
          digestBodyHtml += `<a href="${adminUrl}/subscriptions" style="display:inline-block;background:#10b981;color:#ffffff;font-weight:600;padding:12px 24px;border-radius:8px;text-decoration:none;font-size:14px;">Manage Subscriptions →</a>`;

          sendEmail({
            to: process.env.ADMIN_EMAIL,
            subject: `Subscription Digest: ${expiringSoon.length} expiring soon, ${recentlyExpired.length} just expired`,
            html: buildEmailTemplate({ title: "Daily Subscription Digest", body: digestBodyHtml, preheader: `${expiringSoon.length} subscription(s) expiring soon, ${recentlyExpired.length} expired today.` }),
          });
          console.log(`  📧 Subscription digest email queued (${expiringSoon.length} expiring, ${recentlyExpired.length} expired)`);
        } else {
          console.log("  ✅ No subscriptions to digest today");
        }

      } catch (error) {
        console.error("🔥 [SubscriptionCron] Daily cleanup error:", error.message);
      }
    },
    {
      timezone: "Africa/Lagos",
    }
  );


  console.log("⏰ Subscription cron jobs started (hourly + daily)");

  // Phase 2: Nightly badge refresh at 2AM Lagos time
  // Computes trending, best_seller, top_rated, flash_sale, new, limited badges for all products.
  const badgeService = require("../services/badgeService");
  cron.schedule(
    "0 2 * * *",
    async () => {
      try {
        console.log("[BadgeService] Starting nightly badge refresh...");
        const stats = await badgeService.refreshAllBadges();
        console.log(`[BadgeService] Nightly refresh done — updated: ${stats.updated}, skipped: ${stats.skipped}`);
      } catch (error) {
        console.error("[BadgeService] Nightly refresh error:", error.message);
      }
    },
    { timezone: "Africa/Lagos" }
  );

  console.log("⏰ Badge refresh cron scheduled (nightly 2AM Lagos)");
};

module.exports = startSubscriptionCron;

`


# FILE: utils\systemVendorInit.js

`javascript
/**
 * System Vendor Initializer (Phase 2)
 *
 * Seeds permanent, locked official university store accounts at server startup.
 * These vendors cannot be deleted via the admin portal (officialStoreConfig.isLocked = true).
 *
 * To add a new official store (e.g. "Sports Centre") in the future:
 *  1. Add a new entry to SYSTEM_VENDORS below.
 *  2. Add the storeType slug to vendorModel.js storeType enum.
 *  3. Add the prefix to SKUGenerator.OFFICIAL_STORE_PREFIXES.
 *
 * Call initSystemVendors() once from server.js after the DB connects.
 */

const crypto = require("crypto");
const Vendor = require("../models/vendorModel");

// ─── Official university stores ───────────────────────────────────────────────
const SYSTEM_VENDORS = [
  {
    storeType: "abuad_supply",
    name: "ABUAD Supply",
    email: "supply@abuad.edu.ng",
    phoneNumber: "+2348000000001",
    matricNumber: "SYS-ABUAD-SUPPLY",
    department: "University Administration",
    officialStoreConfig: {
      displayName: "ABUAD Supply",
      tagline: "Sold directly by Afe Babalola University",
      accentColor: "#1a56db",
      isLocked: true,
    },
  },
  {
    storeType: "bookshop",
    name: "ABUAD Bookshop",
    email: "bookshop@abuad.edu.ng",
    phoneNumber: "+2348000000002",
    matricNumber: "SYS-ABUAD-BOOKSHOP",
    department: "University Bookshop",
    officialStoreConfig: {
      displayName: "ABUAD Bookshop",
      tagline: "Official academic books and stationery",
      accentColor: "#0e9f6e",
      isLocked: true,
    },
  },
  {
    storeType: "ict_centre",
    name: "ABUAD ICT Centre",
    email: "ict@abuad.edu.ng",
    phoneNumber: "+2348000000003",
    matricNumber: "SYS-ABUAD-ICT",
    department: "ICT Centre",
    officialStoreConfig: {
      displayName: "ICT Centre",
      tagline: "Official tech and computing supplies",
      accentColor: "#7c3aed",
      isLocked: true,
    },
  },
  {
    storeType: "medical_centre",
    name: "ABUAD Medical Centre",
    email: "medical@abuad.edu.ng",
    phoneNumber: "+2348000000004",
    matricNumber: "SYS-ABUAD-MEDICAL",
    department: "Medical Centre",
    officialStoreConfig: {
      displayName: "Medical Centre",
      tagline: "Official health and pharmaceutical supplies",
      accentColor: "#dc2626",
      isLocked: true,
    },
  },
  {
    storeType: "admissions",
    name: "ABUAD Admissions",
    email: "admissions@abuad.edu.ng",
    phoneNumber: "+2348000000005",
    matricNumber: "SYS-ABUAD-ADMISSIONS",
    department: "Admissions Office",
    officialStoreConfig: {
      displayName: "Admissions Office",
      tagline: "Official admission forms and documents",
      accentColor: "#d97706",
      isLocked: true,
    },
  },
  {
    storeType: "hostels",
    name: "ABUAD Hostels",
    email: "hostels@abuad.edu.ng",
    phoneNumber: "+2348000000006",
    matricNumber: "SYS-ABUAD-HOSTELS",
    department: "Student Affairs and Hostels",
    officialStoreConfig: {
      displayName: "ABUAD Hostels",
      tagline: "Official hostel supplies and accessories",
      accentColor: "#059669",
      isLocked: true,
    },
  },
];

/**
 * Ensures all system vendors exist in the database.
 * Idempotent — safe to call on every server restart.
 * @returns {Promise<Map<string, object>>} storeType -> Vendor document map
 */
async function initSystemVendors() {
  const storeMap = new Map();

  for (const config of SYSTEM_VENDORS) {
    try {
      let vendor = await Vendor.findOne({ storeType: config.storeType });

      if (!vendor) {
        const placeholderPassword = crypto.randomBytes(32).toString("hex");

        vendor = await Vendor.create({
          ...config,
          password: placeholderPassword,
          status: "approved",
          isSystemVendor: true,
          registrationFeePaid: true,
          subscription: {
            plan: "intro-3-months",
            status: "active",
            startDate: new Date(),
            expiresAt: null,
          },
        });

        console.log(`[SystemVendor] Created: ${config.officialStoreConfig.displayName} (${vendor._id})`);
      } else {
        let needsSave = false;
        if (!vendor.isSystemVendor) { vendor.isSystemVendor = true; needsSave = true; }
        if (vendor.status !== "approved") { vendor.status = "approved"; needsSave = true; }
        if (vendor.subscription && vendor.subscription.status !== "active") {
          vendor.subscription.status = "active";
          needsSave = true;
        }
        if (needsSave) await vendor.save();
      }

      storeMap.set(config.storeType, vendor);
    } catch (err) {
      console.error(`[SystemVendor] Failed to seed ${config.storeType}:`, err.message);
    }
  }

  console.log(`[SystemVendor] ${storeMap.size} official store(s) ready.`);
  return storeMap;
}

/**
 * Retrieve a system vendor by its storeType slug.
 * @param {string} storeType
 * @returns {Promise<object|null>}
 */
async function getSystemVendorByStoreType(storeType) {
  return Vendor.findOne({ storeType, isSystemVendor: true });
}

module.exports = { initSystemVendors, getSystemVendorByStoreType };

`


# FILE: utils\uploadImages.js

`javascript
// utils/uploadImages.js
const cloudinary = require("./cloudinary"); // Adjust the path if needed

const uploadImages = async (images) => {
  console.log("IMAGES (Buffers/Strings expected):", images.length);

  if (!Array.isArray(images)) {
    throw new Error("Images should be an array of Buffers, Base64 strings, or URLs.");
  }

  const imagesLinks = [];

  for (let i = 0; i < images.length; i++) {
    let imageItem = images[i];

    // If it's a Multer file object, it will have a buffer property
    if (imageItem && imageItem.buffer) {
      imageItem = imageItem.buffer;
    }

    try {
      const uploadPromise = new Promise((resolve, reject) => {
        // 1) Handle Buffers (e.g. from multer.memoryStorage)
        if (Buffer.isBuffer(imageItem)) {
          const stream = cloudinary.uploader.upload_stream(
            {
              folder: "products",
              format: "webp",
              quality: "auto",
              fetch_format: "auto",
              fetch_format: "auto",
            },
            (error, result) => {
              if (error) reject(error);
              else resolve(result);
            }
          );
          stream.end(imageItem);
        } 
        // 2) Handle Base64 Data URIs or Remote URLs
        else if (typeof imageItem === "string" && (imageItem.startsWith("data:image") || imageItem.startsWith("http"))) {
          cloudinary.uploader.upload(
            imageItem,
            {
              folder: "products",
              format: "webp",
              quality: "auto",
              fetch_format: "auto",
              fetch_format: "auto",
            },
            (error, result) => {
              if (error) reject(error);
              else resolve(result);
            }
          );
        } else {
          reject(new Error("Invalid image format. Expected Buffer, Base64 string, or remote URL."));
        }
      });

      const result = await uploadPromise;
      imagesLinks.push({
        public_id: result.public_id,
        url: result.secure_url,
      });
      
    } catch (error) {
      console.error("Error processing image for Cloudinary upload", error);
      throw new Error("Error processing image for Cloudinary upload.");
    }
  }

  return imagesLinks;
};

module.exports = uploadImages;

`


# FILE: utils\userEmailHelper.js

`javascript
const sendEmail = require('./sendEmail');
const { buildEmailTemplate } = require('./emailTemplate');

const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';

async function sendWelcomeEmail(userEmail, userName) {
  try {
    if (!userEmail) return;
    
    const bodyHtml = `
      <p style="margin:0 0 16px;color:#374151;font-size:16px;">Hi <strong>${userName}</strong>, welcome to AbuadSupply! 🎉</p>
      <p style="margin:0 0 24px;color:#6b7280;font-size:14px;">We're excited to have you on board. Start exploring the best marketplace tailored for you!</p>
      <a href="${frontendUrl}" style="display:inline-block;background:#10b981;color:#ffffff;font-weight:600;padding:12px 24px;border-radius:8px;text-decoration:none;font-size:14px;">Start Shopping →</a>
    `;

    await sendEmail({
      to: userEmail,
      subject: `Welcome to AbuadSupply!`,
      html: buildEmailTemplate({ 
        title: 'Welcome Aboard!', 
        body: bodyHtml, 
        preheader: `We're excited to have you on board, ${userName}.` 
      })
    });
  } catch (err) {
    console.error('[userEmailHelper] sendWelcomeEmail Error:', err);
  }
}

module.exports = { sendWelcomeEmail };

`


# FILE: utils\userToken.js

`javascript
const jwt = require('jsonwebtoken');

const userToken = (res, id) => {
  const token = jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: '30d', 
  });

  const isProduction = process.env.NODE_ENV === 'production';
  res.cookie('user_token', token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    path: '/',
    maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
  });

};

module.exports = userToken;

`


# FILE: utils\vendorEmailHelper.js

`javascript
const sendEmail = require('./sendEmail');
const { buildEmailTemplate } = require('./emailTemplate');

const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
const adminFrontendUrl = process.env.ADMIN_FRONTEND_URL || 'http://localhost:3001';

/**
 * 1. Vendor Application Received (To Vendor)
 */
async function sendApplicationReceivedEmail(vendorEmail, vendorName) {
  try {
    if (!vendorEmail) return;
    const bodyHtml = `
      <p style="margin:0 0 16px;color:#374151;font-size:16px;">Hi <strong>${vendorName}</strong>, your application has been received! 🎉</p>
      <p style="margin:0 0 24px;color:#6b7280;font-size:14px;">Thank you for applying to become a vendor on AbuadSupply. Our admin team is currently reviewing your application.</p>
      <div style="background:#f9fafb;border-radius:12px;padding:16px 20px;margin-bottom:24px;">
        <p style="margin:0 0 12px;color:#6b7280;font-size:14px;">We will notify you via email as soon as a decision is made. In the meantime, you can check your application status on your dashboard.</p>
      </div>
      <a href="${frontendUrl}/vendor" style="display:inline-block;background:#10b981;color:#ffffff;font-weight:600;padding:12px 24px;border-radius:8px;text-decoration:none;font-size:14px;">Go to Dashboard →</a>
    `;
    await sendEmail({
      to: vendorEmail,
      subject: `Application Received — Welcome to AbuadSupply!`,
      html: buildEmailTemplate({ title: 'Application Received!', body: bodyHtml, preheader: `We've received your vendor application.` })
    });
  } catch (err) {
    console.error('[vendorEmailHelper] sendApplicationReceivedEmail Error:', err);
  }
}

/**
 * 2. Vendor Approved (To Vendor)
 */
async function sendVendorApprovedEmail(vendorEmail, vendorName) {
  try {
    if (!vendorEmail) return;
    const bodyHtml = `
      <p style="margin:0 0 16px;color:#374151;font-size:16px;">Congratulations <strong>${vendorName}</strong>, your account has been approved! 🚀</p>
      <p style="margin:0 0 24px;color:#6b7280;font-size:14px;">Your vendor application was successful and you have been assigned a FREE subscription plan.</p>
      <div style="background:#f9fafb;border-radius:12px;padding:16px 20px;margin-bottom:24px;">
        <p style="margin:0 0 12px;color:#6b7280;font-size:14px;">You can now log into your vendor dashboard to start adding products, managing your store, and making sales.</p>
      </div>
      <a href="${frontendUrl}/vendor/dashboard" style="display:inline-block;background:#10b981;color:#ffffff;font-weight:600;padding:12px 24px;border-radius:8px;text-decoration:none;font-size:14px;">Access Your Dashboard →</a>
    `;
    await sendEmail({
      to: vendorEmail,
      subject: `Account Approved — You can now sell on AbuadSupply!`,
      html: buildEmailTemplate({ title: 'Account Approved!', body: bodyHtml, preheader: `Your vendor account has been approved.` })
    });
  } catch (err) {
    console.error('[vendorEmailHelper] sendVendorApprovedEmail Error:', err);
  }
}

/**
 * 3. Registration Fee Payment Verified (To Vendor & Admin)
 */
async function sendRegistrationPaymentEmails(vendorEmail, vendorName, amount) {
  try {
    // To Vendor
    if (vendorEmail) {
      const vendorHtml = `
        <p style="margin:0 0 16px;color:#374151;font-size:16px;">Hi <strong>${vendorName}</strong>, we received your payment! 💳</p>
        <p style="margin:0 0 24px;color:#6b7280;font-size:14px;">Your registration fee of <strong>₦${Number(amount).toLocaleString()}</strong> was successfully processed.</p>
        <p style="margin:0 0 24px;color:#6b7280;font-size:14px;">Your payment is currently under review by our team. We will notify you once it's approved.</p>
      `;
      await sendEmail({
        to: vendorEmail,
        subject: `Payment Received — Registration Fee`,
        html: buildEmailTemplate({ title: 'Payment Received', body: vendorHtml, preheader: `Your registration fee payment of ₦${Number(amount).toLocaleString()} was successful.` })
      });
    }

    // To Admin
    if (process.env.ADMIN_EMAIL) {
      const adminHtml = `
        <p style="margin:0 0 16px;color:#374151;font-size:16px;">A new registration fee payment has been made.</p>
        <p style="margin:0 0 16px;color:#6b7280;font-size:14px;"><strong>Vendor:</strong> ${vendorName} (${vendorEmail || 'N/A'})</p>
        <p style="margin:0 0 24px;color:#6b7280;font-size:14px;"><strong>Amount:</strong> ₦${Number(amount).toLocaleString()}</p>
        <a href="${adminFrontendUrl}/vendor-payments" style="display:inline-block;background:#10b981;color:#ffffff;font-weight:600;padding:12px 24px;border-radius:8px;text-decoration:none;font-size:14px;">Review Payments →</a>
      `;
      await sendEmail({
        to: process.env.ADMIN_EMAIL,
        subject: `Registration Fee Paid — ${vendorName}`,
        html: buildEmailTemplate({ title: 'New Vendor Payment', body: adminHtml, preheader: `${vendorName} paid their registration fee.` })
      });
    }
  } catch (err) {
    console.error('[vendorEmailHelper] sendRegistrationPaymentEmails Error:', err);
  }
}

/**
 * 4. Subscription Payment Verified (To Vendor & Admin)
 */
async function sendSubscriptionPaymentEmails(vendorEmail, vendorName, planName, amount) {
  try {
    if (vendorEmail) {
      const vendorHtml = `
        <p style="margin:0 0 16px;color:#374151;font-size:16px;">Hi <strong>${vendorName}</strong>, your subscription payment was successful! 💳</p>
        <p style="margin:0 0 24px;color:#6b7280;font-size:14px;">We have received your payment of <strong>₦${Number(amount).toLocaleString()}</strong> for the <strong>${planName}</strong> plan.</p>
        <p style="margin:0 0 24px;color:#6b7280;font-size:14px;">Your subscription has been successfully activated.</p>
        <a href="${frontendUrl}/vendor/subscription" style="display:inline-block;background:#10b981;color:#ffffff;font-weight:600;padding:12px 24px;border-radius:8px;text-decoration:none;font-size:14px;">View Subscription →</a>
      `;
      await sendEmail({
        to: vendorEmail,
        subject: `Subscription Payment Successful`,
        html: buildEmailTemplate({ title: 'Subscription Renewed', body: vendorHtml, preheader: `Your subscription payment of ₦${Number(amount).toLocaleString()} was successful.` })
      });
    }

    if (process.env.ADMIN_EMAIL) {
      const adminHtml = `
        <p style="margin:0 0 16px;color:#374151;font-size:16px;">A vendor subscription payment has been made.</p>
        <p style="margin:0 0 16px;color:#6b7280;font-size:14px;"><strong>Vendor:</strong> ${vendorName} (${vendorEmail || 'N/A'})</p>
        <p style="margin:0 0 16px;color:#6b7280;font-size:14px;"><strong>Plan:</strong> ${planName}</p>
        <p style="margin:0 0 24px;color:#6b7280;font-size:14px;"><strong>Amount:</strong> ₦${Number(amount).toLocaleString()}</p>
        <a href="${adminFrontendUrl}/vendor-payments" style="display:inline-block;background:#10b981;color:#ffffff;font-weight:600;padding:12px 24px;border-radius:8px;text-decoration:none;font-size:14px;">Review Payments →</a>
      `;
      await sendEmail({
        to: process.env.ADMIN_EMAIL,
        subject: `Subscription Fee Paid — ${vendorName}`,
        html: buildEmailTemplate({ title: 'Subscription Payment', body: adminHtml, preheader: `${vendorName} paid for a subscription.` })
      });
    }
  } catch (err) {
    console.error('[vendorEmailHelper] sendSubscriptionPaymentEmails Error:', err);
  }
}

/**
 * 5. Boost Payment Verified (To Vendor & Admin)
 */
async function sendBoostPaymentEmails(vendorEmail, vendorName, amount) {
  try {
    if (vendorEmail) {
      const vendorHtml = `
        <p style="margin:0 0 16px;color:#374151;font-size:16px;">Hi <strong>${vendorName}</strong>, your product boost was successful! 🚀</p>
        <p style="margin:0 0 24px;color:#6b7280;font-size:14px;">We have received your payment of <strong>₦${Number(amount).toLocaleString()}</strong>.</p>
        <p style="margin:0 0 24px;color:#6b7280;font-size:14px;">Your product has now been boosted and will rank higher in searches and categories.</p>
        <a href="${frontendUrl}/vendor/products" style="display:inline-block;background:#10b981;color:#ffffff;font-weight:600;padding:12px 24px;border-radius:8px;text-decoration:none;font-size:14px;">Manage Products →</a>
      `;
      await sendEmail({
        to: vendorEmail,
        subject: `Product Boost Activated! 🚀`,
        html: buildEmailTemplate({ title: 'Boost Activated', body: vendorHtml, preheader: `Your product boost payment of ₦${Number(amount).toLocaleString()} was successful.` })
      });
    }

    if (process.env.ADMIN_EMAIL) {
      const adminHtml = `
        <p style="margin:0 0 16px;color:#374151;font-size:16px;">A vendor has purchased a product boost.</p>
        <p style="margin:0 0 16px;color:#6b7280;font-size:14px;"><strong>Vendor:</strong> ${vendorName} (${vendorEmail || 'N/A'})</p>
        <p style="margin:0 0 24px;color:#6b7280;font-size:14px;"><strong>Amount:</strong> ₦${Number(amount).toLocaleString()}</p>
      `;
      await sendEmail({
        to: process.env.ADMIN_EMAIL,
        subject: `Product Boost Purchased — ${vendorName}`,
        html: buildEmailTemplate({ title: 'New Boost Payment', body: adminHtml, preheader: `${vendorName} purchased a product boost.` })
      });
    }
  } catch (err) {
    console.error('[vendorEmailHelper] sendBoostPaymentEmails Error:', err);
  }
}

module.exports = {
  sendApplicationReceivedEmail,
  sendVendorApprovedEmail,
  sendRegistrationPaymentEmails,
  sendSubscriptionPaymentEmails,
  sendBoostPaymentEmails
};

`


# FILE: utils\vendorToken.js

`javascript
const jwt = require('jsonwebtoken')

const createVendorToken = (res, id) => {
  const token = jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: '3d',
  });

  // Set JWT as an HTTP-Only cookie
  const isProduction = process.env.NODE_ENV === 'production';
  res.cookie('vendor_token', token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    path: '/',
    maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
  });
};

module.exports = createVendorToken;

`


# FILE: services\badgeService.js

`javascript
/**
 * Badge Management Service (Phase 2)
 *
 * The single authority for computing, assigning, and removing dynamic product
 * badges. All badge logic lives here — no other service or controller should
 * independently mutate the badges[] array.
 *
 * Known badge keys (also documented in productModel.js):
 *   'official'      — product belongs to an official university store
 *   'featured'      — manually featured by admin
 *   'sponsored'     — product has an active sponsorship package
 *   'trending'      — high view velocity in the last 7 days
 *   'best_seller'   — top-10 by totalSales in its category
 *   'premium_vendor'— vendor is on a business/premium subscription
 *   'flash_sale'    — active sale with saleStart <= now <= saleEnd
 *   'verified'      — vendor/product passed AIVerificationService
 *   'new'           — created within the last 14 days
 *   'limited'       — stock <= LOW_STOCK_THRESHOLD
 *   'hot'           — high wishlist + view count
 *   'top_rated'     — rating >= 4.5 with >= MIN_REVIEWS reviews
 *
 * Usage:
 *   const badgeService = require('./badgeService');
 *
 *   // Compute badges for a single product and save:
 *   await badgeService.refreshProductBadges(productDoc);
 *
 *   // Bulk refresh all products (run nightly via cron):
 *   await badgeService.refreshAllBadges();
 */

const Product = require("../models/productModel");

// ─── Thresholds ────────────────────────────────────────────────────────────────
const LOW_STOCK_THRESHOLD = 5;
const TRENDING_VIEW_MULTIPLIER = 1.5; // 50% more views than avg in 7 days
const BEST_SELLER_TOP_N = 10;
const TOP_RATED_MIN_RATING = 4.5;
const TOP_RATED_MIN_REVIEWS = 10;
const HOT_MIN_WISHLIST = 50;
const HOT_MIN_VIEWS = 500;
const NEW_PRODUCT_DAYS = 14;

// ─── Premium subscription tiers eligible for premium_vendor badge ────────────
const PREMIUM_PLANS = new Set(["business", "premium"]);

/**
 * Compute the full set of badges a product should have right now.
 * This is a pure function — it does NOT save the product.
 *
 * @param {object} product    — A mongoose product document or lean object
 * @param {object} [vendor]   — The vendor document (optional, for subscription check)
 * @param {number} [avgViews] — Average daily views across the catalogue
 * @returns {string[]}        — Array of badge strings
 */
function computeBadges(product, vendor = null, avgViews = 0) {
  const badges = new Set();
  const now = new Date();

  // 1. Official — set at creation time, never auto-removed
  if (product.isOfficialProduct) badges.add("official");

  // 2. Featured — manually set by admin
  if (product.isFeatured) badges.add("featured");

  // 3. Sponsored — active sponsorship package
  if (product.isSponsored && product.sponsorshipPackage && product.sponsorshipPackage !== "none") {
    if (!product.sponsorshipExpiresAt || new Date(product.sponsorshipExpiresAt) > now) {
      badges.add("sponsored");
    }
  }

  // 4. Flash Sale — active sale window
  if (product.isOnSale) {
    const saleActive =
      (!product.saleStart || new Date(product.saleStart) <= now) &&
      (!product.saleEnd   || new Date(product.saleEnd)   >= now);
    if (saleActive) badges.add("flash_sale");
  }

  // 5. New — created within NEW_PRODUCT_DAYS
  if (product.createdAt) {
    const daysOld = (now - new Date(product.createdAt)) / (1000 * 60 * 60 * 24);
    if (daysOld <= NEW_PRODUCT_DAYS) badges.add("new");
  }

  // 6. Limited stock
  if ((product.stock ?? Infinity) <= LOW_STOCK_THRESHOLD && product.stock > 0) {
    badges.add("limited");
  }

  // 7. Top rated
  if (
    (product.rating  ?? 0) >= TOP_RATED_MIN_RATING &&
    (product.numReviews ?? 0) >= TOP_RATED_MIN_REVIEWS
  ) {
    badges.add("top_rated");
  }

  // 8. Hot — high wishlist + views
  if (
    (product.wishlistCount ?? 0) >= HOT_MIN_WISHLIST &&
    (product.viewCount      ?? 0) >= HOT_MIN_VIEWS
  ) {
    badges.add("hot");
  }

  // 9. Trending — view velocity above average
  if (avgViews > 0 && (product.viewCount ?? 0) >= avgViews * TRENDING_VIEW_MULTIPLIER) {
    badges.add("trending");
  }

  // 10. Premium vendor
  if (vendor && PREMIUM_PLANS.has(vendor.subscriptionPlan)) {
    badges.add("premium_vendor");
  }

  // 11. Verified vendor
  if (vendor && vendor.isVerified) {
    badges.add("verified");
  }

  // Always preserve any manually-added badges that aren't auto-computed
  // (e.g., 'best_seller' from ranking)
  const MANUAL_BADGES = new Set(["best_seller"]);
  for (const b of (product.badges || [])) {
    if (MANUAL_BADGES.has(b)) badges.add(b);
  }

  return Array.from(badges);
}

/**
 * Compute and save badges for a single product document.
 * Pass in the populated vendor if available to avoid an extra DB query.
 *
 * @param {object} productDoc     — Mongoose product document
 * @param {object} [vendorDoc]    — Optional populated vendor document
 * @param {number} [avgViews]     — Catalogue-wide average view count
 * @returns {Promise<object>}     — Updated product document
 */
async function refreshProductBadges(productDoc, vendorDoc = null, avgViews = 0) {
  const vendor = vendorDoc || productDoc.vendorId || null;
  const newBadges = computeBadges(productDoc, vendor, avgViews);

  // Only save if badges actually changed (avoids unnecessary writes)
  const currentBadges = (productDoc.badges || []).slice().sort().join(",");
  const computedBadges = newBadges.slice().sort().join(",");

  if (currentBadges !== computedBadges) {
    productDoc.badges = newBadges;
    // Also keep legacy badge field in sync (first non-official badge)
    const legacyCandidate = newBadges.find(b =>
      ["best_seller", "trending", "top_rated", "hot", "new_arrival", "limited"].includes(b)
    );
    productDoc.badge = legacyCandidate || "";
    await productDoc.save();
  }

  return productDoc;
}

/**
 * Compute and save badges for all products belonging to a specific vendor.
 * Phase 4.2 - Used when vendor status or subscription changes.
 *
 * @param {string} vendorId - The vendor ID
 */
async function refreshVendorBadges(vendorId) {
  const products = await Product.find({ vendorId, isActive: true }).populate("vendorId", "subscriptionPlan");
  for (const product of products) {
    await refreshProductBadges(product, product.vendorId);
  }
}

/**
 * Bulk refresh badges across ALL active products.
 * Intended to run nightly via cron. Fetches avg views once, then
 * processes products in batches of 100 to avoid memory pressure.
 *
 * @returns {Promise<{updated: number, skipped: number}>}
 */
async function refreshAllBadges() {
  const stats = { updated: 0, skipped: 0 };
  const batchSize = 100;

  // Pre-compute catalogue-wide average view count
  const aggResult = await Product.aggregate([
    { $match: { isActive: true } },
    { $group: { _id: null, avgViews: { $avg: "$viewCount" } } },
  ]);
  const avgViews = aggResult[0]?.avgViews || 0;

  // Find best-sellers per category (top-N by totalSales)
  const bestSellerIds = new Set();
  const categories = await Product.distinct("mainCategory", { isActive: true });
  for (const cat of categories) {
    const topN = await Product.find({ mainCategory: cat, isActive: true })
      .sort({ totalSales: -1 })
      .limit(BEST_SELLER_TOP_N)
      .select("_id")
      .lean();
    topN.forEach(p => bestSellerIds.add(p._id.toString()));
  }

  let skip = 0;
  while (true) {
    const batch = await Product.find({ isActive: true })
      .populate("vendorId", "subscriptionPlan")
      .skip(skip)
      .limit(batchSize);

    if (!batch.length) break;

    for (const product of batch) {
      // Inject best_seller badge before compute
      const existingBadges = product.badges || [];
      if (bestSellerIds.has(product._id.toString())) {
        if (!existingBadges.includes("best_seller")) existingBadges.push("best_seller");
      } else {
        // Remove stale best_seller badge
        product.badges = existingBadges.filter(b => b !== "best_seller");
      }

      const before = (product.badges || []).slice().sort().join(",");
      const vendor = product.vendorId || null;
      product.badges = computeBadges(product, vendor, avgViews);
      const after = product.badges.slice().sort().join(",");

      if (before !== after) {
        const legacyCandidate = product.badges.find(b =>
          ["best_seller", "trending", "top_rated", "hot", "new_arrival", "limited"].includes(b)
        );
        product.badge = legacyCandidate || "";
        await product.save();
        stats.updated++;
      } else {
        stats.skipped++;
      }
    }

    skip += batchSize;
  }

  console.log(`[BadgeService] Refresh complete — updated: ${stats.updated}, skipped: ${stats.skipped}`);
  return stats;
}

/**
 * Manually add a badge to a product. Idempotent.
 * @param {string} productId
 * @param {string} badge
 * @returns {Promise<object>} — Updated product
 */
async function addBadge(productId, badge) {
  return Product.findByIdAndUpdate(
    productId,
    { $addToSet: { badges: badge } },
    { new: true }
  );
}

/**
 * Manually remove a badge from a product.
 * @param {string} productId
 * @param {string} badge
 * @returns {Promise<object>} — Updated product
 */
async function removeBadge(productId, badge) {
  return Product.findByIdAndUpdate(
    productId,
    { $pull: { badges: badge } },
    { new: true }
  );
}

module.exports = {
  computeBadges,
  refreshProductBadges,
  refreshVendorBadges,
  refreshAllBadges,
  addBadge,
  removeBadge,
  KNOWN_BADGES: [
    "official", "featured", "sponsored", "trending", "best_seller",
    "premium_vendor", "flash_sale", "verified", "new", "limited", "hot", "top_rated",
  ],
};

`


# FILE: services\commissionService.js

`javascript
const Wallet = require("../models/walletModel");
const WalletTransaction = require("../models/walletTransactionModel");
const VendorSubscription = require("../models/vendorSubscriptionModel");

/**
 * Calculates commission and credits pending balance for an order
 * Supports multi-vendor sub-orders.
 * @param {Object} order - The populated Order mongoose document
 */
exports.processOrderPaymentCommission = async (order) => {
  try {
    // Process each sub-order for multi-vendor support
    if (order.subOrders && order.subOrders.length > 0) {
      let totalCommissionAmount = 0;
      let totalVendorEarned = 0;

      for (const sub of order.subOrders) {
        const vendorId = sub.vendorId;
        const subtotal = sub.subtotal;

        // Lookup vendor subscription to apply commission reduction
        let commissionRate = 0.10; // Base 10%
        try {
          const vendorSub = await VendorSubscription.findOne({ vendor: vendorId, status: "active" }).populate("plan");
          if (vendorSub && vendorSub.plan && vendorSub.plan.commissionReduction) {
            const reduction = vendorSub.plan.commissionReduction / 100;
            commissionRate = Math.max(0, commissionRate - reduction);
          }
        } catch (err) {
          console.error(`Error fetching subscription for vendor ${vendorId}:`, err);
        }

        const commissionAmount = Math.round(subtotal * commissionRate);
        const vendorEarnedAmount = subtotal - commissionAmount;

        totalCommissionAmount += commissionAmount;
        totalVendorEarned += vendorEarnedAmount;

        // Find or create wallet
        let wallet = await Wallet.findOne({ vendor: vendorId });
        if (!wallet) {
          wallet = await Wallet.create({ vendor: vendorId });
        }

        // Credit pending balance
        wallet.pendingBalance += vendorEarnedAmount;
        wallet.totalCommissionDeducted += commissionAmount;
        await wallet.save();

        // Create pending wallet transaction
        await WalletTransaction.create({
          walletId: wallet._id,
          type: "sale",
          amount: vendorEarnedAmount,
          fee: commissionAmount,
          netAmount: vendorEarnedAmount,
          referenceId: order.orderNumber || order._id.toString(),
          description: `Pending payout for Order #${order.orderNumber || order._id} (${(commissionRate * 100).toFixed(1)}% commission deducted)`,
          status: "pending",
          balanceAfter: wallet.balance, // Note: balance doesn't increase yet
        });
      }

      // Update root order commission fields for record-keeping
      order.commission = {
        marketplaceFee: totalCommissionAmount,
        commissionRate: 0, // variable per vendor
        commissionAmount: totalCommissionAmount,
        vendorEarnedAmount: totalVendorEarned,
        vendorPayout: totalVendorEarned, // legacy
        payoutStatus: "pending",
      };
      await order.save();
    } else {
      // Legacy single-vendor fallback
      const vendorId = order.vendorId || order.items[0]?.vendorId;
      if (!vendorId) return;

      let commissionRate = 0.10;
      try {
        const vendorSub = await VendorSubscription.findOne({ vendor: vendorId, status: "active" }).populate("plan");
        if (vendorSub && vendorSub.plan && vendorSub.plan.commissionReduction) {
          const reduction = vendorSub.plan.commissionReduction / 100;
          commissionRate = Math.max(0, commissionRate - reduction);
        }
      } catch (err) {
        console.error(`Error fetching subscription for vendor ${vendorId}:`, err);
      }

      const subtotal = order.subtotal;
      const commissionAmount = Math.round(subtotal * commissionRate);
      const vendorEarnedAmount = subtotal - commissionAmount;

      let wallet = await Wallet.findOne({ vendor: vendorId });
      if (!wallet) wallet = await Wallet.create({ vendor: vendorId });

      wallet.pendingBalance += vendorEarnedAmount;
      wallet.totalCommissionDeducted += commissionAmount;
      await wallet.save();

      await WalletTransaction.create({
        walletId: wallet._id,
        type: "sale",
        amount: vendorEarnedAmount,
        fee: commissionAmount,
        netAmount: vendorEarnedAmount,
        referenceId: order.orderNumber || order._id.toString(),
        description: `Pending payout for Order #${order.orderNumber || order._id} (${(commissionRate * 100).toFixed(1)}% commission deducted)`,
        status: "pending",
        balanceAfter: wallet.balance,
      });

      order.commission = {
        marketplaceFee: commissionAmount,
        commissionRate: commissionRate,
        commissionAmount: commissionAmount,
        vendorEarnedAmount: vendorEarnedAmount,
        vendorPayout: vendorEarnedAmount,
        payoutStatus: "pending",
      };
      await order.save();
    }
  } catch (error) {
    console.error("Error processing order payment commission:", error);
  }
};

`


# FILE: services\rankingEngine.js

`javascript
/**
 * Advanced Marketplace Ranking Engine
 *
 * Hierarchy of Visibility:
 * 1. Admin Products        (Absolute top — overrides everything)
 * 2. Per-Product Paid Promotions  (e.g., "Boosted" with a tier multiplier)
 * 3. Account-wide Sponsorship Package  (bronze → platinum)
 * 4. Organic Performance   (Sales velocity, Conversion rate, Reviews, Freshness)
 *    × Vendor Subscription Multiplier
 */

const mongoose = require("mongoose");
const Product = require("../models/productModel");
const Sale = require("../models/saleModel");
const Vendor = require("../models/vendorModel");
const MainCategory = require("../models/mainCategory");
const Wishlist = require("../models/wishlistModel");
const Order = require("../models/orderModel");
const subscriptionService = require("./subscriptionService");

// ---------------------------------------------------------------------------
// Helper
// ---------------------------------------------------------------------------
const escapeRegex = (str = "") => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// ---------------------------------------------------------------------------
// Weight constants — super-admin can expose these via config later
// ---------------------------------------------------------------------------

// Phase 2: Official Priority Multiplier (feeds into RankingEngine — no external sorting)
// officialPriority (0-100) on the product document scales a ±100k bonus.
// This keeps RankingEngine as the ONLY ranking authority.
const OFFICIAL_PRIORITY_SCALE = 1000; // per priority point

const WEIGHTS = {
  // Tier 1 — official university store override (replaces former ADMIN_PRODUCT)
  OFFICIAL_PRODUCT: 100_000,     // base score — always surfaces first

  // Tier 2 — paid boosts
  PRODUCT_PROMOTION: 25_000,     // per-product, multiplied by promotionTier
  SPONSORSHIP_PACKAGE: 10_000,   // account-wide; multiplied by package rank

  // Tier 3 — editorial badges (now read from dynamic badges[] array)
  FEATURED: 5_000,
  BEST_SELLER: 3_000,
  TRENDING: 2_000,
  TOP_RATED: 1_500,
  NEW_ARRIVAL: 1_000,
  PREMIUM_VENDOR: 800,
  FLASH_SALE: 600,
  VERIFIED: 400,

  // Tier 4 — organic (capped to prevent runaway scores)
  SALES_PER_UNIT: 15,
  CONVERSION: 500,
  RATING: 100,
  REVIEW: 5,
  VIEWS: 0.1,
  WISHLIST: 5,
  ENGAGEMENT: 10,
  FRESHNESS: 50,
};

// ---------------------------------------------------------------------------
// RankingEngine class
// ---------------------------------------------------------------------------
class RankingEngine {
  // ─────────────────────────────────────────────────────────────────────────
  // PUBLIC: main entry point used by the /products/ranked route
  // ─────────────────────────────────────────────────────────────────────────
  /**
   * @param {object} options
   * @param {number}  [options.page=1]
   * @param {number}  [options.limit=20]
   * @param {string|string[]} [options.category]    – ObjectId _id OR slug (or comma-separated list)
   * @param {string}  [options.searchQuery=""]
   * @param {number}  [options.minPrice]
   * @param {number}  [options.maxPrice]
   * @param {number}  [options.minRating=0]
   * @param {string}  [options.sortBy="ranked"]     – "ranked"|"price_asc"|"price_desc"|"newest"|"rating"|"best_selling"
   * @param {boolean} [options.excludeSponsored=false]
   * @param {string}  [options.brand]               – partial brand name filter
   * @param {string}  [options.section]             – "deals"|"new"|"promoted"|"subscription"
   */
  async getHomepageProducts(options = {}) {
    const {
      page = 1,
      limit = 20,
      category,
      searchQuery = "",
      minPrice,
      maxPrice,
      minRating = 0,
      sortBy = "ranked",
      excludeSponsored = false,
      brand,
      section,
    } = options;

    // ── Build the base MongoDB query ────────────────────────────────────────
    const query = { isActive: true, isApproved: true };

    // Category filter — supports ObjectId, slug, or comma-separated list
    if (category) {
      const cats = Array.isArray(category)
        ? category
        : String(category).split(",").map((s) => s.trim()).filter(Boolean);

      const resolved = await this._resolveCategoryIds(cats);
      const resolvedCatIds = resolved.ids;
      if (resolvedCatIds.length > 0) {
        query.$or = [
          { mainCategory: { $in: resolvedCatIds } },
          { subCategory: { $in: resolvedCatIds } },
          { subSubCategory: { $in: resolvedCatIds } }
        ];
        query.__saleSlugs = resolved.slugs; // store slugs for Sale query
      } else {
        query.mainCategory = new mongoose.Types.ObjectId(); // force no match
        query.__saleSlugs = [];
      }
    }

    // Full-text search (requires text index on name, description, tags, brand, sku)
    if (searchQuery && searchQuery.trim()) {
      query.$text = { $search: searchQuery.trim() };
    }

    // Price range
    if (minPrice !== undefined || maxPrice !== undefined) {
      query.price = {};
      if (minPrice !== undefined && Number(minPrice) > 0) {
        query.price.$gte = Number(minPrice);
      }
      if (maxPrice !== undefined && Number(maxPrice) > 0) {
        query.price.$lte = Number(maxPrice);
      }
      if (!Object.keys(query.price).length) delete query.price;
    }

    // Minimum rating
    if (minRating > 0) {
      query.rating = { $gte: Number(minRating) };
    }

    // Brand partial match
    if (brand && brand.trim()) {
      query.brand = new RegExp(escapeRegex(brand.trim()), "i");
    }

    // ── Section-specific filters ────────────────────────────────────────────
    if (section === "deals") {
      query.discountPercent = { $gt: 0 };
    } else if (section === "new") {
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      query.createdAt = { $gte: thirtyDaysAgo };
    } else if (section === "promoted") {
      const now = new Date();
      query.$or = [
        { isSponsored: true },
        { promotedUntil: { $gt: now } },
        { "activeBoost.status": "active", "activeBoost.expiresAt": { $gt: now } }
      ];
    } else if (section === "subscription") {
      // Find vendors with non-free subscription tiers
      const premiumVendors = await Vendor.find({
        subscriptionPlan: { $in: ["bronze", "silver", "gold", "platinum", "diamond"] }
      }).select("_id").lean();
      query.vendorId = { $in: premiumVendors.map(v => v._id) };
    }

    // ── Non-ranking sorts: handle at DB level for efficiency ────────────────
    if (sortBy !== "ranked") {
      return this._dbLevelSort(query, sortBy, Number(page), Number(limit));
    }

    // ── Ranking sort: fetch all matching docs, score in memory, paginate ───
    const saleSlugs = query.__saleSlugs;
    if (query.__saleSlugs) delete query.__saleSlugs;
    let products = await Product.find(query)
      .select("-reviews") // skip large reviews array
      .populate("vendorId", "role subscription name isSystemVendor storeType")
      .lean();

    // Query Sales as well
    const saleQuery = { ...query };
    if (saleSlugs) saleQuery.__saleSlugs = saleSlugs;
    delete saleQuery.isActive; // Sale doesn't use these flags natively, or they are true by implication of being active sales
    delete saleQuery.isApproved;
    // Map sale discountPercent to something if needed
    if (saleQuery.discountPercent) {
      delete saleQuery.discountPercent; // Sales are natively discounted
    }
    
    if (saleQuery.__saleSlugs) {
      if (saleQuery.__saleSlugs.length > 0) {
        saleQuery.$or = [
          { mainCategory: { $in: saleQuery.__saleSlugs } },
          { subCategory: { $in: saleQuery.__saleSlugs } },
          { subSubCategory: { $in: saleQuery.__saleSlugs } }
        ];
      } else {
        saleQuery.mainCategory = "force_no_match";
      }
      delete saleQuery.__saleSlugs;
    }

    console.log("DEBUG: saleQuery is", JSON.stringify(saleQuery));
    let sales = await Sale.find(saleQuery)
      .select("-reviews")
      .populate("vendorId", "role subscription name isSystemVendor storeType")
      .lean();

    sales = sales.map(s => ({
      ...s,
      isSale: true,
      price: s.discountPrice || s.originalPrice,
    }));

    products = [...products, ...sales];

    // Score every product
    const VENDOR_BADGES = {
      business: "Verified Business",
      premium: "Elite Vendor",
    };

    products = products.map((p) => {
      const plan = p.vendorId?.subscription?.plan || "free";
      const vendorBadge = VENDOR_BADGES[plan] || "";

      return {
        ...p,
        vendorId: p.vendorId ? { ...p.vendorId, vendorBadge } : p.vendorId,
        rankingScore: this.computeScore(
          p,
          p.isOfficialProduct || p.isAdminProduct || p.vendorId?.isSystemVendor || false,
          plan
        ),
      };
    });

    // Sort descending by rank score
    products.sort((a, b) => b.rankingScore - a.rankingScore);

    // Optionally strip paid placements from organic listing
    if (excludeSponsored) {
      const now = new Date();
      products = products.filter(
        (p) =>
          !p.isSponsored &&
          !(p.promotedUntil && new Date(p.promotedUntil) > now)
      );
    }

    // Paginate in memory
    const total = products.length;
    const pageNum = Number(page);
    const limitNum = Number(limit);
    const skip = (pageNum - 1) * limitNum;
    const paginated = products.slice(skip, skip + limitNum);

    return {
      products: paginated,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
        hasNextPage: pageNum < Math.ceil(total / limitNum),
        hasPrevPage: pageNum > 1,
      },
    };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // PUBLIC: Search Products with Text Score + Ranking
  // ─────────────────────────────────────────────────────────────────────────
  async searchProducts(options = {}) {
    const {
      searchQuery = "",
      page = 1,
      limit = 20,
      category,
      minPrice,
      maxPrice,
      minRating = 0,
      brand,
    } = options;

    const query = { isActive: true, isApproved: true };

    if (category) {
      const cats = Array.isArray(category)
        ? category
        : String(category).split(",").map((s) => s.trim()).filter(Boolean);

      const resolved = await this._resolveCategoryIds(cats);
      const resolvedCatIds = resolved.ids;
      if (resolvedCatIds.length > 0) {
        query.$or = [
          { mainCategory: { $in: resolvedCatIds } },
          { subCategory: { $in: resolvedCatIds } },
          { subSubCategory: { $in: resolvedCatIds } }
        ];
      } else {
        query.mainCategory = new mongoose.Types.ObjectId();
      }
    }

    if (searchQuery && searchQuery.trim()) {
      query.$text = { $search: searchQuery.trim() };
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      query.price = {};
      if (minPrice !== undefined && Number(minPrice) > 0) {
        query.price.$gte = Number(minPrice);
      }
      if (maxPrice !== undefined && Number(maxPrice) > 0) {
        query.price.$lte = Number(maxPrice);
      }
      if (!Object.keys(query.price).length) delete query.price;
    }

    if (minRating > 0) {
      query.rating = { $gte: Number(minRating) };
    }

    if (brand && brand.trim()) {
      query.brand = new RegExp(escapeRegex(brand.trim()), "i");
    }

    let dbQuery = Product.find(query)
      .select("-reviews")
      .populate("vendorId", "role subscription name isSystemVendor storeType");

    if (searchQuery && searchQuery.trim()) {
      dbQuery = dbQuery.sort({ score: { $meta: "textScore" } });
    }

    let products = await dbQuery.lean();

    // Score every product
    const VENDOR_BADGES = {
      business: "Verified Business",
      premium: "Elite Vendor",
    };

    products = products.map((p) => {
      const plan = p.vendorId?.subscription?.plan || "free";
      const vendorBadge = VENDOR_BADGES[plan] || "";

      return {
        ...p,
        vendorId: p.vendorId ? { ...p.vendorId, vendorBadge } : p.vendorId,
        rankingScore: this.computeScore(
          p,
          p.isOfficialProduct || p.isAdminProduct || p.vendorId?.isSystemVendor || false,
          plan
        ),
      };
    });

    // Sort descending by rank score
    products.sort((a, b) => b.rankingScore - a.rankingScore);

    // Paginate in memory
    const total = products.length;
    const pageNum = Number(page);
    const limitNum = Number(limit);
    const skip = (pageNum - 1) * limitNum;
    const paginated = products.slice(skip, skip + limitNum);

    return {
      products: paginated,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
        hasNextPage: pageNum < Math.ceil(total / limitNum),
        hasPrevPage: pageNum > 1,
      },
    };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // PRIVATE: DB-level sort + pagination (price, newest, rating, best_selling)
  // ─────────────────────────────────────────────────────────────────────────
  async _dbLevelSort(query, sortBy, page, limit) {
    if (query.__saleSlugs) delete query.__saleSlugs;
    const sortMap = {
      price_asc:    { price: 1 },
      price_desc:   { price: -1 },
      newest:       { createdAt: -1 },
      rating:       { rating: -1, numReviews: -1 },
      best_selling: { totalSales: -1 },
    };
    const sortObj = sortMap[sortBy] || { createdAt: -1 };
    const skip = (page - 1) * limit;

    const [products, total] = await Promise.all([
      Product.find(query)
        .select("-reviews")
        .sort(sortObj)
        .skip(skip)
        .limit(limit)
        .populate("vendorId", "role subscription name")
        .lean(),
      Product.countDocuments(query),
    ]);

    return {
      products,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
        hasNextPage: page < Math.ceil(total / limit),
        hasPrevPage: page > 1,
      },
    };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // PRIVATE: Resolve slugs or ObjectIds to just ObjectIds to avoid Mongoose Cast errors
  // ─────────────────────────────────────────────────────────────────────────
  async _resolveCategoryIds(cats) {
    const ids = [];
    const slugs = [];
    
    const MainCategory = require("../models/mainCategory");
    const SubCategory = require("../models/subCategory");
    const SubSubCategory = require("../models/subSubCategory");

    const idsToLookup = [];
    const slugsToLookup = [];

    for (const cat of cats) {
      if (mongoose.Types.ObjectId.isValid(cat)) {
        idsToLookup.push(new mongoose.Types.ObjectId(cat));
      } else {
        slugsToLookup.push(cat);
        slugs.push(cat.toLowerCase());
      }
    }

    if (slugsToLookup.length > 0) {
      const regexes = slugsToLookup.map(slug => new RegExp(`^${escapeRegex(slug)}$`, 'i'));
      const [mFound, sFound, ssFound] = await Promise.all([
         MainCategory.find({ slug: { $in: regexes } }).select('_id slug').lean(),
         SubCategory.find({ slug: { $in: regexes } }).select('_id slug').lean(),
         SubSubCategory.find({ slug: { $in: regexes } }).select('_id slug').lean()
      ]);
      [...mFound, ...sFound, ...ssFound].forEach(doc => { ids.push(doc._id); if (doc.slug) slugs.push(doc.slug.toLowerCase()); });
    }
    
    if (idsToLookup.length > 0) {
      const [mFound, sFound, ssFound] = await Promise.all([
         MainCategory.find({ _id: { $in: idsToLookup } }).select('_id slug').lean(),
         SubCategory.find({ _id: { $in: idsToLookup } }).select('_id slug').lean(),
         SubSubCategory.find({ _id: { $in: idsToLookup } }).select('_id slug').lean()
      ]);
      [...mFound, ...sFound, ...ssFound].forEach(doc => { ids.push(doc._id); if (doc.slug) slugs.push(doc.slug.toLowerCase()); });
      
      idsToLookup.forEach(id => {
         if (!ids.find(i => i.equals(id))) ids.push(id);
      });
    }

    return { ids, slugs: [...new Set(slugs)] };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // PUBLIC: Compute the ranking score for a single product document
  // ─────────────────────────────────────────────────────────────────────────
  computeScore(product, isOfficial = false, vendorPlan = "free") {
    let score = 0;
    let organicScore = 0;
    const now = new Date();

    // ── Tier 1: Official university store override ─────────────────────────
    // isOfficialProduct is the single source of truth. officialPriority (0-100)
    // scales an additional bonus, keeping RankingEngine as sole ranking authority.
    if (isOfficial || product.isOfficialProduct || product.isAdminProduct) {
      score += WEIGHTS.OFFICIAL_PRODUCT + (product.officialPriority || 0) * OFFICIAL_PRIORITY_SCALE;
    }

    // ── Tier 2: Paid per-product promotion ────────────────────────────────
    if (product.promotedUntil && new Date(product.promotedUntil) > now) {
      score += WEIGHTS.PRODUCT_PROMOTION * (product.promotionTier || 1);
    }

    // New activeBoost feature (replaces older promotedUntil conceptually, though both can exist during transition)
    if (product.activeBoost && product.activeBoost.status === 'active') {
      const expiresAt = new Date(product.activeBoost.expiresAt);
      if (expiresAt > now) {
        score += product.activeBoost.rankingBonus || 0;
      }
    }

    // Account-wide sponsorship package
    if (product.isSponsored) {
      const pkgRank = { none: 0, bronze: 1, silver: 2, gold: 3, platinum: 5 };
      let sponsoredScore = WEIGHTS.SPONSORSHIP_PACKAGE * (pkgRank[product.sponsorshipPackage] || 1);
      
      // Add subscription-tier sponsored boost bonus
      sponsoredScore += subscriptionService.getSponsoredBoost(vendorPlan);
      score += sponsoredScore;
    }

    // ── Tier 3: Dynamic badge system ──────────────────────────────────────
    if (product.isFeatured) score += WEIGHTS.FEATURED;

    // New dynamic badges[] array — each badge adds its own weight.
    // Also reads legacy badge string for backwards compatibility.
    const allBadges = new Set([
      ...(Array.isArray(product.badges) ? product.badges : []),
      ...(product.badge ? [product.badge] : []),
    ]);

    const badgeWeights = {
      best_seller:   WEIGHTS.BEST_SELLER,
      trending:      WEIGHTS.TRENDING,
      top_rated:     WEIGHTS.TOP_RATED,
      new_arrival:   WEIGHTS.NEW_ARRIVAL,
      hot:           WEIGHTS.NEW_ARRIVAL,
      limited:       WEIGHTS.NEW_ARRIVAL,
      new:           WEIGHTS.NEW_ARRIVAL,
      premium_vendor: WEIGHTS.PREMIUM_VENDOR,
      flash_sale:    WEIGHTS.FLASH_SALE,
      verified:      WEIGHTS.VERIFIED,
      // 'official' and 'featured' and 'sponsored' are handled by their own tiers above
    };
    for (const b of allBadges) {
      score += badgeWeights[b] || 0;
    }

    // ── Tier 4: Organic score ──────────────────────────────────────────────
    organicScore += Math.min((product.totalSales || 0) * WEIGHTS.SALES_PER_UNIT, 10_000);
    organicScore += (product.conversionRate || 0) * WEIGHTS.CONVERSION;
    organicScore += (product.rating || 0) * WEIGHTS.RATING;
    organicScore += Math.min((product.numReviews || 0) * WEIGHTS.REVIEW, 3_000);
    organicScore += (product.viewCount || 0) * WEIGHTS.VIEWS;
    organicScore += (product.wishlistCount || 0) * WEIGHTS.WISHLIST;
    organicScore += (product.engagementScore || 0) * WEIGHTS.ENGAGEMENT;

    // Freshness bonus
    if (product.createdAt) {
      const daysOld =
        (now - new Date(product.createdAt)) / (1000 * 60 * 60 * 24);
      if (daysOld < 30) {
        organicScore += (30 - daysOld) * WEIGHTS.FRESHNESS;
      }
    }

    // ── Subscription tier multiplier ──────────────────────────────────────
    const tierMultiplier = subscriptionService.getRankingMultiplier(vendorPlan);
    organicScore *= tierMultiplier;

    score += organicScore;
    return Math.round(score);
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Convenience helpers (unchanged from original, kept for other routes)
  // ─────────────────────────────────────────────────────────────────────────

  async getBestSellers(limit = 20, options = {}) {
    const query = { isActive: true, isApproved: true, totalSales: { $gt: 0 } };
    if (options.category) {
      const resolvedObj = await this._resolveCategoryIds([options.category]);
      const resolved = resolvedObj.ids;
      if (resolved.length > 0) {
        query.$or = [
          { mainCategory: { $in: resolved } },
          { subCategory: { $in: resolved } },
          { subSubCategory: { $in: resolved } }
        ];
      } else {
        query.mainCategory = new mongoose.Types.ObjectId();
      }
    }
    if (options.vendorId) query.vendorId = options.vendorId;

    const products = await Product.find(query)
      .select("-reviews")
      .sort({ totalSales: -1, rating: -1 })
      .limit(limit)
      .lean();

    return products.map((p) => ({ ...p, badge: "best_seller" }));
  }

  async getTrending(limit = 20, options = {}) {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const query = {
      isActive: true,
      isApproved: true,
      createdAt: { $gte: thirtyDaysAgo },
      $or: [
        { viewCount: { $gt: 100 } },
        { wishlistCount: { $gt: 10 } },
        { totalSales: { $gt: 5 } },
      ],
    };
    if (options.category) {
      const resolvedObj = await this._resolveCategoryIds([options.category]);
      const resolved = resolvedObj.ids;
      if (resolved.length > 0) {
        query.$or = [
          { mainCategory: { $in: resolved } },
          { subCategory: { $in: resolved } },
          { subSubCategory: { $in: resolved } }
        ];
      } else {
        query.mainCategory = new mongoose.Types.ObjectId();
      }
    }

    const products = await Product.find(query)
      .select("-reviews")
      .sort({ engagementScore: -1, viewCount: -1, createdAt: -1 })
      .limit(limit)
      .lean();

    return products.map((p) => ({ ...p, badge: "trending" }));
  }

  async getTopRated(limit = 20, options = {}) {
    const query = {
      isActive: true,
      isApproved: true,
      rating: { $gte: 4 },
      numReviews: { $gte: 5 },
    };
    if (options.category) {
      const resolvedObj = await this._resolveCategoryIds([options.category]);
      const resolved = resolvedObj.ids;
      if (resolved.length > 0) {
        query.$or = [
          { mainCategory: { $in: resolved } },
          { subCategory: { $in: resolved } },
          { subSubCategory: { $in: resolved } }
        ];
      } else {
        query.mainCategory = new mongoose.Types.ObjectId();
      }
    }

    const products = await Product.find(query)
      .select("-reviews")
      .sort({ rating: -1, numReviews: -1 })
      .limit(limit)
      .lean();

    return products.map((p) => ({ ...p, badge: "top_rated" }));
  }

  async getNewArrivals(limit = 20, options = {}) {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const query = {
      isActive: true,
      isApproved: true,
      createdAt: { $gte: thirtyDaysAgo },
    };
    if (options.category) {
      const resolvedObj = await this._resolveCategoryIds([options.category]);
      const resolved = resolvedObj.ids;
      if (resolved.length > 0) {
        query.$or = [
          { mainCategory: { $in: resolved } },
          { subCategory: { $in: resolved } },
          { subSubCategory: { $in: resolved } }
        ];
      } else {
        query.mainCategory = new mongoose.Types.ObjectId();
      }
    }

    const products = await Product.find(query)
      .select("-reviews")
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    return products.map((p) => ({ ...p, badge: "new_arrival" }));
  }

  async getPersonalizedRecommendations(userId, limit = 20) {
    const [wishlist, orders] = await Promise.all([
      Wishlist.findOne({ user: userId }).populate("items.product", "mainCategory"),
      Order.find({ user: userId })
        .sort({ createdAt: -1 })
        .limit(20)
        .populate("items.productId", "mainCategory"),
    ]);

    const interestCategories = new Set();
    if (wishlist) {
      wishlist.items.forEach((item) => {
        if (item.product?.mainCategory)
          interestCategories.add(String(item.product.mainCategory));
      });
    }
    if (orders) {
      orders.forEach((order) => {
        order.items.forEach((item) => {
          if (item.productId?.mainCategory)
            interestCategories.add(String(item.productId.mainCategory));
        });
      });
    }

    if (!interestCategories.size) return this.getTrending(limit);

    const products = await Product.find({
      isActive: true,
      isApproved: true,
      mainCategory: { $in: [...interestCategories] },
    })
      .select("-reviews")
      .sort({ searchScore: -1 })
      .limit(limit)
      .lean();

    return products;
  }

  async getFrequentlyBoughtTogether(productId, limit = 6) {
    const orders = await Order.find({ "items.productId": productId }).limit(50);

    const coOccurrence = new Map();
    orders.forEach((order) => {
      order.items.forEach((item) => {
        const id = item.productId?.toString();
        if (id && id !== productId.toString()) {
          coOccurrence.set(id, (coOccurrence.get(id) || 0) + item.quantity);
        }
      });
    });

    const sorted = [...coOccurrence.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([id]) => id);

    if (!sorted.length) return [];

    const products = await Product.find({
      _id: { $in: sorted },
      isActive: true,
    })
      .select("-reviews")
      .lean();

    return sorted
      .map((id) => products.find((p) => p._id.toString() === id))
      .filter(Boolean);
  }

  async getSimilarProducts(productId, limit = 8) {
    const product = await Product.findById(productId).lean();
    if (!product) return [];

    const priceRange = product.price * 0.3;

    const similar = await Product.find({
      _id: { $ne: productId },
      isActive: true,
      isApproved: true,
      $or: [
        { mainCategory: product.mainCategory },
        { subCategory: product.subCategory },
      ],
      price: {
        $gte: product.price - priceRange,
        $lte: product.price + priceRange,
      },
    })
      .select("-reviews")
      .sort({ rating: -1, totalSales: -1 })
      .limit(limit)
      .lean();

    return similar;
  }
}

module.exports = new RankingEngine();
`


# FILE: services\skuGenerator.js

`javascript
const crypto = require("crypto");

class SKUGenerator {
  constructor() {
    this.vendorPrefixes = {};
    this.categoryCodes = {};
  }

  /**
   * Generate intelligent SKU: VENDOR-CATEGORY-VARIANT-COLOR-SIZE
   * Example: ABU-ELE-LAP-BLK-256
   */
  generate(vendor, category, variant = {}) {
    const vendorPrefix = this.getVendorPrefix(vendor.name || vendor._id);
    const categoryCode = this.getCategoryCode(category);
    const variantCode = this.getVariantCode(variant);
    const colorCode = variant.color ? this.getColorCode(variant.color) : "XX";
    const sizeCode = variant.size ? variant.size.toUpperCase().replace(/[^A-Z0-9]/g, "") : "00";
    const unique = crypto.randomBytes(2).toString("hex").toUpperCase();

    const skuParts = [vendorPrefix, categoryCode, variantCode, colorCode, sizeCode].filter(Boolean);
    return `${skuParts.join("-")}-${unique}`;
  }

  /**
   * Generate a GTIN-compatible barcode (EAN-13 style)
   */
  generateBarcode() {
    const prefix = "200"; // marketplace prefix
    const random = String(Math.floor(Math.random() * 1000000000)).padStart(9, "0");
    const barcode = prefix + random;

    // Calculate check digit
    let sum = 0;
    for (let i = 0; i < barcode.length; i++) {
      sum += parseInt(barcode[i]) * (i % 2 === 0 ? 1 : 3);
    }
    const checkDigit = (10 - (sum % 10)) % 10;

    return barcode + checkDigit;
  }

  getVendorPrefix(name) {
    if (this.vendorPrefixes[name]) return this.vendorPrefixes[name];

    const words = name.split(/[\s_-]+/);
    let prefix = "";
    if (words.length >= 2) {
      prefix = words[0].substring(0, 2) + words[1].substring(0, 1);
    } else {
      prefix = name.substring(0, 3);
    }

    this.vendorPrefixes[name] = prefix.toUpperCase();
    return this.vendorPrefixes[name];
  }

  getCategoryCode(category) {
    if (!category) return "GEN";
    
    let catStr = typeof category === "string" ? category : category?.slug || category?.name || category?.toString() || "GEN";
    if (this.categoryCodes[catStr]) return this.categoryCodes[catStr];

    const words = catStr.split(/[\s_/\-]+/);
    let code = "";
    if (words.length >= 2) {
      code = words.map(w => w[0]).join("").substring(0, 3);
    } else {
      code = catStr.substring(0, 3);
    }

    this.categoryCodes[catStr] = code.toUpperCase();
    return this.categoryCodes[catStr];
  }

  getVariantCode(variant) {
    if (variant.sku) return variant.sku.substring(0, 3).toUpperCase();
    if (variant.material) return variant.material.substring(0, 3).toUpperCase();
    if (variant.storage) return variant.storage.toString();
    if (variant.ram) return `RAM${variant.ram}`;
    return "VAR";
  }

  getColorCode(color) {
    const colorMap = {
      black: "BLK", white: "WHT", red: "RED", blue: "BLU", green: "GRN",
      yellow: "YLW", purple: "PPL", orange: "ORG", pink: "PNK", gray: "GRY",
      grey: "GRY", brown: "BRN", gold: "GLD", silver: "SLV", navy: "NVY",
      beige: "BGE", ivory: "IVY", teal: "TEL", maroon: "MRN", coral: "CRL",
    };
    return colorMap[color.toLowerCase()] || color.substring(0, 3).toUpperCase();
  }

  // ─── Official University Store SKU Generator (Phase 2) ───────────────────
  // Produces a locked ABD- (or store-specific) prefix SKU.
  // This does NOT replace generate(). It is a separate code path triggered
  // only when a System Vendor creates a product via adminController.
  //
  // storeType → prefix mapping mirrors officialStoreConfig in vendorModel:
  //   abuad_supply  → ABD   (primary ABUAD Supply store)
  //   bookshop      → BKS
  //   ict_centre    → ICT
  //   medical_centre→ MED
  //   admissions    → ADM
  //   hostels       → HST
  //
  // Example output:  ABD-ELE-LAP-BLK-256-C9E1

  /** @type {Object<string,string>} */
  static OFFICIAL_STORE_PREFIXES = {
    abuad_supply:   "ABD",
    bookshop:       "BKS",
    ict_centre:     "ICT",
    medical_centre: "MED",
    admissions:     "ADM",
    hostels:        "HST",
    default:        "ABD", // fallback
  };

  /**
   * Generate an official store SKU.
   * @param {string} storeType   – one of the enum values in vendorModel.storeType
   * @param {object|string} category – SubCategory document or slug string
   * @param {object} [variant]   – same variant shape as generate()
   * @returns {string}           – e.g. "ABD-ELE-LAP-BLK-256-C9E1"
   */
  generateOfficial(storeType = "abuad_supply", category, variant = {}) {
    const prefix =
      SKUGenerator.OFFICIAL_STORE_PREFIXES[storeType] ||
      SKUGenerator.OFFICIAL_STORE_PREFIXES.default;

    // Derive category code from slug/name string or object
    const catValue =
      typeof category === "string"
        ? category
        : category?.slug || category?.name || "GEN";

    const categoryCode = this.getCategoryCode(catValue);
    const variantCode  = this.getVariantCode(variant);
    const colorCode    = variant.color ? this.getColorCode(variant.color) : "XX";
    const sizeCode     = variant.size
      ? variant.size.toUpperCase().replace(/[^A-Z0-9]/g, "")
      : "00";
    const unique = crypto.randomBytes(2).toString("hex").toUpperCase();

    const skuParts = [prefix, categoryCode, variantCode, colorCode, sizeCode].filter(Boolean);
    return `${skuParts.join("-")}-${unique}`;
  }
}

module.exports = new SKUGenerator();

`


# FILE: services\subscriptionService.js

`javascript
/**
 * Subscription Service
 *
 * Central business logic for the tiered subscription system.
 * All tier-specific decisions (limits, features, multipliers) flow through here.
 */

const mongoose = require("mongoose");
const SubscriptionPlan = require("../models/subscriptionPlanModel");
const VendorSubscription = require("../models/vendorSubscriptionModel");
const SubscriptionPayment = require("../models/subscriptionPaymentModel");
const SubscriptionHistory = require("../models/subscriptionHistoryModel");
const badgeService = require("./badgeService");
const { sendSubscriptionPaymentEmails } = require("../utils/vendorEmailHelper");
const Product = require("../models/productModel");
const Vendor = require("../models/vendorModel");

const TIER_MULTIPLIERS = {
  free: 1.0,
  starter: 1.2,
  growth: 1.5,
  business: 2.0,
  premium: 3.0,
};

const TIER_ORDER = ["free", "starter", "growth", "business", "premium"];

class SubscriptionService {
  // ─── Plan Lookup ─────────────────────────────────────────────
  async getPlan(slug) {
    return SubscriptionPlan.findOne({ slug, isActive: true }).lean();
  }

  async getAllPlans() {
    return SubscriptionPlan.find({ isActive: true }).sort({ sortOrder: 1 }).lean();
  }

  async getPlanById(id) {
    return SubscriptionPlan.findById(id).lean();
  }

  // ─── Vendor Subscription ────────────────────────────────────
  async getVendorSubscription(vendorId) {
    return VendorSubscription.findOne({ vendor: vendorId })
      .populate("plan")
      .lean();
  }

  /**
   * Create or get the FREE subscription for a vendor (called on vendor approval)
   */
  async ensureFreeSubscription(vendorId) {
    let sub = await VendorSubscription.findOne({ vendor: vendorId });
    if (sub) return sub;

    const freePlan = await SubscriptionPlan.findOne({ slug: "free" });
    if (!freePlan) throw new Error("FREE plan not found in DB");

    sub = await VendorSubscription.create({
      vendor: vendorId,
      plan: freePlan._id,
      planSlug: "free",
      status: "active",
      startDate: new Date(),
      expiresAt: null, // free never expires
      autoRenew: false,
      productLimits: {
        maxProducts: freePlan.productLimit,
        maxSponsoredSlots: freePlan.maxSponsoredSlots,
      },
      features: {
        sponsoredEligibility: freePlan.sponsoredEligibility,
        homepageVisibility: freePlan.homepageVisibility,
        advancedAnalytics: freePlan.advancedAnalytics,
        prioritySearch: freePlan.prioritySearch,
        dedicatedSupport: freePlan.dedicatedSupport,
        earlyAccess: freePlan.earlyAccess,
        featuredSlotGuaranteed: freePlan.featuredSlotGuaranteed,
        permanentSponsored: freePlan.permanentSponsored,
      },
    });

    await this.recordHistory(vendorId, sub._id, {
      action: "created",
      toPlan: { slug: "free", name: "FREE" },
      toStatus: "active",
      changedBy: "system",
      reason: "Vendor approved — free plan assigned",
    });

    // Update vendor model
    await Vendor.findByIdAndUpdate(vendorId, {
      "subscription.status": "active",
      "subscription.plan": "free",
      promoCredits: freePlan.promoCredits || 0,
    });

    return sub;
  }

  /**
   * Calculate price based on plan and billing cycle
   */
  calculatePrice(plan, billingCycle) {
    if (billingCycle === "yearly") {
      // 2 months free discount: yearlyPrice already accounts for this
      return plan.yearlyPrice;
    }
    return plan.monthlyPrice;
  }

  /**
   * Initiate a new subscription or upgrade/renewal via Paystack
   */
  async initiatePayment(vendor, plan, billingCycle, cycleType) {
    const VendorSubscription = require("../models/vendorSubscriptionModel");
    const axios = require("axios");

    let vendorSub = await VendorSubscription.findOne({ vendor: vendor._id });

    const amount = this.calculatePrice(plan, billingCycle);
    const amountKobo = Math.round(amount * 100); // Paystack uses kobo

    const metadata = {
      vendorId: vendor._id.toString(),
      type: "subscription",
      planSlug: plan.slug,
      billingCycle,
      cycle: cycleType, // "new" | "renewal" | "upgrade" | "downgrade"
      subscriptionId: vendorSub?._id?.toString() || "",
    };

    const response = await axios.post(
      "https://api.paystack.co/transaction/initialize",
      {
        email: vendor.email,
        amount: amountKobo,
        metadata,
        callback_url: `${process.env.BACKEND_URL || "http://localhost:8000"}/api/subscriptions/callback`,
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
          "Content-Type": "application/json",
        },
        timeout: 15000,
      }
    );

    return {
      paymentUrl: response.data.data.authorization_url,
      reference: response.data.data.reference,
      amount,
    };
  }

  /**
   * Verify Paystack payment and activate/upgrade subscription
   */
  async verifyAndActivate(reference) {
    const axios = require("axios");

    const response = await axios.get(
      `https://api.paystack.co/transaction/verify/${reference}`,
      {
        headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` },
      }
    );

    const paymentData = response.data.data;
    if (paymentData.status !== "success") {
      throw new Error("Payment verification failed");
    }

    const { vendorId, planSlug, billingCycle, cycle, subscriptionId } = paymentData.metadata;
    const vendor = await Vendor.findById(vendorId);
    if (!vendor) throw new Error("Vendor not found");

    const plan = await SubscriptionPlan.findOne({ slug: planSlug });
    if (!plan) throw new Error("Plan not found");

    const amount = paymentData.amount / 100; // convert from kobo

    // Find or create VendorSubscription
    let vendorSub = subscriptionId
      ? await VendorSubscription.findById(subscriptionId)
      : await VendorSubscription.findOne({ vendor: vendorId });

    const previousPlanSlug = vendorSub?.planSlug || "free";
    const previousPlanName = vendorSub?.plan?.name || "FREE";

    const now = new Date();
    const isYearly = billingCycle === "yearly";
    const daysToAdd = isYearly ? 365 : 30;

    let expiresAt;
    if (cycle === "new" || cycle === "upgrade") {
      expiresAt = new Date(now);
      expiresAt.setDate(expiresAt.getDate() + daysToAdd);
    } else {
      // renewal — extend from current expiry
      expiresAt = vendorSub?.expiresAt && vendorSub.expiresAt > now
        ? new Date(vendorSub.expiresAt)
        : new Date(now);
      expiresAt.setDate(expiresAt.getDate() + daysToAdd);
    }

    const subData = {
      vendor: vendorId,
      plan: plan._id,
      planSlug: plan.slug,
      status: "active",
      billingCycle,
      startDate: vendorSub?.startDate || now,
      expiresAt,
      autoRenew: true,
      lastPaymentReference: reference,
      lastPaymentDate: now,
      productLimits: {
        maxProducts: plan.productLimit,
        maxSponsoredSlots: plan.maxSponsoredSlots,
      },
      features: {
        sponsoredEligibility: plan.sponsoredEligibility,
        homepageVisibility: plan.homepageVisibility,
        advancedAnalytics: plan.advancedAnalytics,
        prioritySearch: plan.prioritySearch,
        dedicatedSupport: plan.dedicatedSupport,
        earlyAccess: plan.earlyAccess,
        featuredSlotGuaranteed: plan.featuredSlotGuaranteed,
        permanentSponsored: plan.permanentSponsored,
      },
      gracePeriodEndsAt: null,
      cancelledAt: null,
    };

    if (vendorSub) {
      // Save previous plan for history
      vendorSub.previousPlan = {
        slug: previousPlanSlug,
        name: previousPlanName,
      };
      Object.assign(vendorSub, subData);
      await vendorSub.save();
    } else {
      vendorSub = await VendorSubscription.create(subData);
    }

    // Save payment record
    const payment = await SubscriptionPayment.create({
      vendor: vendorId,
      subscription: vendorSub._id,
      plan: plan._id,
      planSlug: plan.slug,
      billingCycle,
      amount,
      currency: paymentData.currency || "NGN",
      paystackReference: reference,
      paymentStatus: "completed",
      paystackResponse: paymentData,
      metadata: {
        vendorEmail: vendor.email,
        vendorName: vendor.name,
        paymentCycle: cycle,
        previousPlan: previousPlanSlug,
        newPlan: plan.slug,
      },
      paidAt: now,
      periodStart: now,
      periodEnd: expiresAt,
    });

    // Generate invoice number
    payment.invoiceNumber = `SUB-INV-${payment._id.toString().slice(-8).toUpperCase()}`;
    await payment.save();

    // Record history
    const actionMap = {
      new: "activated",
      renewal: "renewed",
      upgrade: "upgraded",
      downgrade: "downgraded",
    };

    await this.recordHistory(vendorId, vendorSub._id, {
      action: actionMap[cycle] || "activated",
      fromPlan: { slug: previousPlanSlug, name: previousPlanName },
      toPlan: { slug: plan.slug, name: plan.name },
      fromStatus: vendorSub?.status || "inactive",
      toStatus: "active",
      billingCycle,
      amount,
      paystackReference: reference,
      changedBy: "vendor",
    });

    // Update vendor model subscription field
    await Vendor.findByIdAndUpdate(vendorId, {
      "subscription.status": "active",
      "subscription.plan": plan.slug,
      "subscription.startDate": vendorSub.startDate,
      "subscription.expiresAt": expiresAt,
      promoCredits: plan.promoCredits || 0, // Reset and grant new credits for the cycle
    });

    // If upgrade, update existing sponsored products' boost
    if (cycle === "upgrade" && plan.sponsoredBoost > 0) {
      await Product.updateMany(
        { vendorId, isSponsored: true },
        { $set: { sponsorshipPackage: "silver" } }
      );
    }

    // Phase 4.2 - Automatic Badge Trigger
    await badgeService.refreshVendorBadges(vendorId);

    // --- NEW: Send Vendor Subscription Payment Emails ---
    sendSubscriptionPaymentEmails(vendor.email, vendor.name, plan.name, amount).catch(err => console.error(err));

    return { vendorSub: vendorSub.toObject(), payment: payment.toObject() };
  }

  /**
   * Handle payment failure — vendor enters grace period
   */
  async handlePaymentFailure(paystackReference) {
    const SubscriptionPayment = require("../models/subscriptionPaymentModel");

    const payment = await SubscriptionPayment.findOne({ paystackReference });
    if (!payment) throw new Error("Payment not found");

    payment.paymentStatus = "failed";
    await payment.save();

    const vendorSub = await VendorSubscription.findById(payment.subscription);
    if (!vendorSub) throw new Error("Subscription not found");

    // 7-day grace period
    const graceEnd = new Date();
    graceEnd.setDate(graceEnd.getDate() + 7);

    vendorSub.status = "grace_period";
    vendorSub.gracePeriodEndsAt = graceEnd;
    await vendorSub.save();

    await this.recordHistory(vendorSub.vendor, vendorSub._id, {
      action: "payment_failed",
      toStatus: "grace_period",
      amount: payment.amount,
      paystackReference,
      changedBy: "system",
      reason: "Payment failed — grace period until " + graceEnd.toISOString(),
    });

    return vendorSub;
  }

  /**
   * Schedule a downgrade (applied at period end)
   */
  async scheduleDowngrade(vendorId, targetPlanSlug) {
    const vendorSub = await VendorSubscription.findOne({ vendor: vendorId });
    if (!vendorSub) throw new Error("No active subscription");

    const targetPlan = await SubscriptionPlan.findOne({ slug: targetPlanSlug });
    if (!targetPlan) throw new Error("Target plan not found");

    vendorSub.downgradeScheduled = {
      toPlan: targetPlanSlug,
      atDate: vendorSub.expiresAt,
    };
    await vendorSub.save();

    await this.recordHistory(vendorId, vendorSub._id, {
      action: "downgrade_scheduled",
      fromPlan: { slug: vendorSub.planSlug, name: vendorSub.planSlug },
      toPlan: { slug: targetPlanSlug, name: targetPlan.name },
      changedBy: "vendor",
      reason: `Scheduled downgrade at period end (${vendorSub.expiresAt.toISOString()})`,
    });

    return vendorSub;
  }

  /**
   * Cancel auto-renewal
   */
  async cancelSubscription(vendorId) {
    const vendorSub = await VendorSubscription.findOne({ vendor: vendorId });
    if (!vendorSub) throw new Error("No active subscription");

    vendorSub.autoRenew = false;
    vendorSub.cancelledAt = new Date();
    await vendorSub.save();

    await this.recordHistory(vendorId, vendorSub._id, {
      action: "cancelled",
      fromPlan: { slug: vendorSub.planSlug, name: vendorSub.planSlug },
      toStatus: "cancelled",
      changedBy: "vendor",
      reason: "Vendor cancelled auto-renewal",
    });

    return vendorSub;
  }

  /**
   * Apply downgrade — used by cron or admin
   */
  async applyDowngrade(vendorSub) {
    const targetSlug = vendorSub.downgradeScheduled?.toPlan;
    if (!targetSlug) return;

    const plan = await SubscriptionPlan.findOne({ slug: targetSlug });
    if (!plan) throw new Error("Target plan not found");

    const previousSlug = vendorSub.planSlug;
    const previousName = previousSlug.toUpperCase();

    vendorSub.plan = plan._id;
    vendorSub.planSlug = plan.slug;
    vendorSub.downgradeScheduled = null;
    vendorSub.productLimits = {
      maxProducts: plan.productLimit,
      maxSponsoredSlots: plan.maxSponsoredSlots,
    };
    vendorSub.features = {
      sponsoredEligibility: plan.sponsoredEligibility,
      homepageVisibility: plan.homepageVisibility,
      advancedAnalytics: plan.advancedAnalytics,
      prioritySearch: plan.prioritySearch,
      dedicatedSupport: plan.dedicatedSupport,
      earlyAccess: plan.earlyAccess,
      featuredSlotGuaranteed: plan.featuredSlotGuaranteed,
      permanentSponsored: plan.permanentSponsored,
    };
    await vendorSub.save();

    await this.recordHistory(vendorSub.vendor, vendorSub._id, {
      action: "downgrade_applied",
      fromPlan: { slug: previousSlug, name: previousName },
      toPlan: { slug: plan.slug, name: plan.name },
      fromStatus: vendorSub.status,
      toStatus: "active",
      changedBy: "system",
      reason: "Scheduled downgrade applied",
    });

    // If vendor exceeds new product limit, deactivate excess products
    if (plan.productLimit > 0) {
      const productCount = await Product.countDocuments({ vendorId: vendorSub.vendor, isActive: true });
      if (productCount > plan.productLimit) {
        const excess = await Product.find({ vendorId: vendorSub.vendor, isActive: true })
          .sort({ totalSales: 1, createdAt: -1 }) // deactivate worst performers first
          .limit(productCount - plan.productLimit);
        const excessIds = excess.map((p) => p._id);
        await Product.updateMany(
          { _id: { $in: excessIds } },
          { isActive: false, isApproved: false }
        );
      }
    }

    // Update vendor model
    await Vendor.findByIdAndUpdate(vendorSub.vendor, {
      "subscription.plan": plan.slug,
    });

    // Phase 4.2 - Automatic Badge Trigger
    await badgeService.refreshVendorBadges(vendorSub.vendor);
  }

  /**
   * Handle subscription expiry — downgrade to FREE
   */
  async handleExpiry(vendorSub) {
    const freePlan = await SubscriptionPlan.findOne({ slug: "free" });
    if (!freePlan) throw new Error("FREE plan not found");

    const previousSlug = vendorSub.planSlug;

    vendorSub.plan = freePlan._id;
    vendorSub.planSlug = "free";
    vendorSub.status = "active"; // free is always "active"
    vendorSub.expiresAt = null;
    vendorSub.autoRenew = false;
    vendorSub.gracePeriodEndsAt = null;
    vendorSub.productLimits = {
      maxProducts: freePlan.productLimit,
      maxSponsoredSlots: 0,
    };
    vendorSub.features = {
      sponsoredEligibility: false,
      homepageVisibility: false,
      advancedAnalytics: false,
      prioritySearch: false,
      dedicatedSupport: false,
      earlyAccess: false,
      featuredSlotGuaranteed: false,
      permanentSponsored: false,
    };
    vendorSub.previousPlan = {
      slug: previousSlug,
      name: previousSlug.toUpperCase(),
    };
    await vendorSub.save();

    await this.recordHistory(vendorSub.vendor, vendorSub._id, {
      action: "auto_downgraded_free",
      fromPlan: { slug: previousSlug, name: previousSlug.toUpperCase() },
      toPlan: { slug: "free", name: "FREE" },
      fromStatus: "expired",
      toStatus: "active",
      changedBy: "system",
      reason: "Subscription expired — auto-downgraded to FREE",
    });

    // Deactivate sponsored products
    await Product.updateMany(
      { vendorId: vendorSub.vendor, isSponsored: true },
      { isSponsored: false, sponsorshipPackage: "none" }
    );

    // Enforce product limit
    if (freePlan.productLimit > 0) {
      const productCount = await Product.countDocuments({ vendorId: vendorSub.vendor, isActive: true });
      if (productCount > freePlan.productLimit) {
        const excess = await Product.find({ vendorId: vendorSub.vendor, isActive: true })
          .sort({ totalSales: 1, createdAt: -1 })
          .limit(productCount - freePlan.productLimit);
        const excessIds = excess.map((p) => p._id);
        await Product.updateMany(
          { _id: { $in: excessIds } },
          { isActive: false, isApproved: false }
        );
      }
    }

    // Update vendor model
    await Vendor.findByIdAndUpdate(vendorSub.vendor, {
      "subscription.status": "active",
      "subscription.plan": "free",
      "subscription.expiresAt": null,
    });
  }

  /**
   * Handle grace period expiry — auto-downgrade to FREE
   */
  async handleGracePeriodEnd(vendorSub) {
    vendorSub.status = "expired";
    await vendorSub.save();

    await this.recordHistory(vendorSub.vendor, vendorSub._id, {
      action: "grace_period_ended",
      fromStatus: "grace_period",
      toStatus: "expired",
      changedBy: "system",
    });

    await this.handleExpiry(vendorSub);
  }

  /**
   * Get vendor's subscription ranking multiplier
   */
  getRankingMultiplier(planSlug) {
    return TIER_MULTIPLIERS[planSlug] || 1.0;
  }

  /**
   * Get sponsored boost value for a plan
   */
  getSponsoredBoost(planSlug) {
    const boosts = {
      free: 0,
      starter: 10,
      growth: 25,
      business: 50,
      premium: 100,
    };
    return boosts[planSlug] || 0;
  }

  // ─── Dashboard Integration ──────────────────────────────────────────
  async getVendorDashboardDetails(vendorId) {
    const sub = await VendorSubscription.findOne({ vendor: vendorId }).populate('plan').lean();
    if (!sub) return null;

    // Remaining product limit
    const limit = sub.productLimits?.maxProducts;
    let remainingProductLimit = "unlimited";
    if (limit !== -1) {
      const currentProducts = await Product.countDocuments({ vendorId, isActive: true });
      remainingProductLimit = Math.max(0, limit - currentProducts);
    }

    // Remaining sponsored slots
    const sponsoredLimit = sub.productLimits?.maxSponsoredSlots || 0;
    let remainingSponsoredSlots = 0;
    if (sponsoredLimit > 0) {
      const activeSponsored = await Product.countDocuments({ 
        vendorId, 
        isSponsored: true,
        isActive: true 
      });
      remainingSponsoredSlots = Math.max(0, sponsoredLimit - activeSponsored);
    }

    return {
      status: sub.status,
      plan: sub.planSlug,
      expiry: sub.expiresAt,
      productLimit: {
        max: limit === -1 ? "unlimited" : limit,
        remaining: remainingProductLimit
      },
      sponsoredSlots: {
        max: sponsoredLimit,
        remaining: remainingSponsoredSlots
      },
      features: sub.features,
      rankingMultiplier: this.getRankingMultiplier(sub.planSlug),
      homepageVisibility: sub.features?.homepageVisibility || false,
      analyticsAvailability: sub.features?.advancedAnalytics || false
    };
  }

  /**
   * Check if vendor can create more products
   */
  async canCreateProduct(vendorId) {
    const sub = await VendorSubscription.findOne({ vendor: vendorId });
    if (!sub) return { allowed: false, reason: "No subscription found" };
    if (sub.status !== "active" && sub.status !== "grace_period")
      return { allowed: false, reason: "Subscription not active" };
    const limit = sub.productLimits?.maxProducts;
    if (limit === -1) return { allowed: true }; // unlimited
    const count = await Product.countDocuments({ vendorId, isActive: true });
    if (count >= limit)
      return { allowed: false, reason: `Product limit reached (${limit})` };
    return { allowed: true };
  }

  /**
   * Check if vendor can sponsor more products
   */
  async canSponsorProduct(vendorId) {
    const sub = await VendorSubscription.findOne({ vendor: vendorId }).populate("plan");
    if (!sub) return { allowed: false, reason: "No subscription found" };

    if (sub.status !== "active" && sub.status !== "grace_period")
      return { allowed: false, reason: "Subscription not active" };

    if (!sub.features?.sponsoredEligibility) {
      return { allowed: false, reason: "Your subscription plan does not support sponsored products." };
    }

    const limit = sub.productLimits?.maxSponsoredSlots || 0;
    if (limit === -1) return { allowed: true }; // unlimited

    const count = await Product.countDocuments({ vendorId, isSponsored: true });
    if (count >= limit)
      return { allowed: false, reason: `Sponsored product limit reached (${limit}). Upgrade your plan to sponsor more.` };

    return { allowed: true, isPermanent: sub.features?.permanentSponsored || false };
  }

  /**
   * Record history entry
   */
  async recordHistory(vendorId, subscriptionId, data) {
    try {
      await SubscriptionHistory.create({
        vendor: vendorId,
        subscription: subscriptionId,
        ...data,
      });
    } catch (err) {
      console.error("Failed to record subscription history:", err.message);
    }
  }
}

module.exports = new SubscriptionService();

`
