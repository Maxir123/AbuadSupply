const expressAsyncHandler = require("express-async-handler");
const cloudinary = require("cloudinary").v2;
const mongoose = require("mongoose");
const { isSafePublicUrl } = require("../core/validate");
const { logAuditSafe } = require("../core/audit");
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
const VendorPayment = require("../models/vendorPaymentModel");
const Notification = require("../models/notificationModel");
const { createUserNotification } = require("./userNotificationController");
const VendorNotification = require("../models/vendorNotificationModel");
const ProductBoost = require("../models/productBoostModel");

// Get Admin Profile
const getAdminProfile = expressAsyncHandler(async (req, res) => {
  const admin = await Admin.findById(req.admin._id).select("-password -resetPasswordToken -resetPasswordExpire");
  if (admin) {
    res.status(200).json({ success: true, admin });
  } else {
    return res.status(404).json({ message: "Admin not found" });
  }
});

// Update Admin Profile (allowlist fields only; Clerk handles auth & email)
const updateAdminProfile = expressAsyncHandler(async (req, res) => {
  const admin = await Admin.findById(req.admin._id).select("-password -resetPasswordToken -resetPasswordExpire");
  if (!admin) return res.status(404).json({ message: "Admin not found" });

  if (typeof req.body.name === "string" && req.body.name.trim()) {
    admin.name = req.body.name.trim().slice(0, 100);
  }
  if (typeof req.body.phoneNumber === "string") {
    admin.phoneNumber = req.body.phoneNumber.trim().slice(0, 25);
  }
  if (req.body.avatar && typeof req.body.avatar === "string" && isSafePublicUrl(req.body.avatar)) {
    try {
      const result = await cloudinary.uploader.upload(req.body.avatar, {
        folder: "admin_avatars",
        format: "png",
      });
      admin.avatar = { url: result.secure_url, public_id: result.public_id };
    } catch (err) {
      return res.status(500).json({ message: "Avatar upload failed", error: err.message });
    }
  }

  const updatedAdmin = await admin.save();
  await logAuditSafe({
    action: "admin_profile_updated",
    entity: "Admin",
    entityId: admin._id,
    performedBy: admin,
    req,
    description: `Admin ${admin.email} updated own profile`,
  });

  res.status(200).json({ success: true, message: "Profile updated successfully", admin: updatedAdmin });
});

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
  const { logAuditSafe } = require('../core/audit');
  const user = await User.findById(req.params.id).select('-password -resetPasswordToken -resetPasswordExpire');
  if (!user) return res.status(404).json({ message: 'User not found' });

  const allowedFields = ['name', 'phoneNumber', 'isBlocked', 'blockReason'];
  const before = {};
  const after = {};
  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      before[field] = user[field];
      user[field] = req.body[field];
      after[field] = user[field];
    }
  }

  const updatedUser = await user.save();
  await logAuditSafe({
    action: 'admin_update_user',
    entity: 'User',
    entityId: user._id,
    performedBy: req.admin,
    req,
    description: `Admin updated user ${user.email}`,
    changes: { before, after },
  });

  res.json({ success: true, message: 'User updated successfully', user: updatedUser });
});

const deleteUser = expressAsyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ message: "User not found" });
  await user.deleteOne();
  res.status(200).json({ success: true, message: "User deleted successfully" });
});

// ---------- VENDOR MANAGEMENT ----------
const getAllVendors = expressAsyncHandler(async (req, res) => {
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

    // Get Subscription and Wallet data for exact commission stats
    const VendorSubscription = require('../models/vendorSubscriptionModel');
    const Wallet = require('../models/walletModel');
    const COMMISSION_RATES = { premium: 0.01, business: 0.02, growth: 0.03, starter: 0.04, free: 0.05 };
    
    let commissionTier = 'Free (5%)';
    try {
      const vendorSub = await VendorSubscription.findOne({ vendor: vendor._id, status: 'active' }).populate('plan').lean();
      if (vendorSub && vendorSub.planSlug) {
        const rate = (COMMISSION_RATES[vendorSub.planSlug] || 0.05) * 100;
        const name = vendorSub.planSlug.charAt(0).toUpperCase() + vendorSub.planSlug.slice(1);
        commissionTier = `${name} (${rate}%)`;
      }
    } catch (e) { /* ignore */ }

    let platformRevenue = 0;
    try {
      const wallet = await Wallet.findOne({ vendor: vendor._id }).lean();
      if (wallet) {
        platformRevenue = wallet.totalCommissionDeducted || 0;
      }
    } catch (e) { /* ignore */ }

    const payment = await VendorPayment.findOne({ vendor: vendor._id, type: 'registration_fee' }).sort({ createdAt: -1 }).populate('approvedBy', 'name email');
    const vendorWithPayment = { 
      ...vendor.toObject(), 
      totalSales,
      totalOrders,
      commissionTier,
      platformRevenue,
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
  // Guard: system vendors (official flagship stores) cannot be deleted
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
    .populate("user", "name email phoneNumber")
    .populate("items.productId")
    .populate("subOrders.vendorId", "name businessName email phoneNumber vendorType address state city")
    .populate("deliveryPerson", "name email phoneNumber vehicleType licensePlate status");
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
      if (order.paymentStatus !== 'paid' && !order.isPaid) {
        return res.status(400).json({ message: 'Cannot issue wallet refund for an unpaid order.' });
      }
      const { isValidKobo } = require('../core/money');
      const Wallet = require('../models/walletModel');
      const { addToCustomerWallet } = require('./customerWalletController');

      const amount = Math.round(Number(refundAmount !== undefined ? refundAmount : subOrder.subtotal));
      if (!isValidKobo(amount) || amount <= 0) {
        return res.status(400).json({ message: 'Refund amount must be a positive integer in kobo.' });
      }
      if (amount > subOrder.subtotal) {
        return res.status(400).json({ message: `Refund amount (${amount}) cannot exceed suborder subtotal (${subOrder.subtotal}).` });
      }

      await addToCustomerWallet(order.user, amount, 'refund', order._id, `Refund for suborder`);

      const wallet = await Wallet.findOne({ vendor: subOrder.vendorId });
      if (wallet) {
        const vendorNetTotal =
          typeof subOrder.vendorEarnedAmount === 'number' && subOrder.vendorEarnedAmount > 0
            ? subOrder.vendorEarnedAmount
            : Math.round(subOrder.subtotal * 0.95);
        const deduction =
          subOrder.subtotal > 0 ? Math.round((vendorNetTotal * amount) / subOrder.subtotal) : 0;

        wallet.refundClawbacks += deduction;
        await wallet.save();
        const WalletTransaction = require("../models/walletTransactionModel");
        await WalletTransaction.create({
          walletId: wallet._id,
          type: "refund_clawback",
          amount: -deduction,
          fee: 0,
          netAmount: -deduction,
          referenceId: order._id.toString(),
          description: `Refund clawback for suborder ${subOrder._id}`,
          status: "completed",
          balanceAfter: wallet.availableBalance,
        });
      }

      subOrder.status = amount >= subOrder.subtotal ? 'refunded' : 'partially_refunded';
    } else {
      if (mappedStatus === 'delivered' && subOrder.status !== 'delivered') {
        const Wallet = require('../models/walletModel');
        let wallet = await Wallet.findOne({ vendor: subOrder.vendorId });
        if (!wallet) wallet = await Wallet.create({ vendor: subOrder.vendorId });
        
        const earned = subOrder.vendorEarnedAmount || 0;
        const commission = subOrder.commissionAmount || 0;
        
        // Release from escrow: decrease pendingBalance so availableBalance rises
        wallet.pendingBalance = Math.max(0, wallet.pendingBalance - earned);
        wallet.lastTransactionAt = new Date();
        await wallet.save();

        const WalletTransaction = require("../models/walletTransactionModel");
        await WalletTransaction.create({
          walletId: wallet._id,
          type: "escrow_release",
          amount: earned,
          fee: commission,
          netAmount: earned,
          referenceId: order._id.toString(),
          description: `Escrow released — sub-order delivered (Order #${order.orderNumber || order._id})`,
          status: "cleared",
          balanceAfter: wallet.availableBalance,
        });
      }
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

    const allDelivered = order.subOrders.every((s) => s.status === 'delivered');
    const someDelivered = order.subOrders.some((s) => s.status === 'delivered');
    if (allDelivered) {
      order.parentStatus = 'completed';
      order.status = 'delivered';
      order.fulfillmentStatus = 'fulfilled';
      order.escrow = { isEnabled: true, status: 'released', releasedToVendor: true, releaseDate: new Date() };
      if (!order.deliveredAt) order.deliveredAt = new Date();
    } else if (someDelivered) {
      order.parentStatus = 'partially_delivered';
      order.fulfillmentStatus = 'partially_fulfilled';
    }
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
      for (const sub of order.subOrders) {
        const nextStatus = rootToSubStatusMap[status] || status || sub.status;
        if (nextStatus === 'delivered' && sub.status !== 'delivered') {
          const Wallet = require('../models/walletModel');
          let wallet = await Wallet.findOne({ vendor: sub.vendorId });
          if (!wallet) wallet = await Wallet.create({ vendor: sub.vendorId });

          const earned = sub.vendorEarnedAmount || 0;
          const commission = sub.commissionAmount || 0;

          // Release from escrow: decrease pendingBalance so availableBalance rises
          wallet.pendingBalance = Math.max(0, wallet.pendingBalance - earned);
          wallet.lastTransactionAt = new Date();
          await wallet.save();

          const WalletTransaction = require("../models/walletTransactionModel");
          await WalletTransaction.create({
            walletId: wallet._id,
            type: "escrow_release",
            amount: earned,
            fee: commission,
            netAmount: earned,
            referenceId: order._id.toString(),
            description: `Escrow released — sub-order delivered (Order #${order.orderNumber || order._id})`,
            status: "cleared",
            balanceAfter: wallet.availableBalance,
          });
        }
        sub.status = nextStatus;
        sub.statusHistory.push({
          status: sub.status,
          changedBy: req.admin._id,
          changedByModel: 'Admin',
          timestamp: new Date(),
          note: `Admin changed parent order status to ${status}`
        });
      }
    }
    
    if (status === 'cancelled' && order.paymentStatus === 'paid') {
      order.awaitingManualRefund = true;
    }
    if (status === 'delivered' && !order.deliveredAt) {
      order.deliveredAt = new Date();
    }
  }

  const { logAuditSafe } = require('../core/audit');
  await order.save();
  const statusFormatted = status?.replace(/_/g, " ")?.replace(/\b\w/g, (char) => char.toUpperCase());

  await logAuditSafe({
    action: 'admin_order_status_updated',
    entity: 'Order',
    entityId: order._id,
    performedBy: req.admin,
    req,
    description: `Admin updated order #${order.orderNumber || order._id} ${subOrderId ? `suborder ${subOrderId}` : 'status'} -> ${status}`,
  });

  await createUserNotification(
    order.user,
    "order_update",
    `Your order #${order.orderNumber || order._id.toString().substring(0, 8)} status was updated to: ${statusFormatted}`,
    order._id,
    "order"
  );

  return res.status(200).json({ success: true, message: `Status updated to "${statusFormatted}"`, order });
});

const updateOrder = expressAsyncHandler(async (req, res) => {
  const { isValidKobo } = require('../core/money');
  const { logAuditSafe } = require('../core/audit');
  const { id } = req.params;
  const { status, shippingAddress, paymentInfo, totalAmount, trackingNumber, carrier } = req.body;
  const order = await Order.findById(id);
  if (!order) return res.status(404).json({ message: "Order not found" });

  if (totalAmount !== undefined) {
    const val = Math.round(Number(totalAmount));
    if (!isValidKobo(val)) {
      return res.status(400).json({ message: "totalAmount must be a non-negative integer in kobo." });
    }
    order.totalPrice = val;
  }
  order.status = status || order.status;
  order.shippingAddress = shippingAddress || order.shippingAddress;
  order.paymentInfo = paymentInfo || order.paymentInfo;
  if (trackingNumber !== undefined) order.trackingNumber = trackingNumber;
  if (carrier !== undefined) order.carrier = carrier;

  await order.save();
  await logAuditSafe({
    action: 'admin_order_updated',
    entity: 'Order',
    entityId: order._id,
    performedBy: req.admin,
    req,
    description: `Admin updated order #${order.orderNumber || order._id}`,
  });
  return res.status(200).json({ success: true, message: "Order updated successfully", order });
});

const assignDeliveryPerson = expressAsyncHandler(async (req, res) => {
  const DeliveryPerson = require('../models/deliveryPersonModel');
  const { logAuditSafe } = require('../core/audit');
  const { deliveryPersonId, trackingNumber, carrier } = req.body;

  if (!deliveryPersonId || !mongoose.isValidObjectId(deliveryPersonId)) {
    return res.status(400).json({ message: "Valid deliveryPersonId is required." });
  }

  const [order, driver] = await Promise.all([
    Order.findById(req.params.id),
    DeliveryPerson.findById(deliveryPersonId),
  ]);

  if (!order) return res.status(404).json({ message: "Order not found." });
  if (!driver) return res.status(404).json({ message: "Delivery personnel not found." });
  if (driver.status !== "Active") {
    return res.status(400).json({ message: "Selected delivery person is inactive." });
  }

  order.deliveryPerson = driver._id;
  order.deliveryAssignedAt = new Date();
  if (trackingNumber) order.trackingNumber = String(trackingNumber).trim();
  if (carrier) order.carrier = String(carrier).trim();
  await order.save();

  await logAuditSafe({
    action: 'admin_assign_delivery',
    entity: 'Order',
    entityId: order._id,
    performedBy: req.admin,
    req,
    description: `Assigned delivery driver ${driver.name} (${driver.vehicleType}) to order #${order.orderNumber || order._id}`,
    metadata: { deliveryPersonId: driver._id },
  });

  await createUserNotification(
    order.user,
    "order_update",
    `A delivery rider (${driver.name}, ${driver.vehicleType}) has been assigned to your order #${order.orderNumber || order._id.toString().substring(0, 8)}.`,
    order._id,
    "order"
  );

  return res.status(200).json({
    success: true,
    message: `Assigned ${driver.name} to order`,
    order,
    deliveryPerson: driver,
  });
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
// official flagship store.
const createProduct = expressAsyncHandler(async (req, res) => {
  try {
    const { name, description, mainCategory, subCategory, subSubCategory, brand, price, compareAtPrice, originalPrice, discountPrice, stock, vendorId, isFeatured, attributes, officialPriority, variants: variantsRaw } = req.body;
    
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
      // No vendorId — auto-assign to the official store if initialized
      owningVendor = await getSystemVendorByStoreType(storeType);
      if (!owningVendor) return res.status(400).json({ message: "Please select a vendor for this product" });
      isOfficial = true;
    }

    if (!name || !description || !mainCategory || !subCategory || !subSubCategory || stock == null || finalPrice == null) {
      return res.status(400).json({ message: "Missing required fields." });
    }

    const { escapeRegex, sanitizeRichText } = require("../core/validate");
    const { isValidKobo } = require("../core/money");
    const { logAuditSafe } = require("../core/audit");

    const findCategory = async (model, value) => mongoose.Types.ObjectId.isValid(value)
      ? model.findById(value)
      : model.findOne({ slug: new RegExp(`^${escapeRegex(String(value))}$`, "i") });

    const existingMainCategory = await findCategory(MainCategory, mainCategory);
    const existingSubCategory  = await findCategory(SubCategory, subCategory);
    const existingSubSubCategory = await findCategory(SubSubCategory, subSubCategory);
    
    if (!existingMainCategory || !existingSubCategory || !existingSubSubCategory) {
      return res.status(400).json({ message: "Invalid category provided" });
    }

    const numericPrice = Math.round(Number(finalPrice));
    const numericCompareAtPrice =
      finalCompareAtPrice !== undefined && finalCompareAtPrice !== "" && finalCompareAtPrice !== null
        ? Math.round(Number(finalCompareAtPrice))
        : undefined;
    if (!isValidKobo(numericPrice) || (numericCompareAtPrice !== undefined && !isValidKobo(numericCompareAtPrice))) {
      return res.status(400).json({ message: "Product prices must be valid non-negative integers in kobo." });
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

    let parsedVariants = [];
    if (variantsRaw) {
      try {
        parsedVariants = typeof variantsRaw === 'string' ? JSON.parse(variantsRaw) : variantsRaw;
      } catch {
        return res.status(400).json({ message: 'Invalid variants format' });
      }
    }

    const safeVariants = Array.isArray(parsedVariants)
      ? parsedVariants.map((v) => ({
          ...v,
          amount: v.amount !== undefined && v.amount !== "" ? Math.round(Number(v.amount)) : undefined,
          quantity: Math.max(0, parseInt(v.quantity || 0, 10) || 0),
        }))
      : [];

    const productData = {
      name: String(name).trim(),
      description: sanitizeRichText(description),
      sku,
      barcode,
      mainCategory: existingMainCategory._id,
      subCategory: existingSubCategory._id,
      subSubCategory: existingSubSubCategory._id,
      brand: brand || "",
      price: numericPrice,
      compareAtPrice: numericCompareAtPrice,
      discountPercent:
        numericCompareAtPrice && numericCompareAtPrice > numericPrice
          ? Math.round(((numericCompareAtPrice - numericPrice) / numericCompareAtPrice) * 100)
          : 0,
      stock: safeVariants.length > 0
        ? safeVariants.reduce((sum, v) => sum + (v.quantity || 0), 0)
        : Math.max(0, parseInt(stock, 10) || 0),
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
      hasVariants: safeVariants.length > 0,
      variants: safeVariants,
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
    await logAuditSafe({
      action: "admin_create_product",
      entity: "Product",
      entityId: createdProduct._id,
      performedBy: req.admin,
      req,
      description: `Admin created product "${createdProduct.name}" (${numericPrice} kobo)`,
    });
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
  const product = await Product.findById(req.params.id)
    .populate("vendorId")
    .populate("mainCategory", "name")
    .populate("subCategory", "name")
    .populate("subSubCategory", "name")
    .populate({ path: "reviews", populate: { path: "user", select: "name email" } });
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
  const { sanitizeRichText } = require("../core/validate");
  const { isValidKobo } = require("../core/money");
  const { logAuditSafe } = require("../core/audit");

  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ message: "Product not found" });

  for (const field of ALLOWED_PRODUCT_FIELDS) {
    if (req.body[field] !== undefined) {
      if (field === "description" || field === "shortDescription") {
        product[field] = sanitizeRichText(req.body[field]);
      } else if (["price", "compareAtPrice", "costPrice", "flatShippingRate"].includes(field)) {
        const val = req.body[field] === null || req.body[field] === "" ? undefined : Math.round(Number(req.body[field]));
        if (val !== undefined && !isValidKobo(val)) {
          return res.status(400).json({ message: `${field} must be a valid integer amount in kobo.` });
        }
        product[field] = val;
      } else {
        product[field] = req.body[field];
      }
    }
  }
  await product.save();
  await logAuditSafe({
    action: "admin_edit_product",
    entity: "Product",
    entityId: product._id,
    performedBy: req.admin,
    req,
    description: `Admin updated product "${product.name}"`,
  });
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

// ---------- BULK CATEGORY CREATION (TRANSACTION) ----------
const bulkCreateCategory = expressAsyncHandler(async (req, res) => {
  const { name, slug, imageUrl, subcategories: subcategoryInputs = [] } = req.body;

  if (!name) {
    return res.status(400).json({ message: 'Main category name is required.' });
  }

  // MongoDB transactions require a Replica Set (Atlas clusters satisfy this automatically).
  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    // 1. Create Main Category
    const [newMainCategory] = await MainCategory.create(
      [{ name, slug, imageUrl }],
      { session }
    );

    const createdSubIds = [];

    // 2. Process each Subcategory
    for (const sub of subcategoryInputs) {
      if (!sub.name) continue; // Skip blank entries

      const [newSubCategory] = await SubCategory.create(
        [{ name: sub.name, slug: sub.slug, imageUrl: sub.imageUrl, mainCategory: newMainCategory._id }],
        { session }
      );

      createdSubIds.push(newSubCategory._id);

      // 3. Bulk insert Sub-Subcategories for this subcategory
      const subSubInputs = (sub.subSubcategories || []).filter((ss) => ss.name);
      if (subSubInputs.length > 0) {
        const subSubDocs = subSubInputs.map((ss) => ({
          name: ss.name,
          slug: ss.slug,
          imageUrl: ss.imageUrl,
          subCategory: newSubCategory._id,
        }));

        const insertedSubSubs = await SubSubCategory.insertMany(subSubDocs, { session });

        // Update the SubCategory's subsubcategories array reference
        await SubCategory.findByIdAndUpdate(
          newSubCategory._id,
          { $push: { subsubcategories: { $each: insertedSubSubs.map((ss) => ss._id) } } },
          { session }
        );
      }
    }

    // 4. Update the MainCategory's subcategories array reference
    if (createdSubIds.length > 0) {
      await MainCategory.findByIdAndUpdate(
        newMainCategory._id,
        { $push: { subcategories: { $each: createdSubIds } } },
        { session }
      );
    }

    // 5. Commit — all or nothing
    await session.commitTransaction();
    session.endSession();

    // Return the fully populated tree so the Redux store can be updated immediately
    const populated = await MainCategory.findById(newMainCategory._id).populate({
      path: 'subcategories',
      populate: { path: 'subsubcategories' },
    });

    return res.status(201).json({
      message: 'Category tree created successfully.',
      category: populated,
    });
  } catch (error) {
    // Abort the entire transaction — no partial data is saved
    await session.abortTransaction();
    session.endSession();

    console.error('bulkCreateCategory transaction failed:', error);

    // Duplicate slug errors have code 11000
    if (error.code === 11000) {
      const field = Object.keys(error.keyValue || {})[0] || 'field';
      return res.status(400).json({
        message: `A category with that ${field} already exists. Please use unique slugs.`,
        error: error.message,
      });
    }

    return res.status(500).json({
      message: 'Failed to create category tree. Transaction rolled back.',
      error: error.message,
    });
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
  const { escapeRegex, sanitizeRichText } = require("../core/validate");
  const { isValidKobo } = require("../core/money");
  const { logAuditSafe } = require("../core/audit");

  const { name, description, mainCategory, subCategory, subSubCategory, brand, originalPrice, discountPrice, stock, vendorId, saleStart, saleEnd, isFeatured, attributes } = req.body;
  if (!name || !description || !mainCategory || !subCategory || !subSubCategory || stock == null || discountPrice == null || !vendorId) {
    return res.status(400).json({ message: "Missing required fields." });
  }
  if (saleStart && saleEnd && new Date(saleEnd) <= new Date(saleStart)) {
    return res.status(400).json({ message: "saleEnd must be after saleStart." });
  }
  const discKobo = Math.round(Number(discountPrice));
  const origKobo = originalPrice !== undefined && originalPrice !== "" ? Math.round(Number(originalPrice)) : discKobo;
  if (!isValidKobo(discKobo) || !isValidKobo(origKobo)) {
    return res.status(400).json({ message: "Sale prices must be valid integer amounts in kobo." });
  }
  const vendor = await Vendor.findById(vendorId);
  if (!vendor) return res.status(400).json({ message: "Invalid vendor ID" });
  const findCategory = async (model, value) => mongoose.Types.ObjectId.isValid(value) ? model.findById(value) : model.findOne({ slug: new RegExp(`^${escapeRegex(String(value))}$`, "i") });
  const existingMainCategory = await findCategory(MainCategory, mainCategory);
  const existingSubCategory = await findCategory(SubCategory, subCategory);
  const existingSubSubCategory = await findCategory(SubSubCategory, subSubCategory);
  if (!existingMainCategory || !existingSubCategory || !existingSubSubCategory) return res.status(400).json({ message: "Invalid category references" });
  let uploadedImages = [];
  if (req.files?.length > 0) {
    uploadedImages = await uploadImages(req.files);
  }
  const parsedAttributes = attributes ? (typeof attributes === "string" ? JSON.parse(attributes) : attributes) : {};
  const sale = await Sale.create({
    name: String(name).trim(),
    description: sanitizeRichText(description),
    brand: brand || "",
    mainCategory: existingMainCategory._id,
    subCategory: existingSubCategory._id,
    subSubCategory: existingSubSubCategory._id,
    originalPrice: origKobo,
    discountPrice: discKobo,
    stock: Math.max(0, parseInt(stock, 10) || 0),
    saleStart,
    saleEnd,
    isFeatured: isFeatured === true || isFeatured === "true",
    vendorId,
    images: uploadedImages,
    attributes: new Map(Object.entries(parsedAttributes || {})),
    vendor: { name: vendor.name, avatar: vendor.avatar, createdAt: vendor.createdAt, address: vendor.address, phoneNumber: vendor.phoneNumber, email: vendor.email, zipCode: vendor.zipCode, reviews: vendor.reviews }
  });
  await logAuditSafe({
    action: "admin_create_sale",
    entity: "Sale",
    entityId: sale._id,
    performedBy: req.admin,
    req,
    description: `Admin created flash sale "${sale.name}" (${discKobo} kobo)`,
  });
  res.status(201).json({ message: "Sale created successfully", sale });
});
const getAllSales = expressAsyncHandler(async (req, res) => {
  const sales = await Sale.find()
    .populate('vendorId', 'name email storeName avatar phoneNumber address')
    .populate('mainCategory', 'name')
    .populate('subCategory', 'name')
    .populate('subSubCategory', 'name')
    .sort({ createdAt: -1 })
    .lean();
  
  res.status(200).json({ message: "Sales fetched successfully", sales });
});
const getSaleById = expressAsyncHandler(async (req, res) => {
  try {
    const sale = await Sale.findById(req.params.id)
      .populate("vendorId")
      .populate("mainCategory", "name")
      .populate("subCategory", "name")
      .populate("subSubCategory", "name");
    if (!sale) return res.status(404).json({ message: "Sale not found" });
    res.status(200).json(sale);
  } catch (error) {
    if (error.name === 'CastError') {
       // fallback for legacy sales with invalid ObjectId references
       const legacySale = await Sale.findById(req.params.id).lean();
       if (!legacySale) return res.status(404).json({ message: "Sale not found" });
       return res.status(200).json(legacySale);
    }
    throw error;
  }
});
const updateSale = expressAsyncHandler(async (req, res) => {
  const { logAuditSafe } = require('../core/audit');
  const { sanitizeRichText } = require('../core/validate');
  const sale = await Sale.findById(req.params.id);
  if (!sale) return res.status(404).json({ message: 'Sale not found' });

  const allowedFields = ['name', 'status', 'stock', 'salePrice', 'discountPrice', 'originalPrice', 'startDate', 'endDate', 'isFeatured'];
  const { isValidKobo } = require('../core/money');
  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      if (['salePrice', 'discountPrice', 'originalPrice'].includes(field)) {
        const val = Math.round(Number(req.body[field]));
        if (!isValidKobo(val)) {
          return res.status(400).json({ message: `${field} must be a valid integer amount in kobo.` });
        }
        sale[field] = val;
      } else {
        sale[field] = req.body[field];
      }
    }
  }
  if (req.body.description !== undefined) {
    sale.description = sanitizeRichText(req.body.description);
  }

  await sale.save();
  await logAuditSafe({
    action: 'admin_update_sale',
    entity: 'Sale',
    entityId: sale._id,
    performedBy: req.admin,
    req,
    description: `Admin updated flash sale ${sale.name} (status: ${sale.status})`,
  });

  let message = 'Sale updated successfully';
  if (req.body.status) {
    const statusFormatted = String(req.body.status).replace(/_/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase());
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

  const locationQuery = {
    $or: [
      { "shippingAddress.state": { $exists: true, $ne: "" } },
      { "shippingAddress.city": { $exists: true, $ne: "" } },
      { hostelName: { $exists: true, $ne: "" } }
    ]
  };
  const totalLocationOrders = await Order.countDocuments(locationQuery);
  const topLocationsAggregate = await Order.aggregate([
    { $match: locationQuery },
    {
      $group: {
        _id: {
          $ifNull: [
            "$shippingAddress.state",
            { $ifNull: ["$shippingAddress.city", "$hostelName"] }
          ]
        },
        count: { $sum: 1 }
      }
    },
    { $match: { _id: { $nin: [null, ""] } } },
    { $sort: { count: -1 } },
    { $limit: 3 }
  ]);
  const topLocations = topLocationsAggregate.map(loc => ({
    name: loc._id,
    percentage: totalLocationOrders > 0 ? Math.round((loc.count / totalLocationOrders) * 100) : 0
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
    topLocations,
    topHostels: topLocations,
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
    // 1. Assign FREE subscription plan first (flaky external/service call)
    await subscriptionService.ensureFreeSubscription(vendor._id);

    // 2. Prepare mutations
    vendor.status = "approved";
    if (payment && payment.approvalStatus === 'pending') {
      payment.approvalStatus = 'approved'; 
      payment.approvedBy = req.admin?._id || null; 
      payment.approvedAt = new Date();
    }

    // 3. Save both atomically (or close to it)
    const savePromises = [vendor.save()];
    if (payment && payment.isModified()) {
      savePromises.push(payment.save());
    }
    await Promise.all(savePromises);
    console.log("✅ Vendor and payment records approved & saved");

    try { await VendorNotification.create({ vendor: vendor._id, type: "account_approved", message: "✅ Account approved! You can now upgrade your subscription to start selling." }); } catch(e) { console.log("VendorNotification error:", e.message); }
    try { await Notification.create({ type: "vendor_approved", message: `${vendor.name} approved — FREE subscription assigned` }); } catch(e) { console.log("Notification error:", e.message); }

    // --- NEW: Send Vendor Approved Email ---
    await sendVendorApprovedEmail(vendor.email, vendor.name).catch(err => console.error(err));

    res.status(200).json({ success: true, message: "Vendor approved with FREE plan", vendor: { _id: vendor._id, status: vendor.status } });
  } catch (error) { console.error("🔥 approveVendor CRASH:", error); res.status(500).json({ success: false, error: error.message }); }
});

// ========== APPROVE VENDOR PAYMENT (for /vendor-payments/:id/approve) ==========
const approveVendorPayment = expressAsyncHandler(async (req, res) => {
  const VendorPayment = require('../models/vendorPaymentModel');
  const payment = await VendorPayment.findById(req.params.id);
  if (!payment) return res.status(404).json({ error: 'Vendor payment not found' });
  if (payment.approvalStatus !== 'pending') return res.status(400).json({ error: `Payment is already ${payment.approvalStatus}` });

  const vendor = await Vendor.findById(payment.vendor);
  if (!vendor) return res.status(404).json({ error: 'Associated vendor not found' });

  // 1. Assign FREE subscription plan first
  const subscriptionService = require('../services/subscriptionService');
  await subscriptionService.ensureFreeSubscription(vendor._id);

  // 2. Prepare mutations
  payment.paymentStatus = 'completed';
  payment.approvalStatus = 'approved';
  payment.approvedBy = req.admin?._id || null;
  payment.approvedAt = new Date();

  vendor.status = 'approved';
  vendor.registrationFeePaid = true;

  // 3. Save atomically
  await Promise.all([payment.save(), vendor.save()]);

  // Notifications & Emails
  const VendorNotification = require('../models/vendorNotificationModel');
  try { await VendorNotification.create({ vendor: vendor._id, type: "account_approved", message: "✅ Payment approved! Your account is now active." }); } catch(e) {}
  try { await Notification.create({ type: "vendor_approved", message: `${vendor.name}'s payment was approved manually.` }); } catch(e) {}
  
  const { sendVendorApprovedEmail } = require('../utils/vendorEmailHelper');
  await sendVendorApprovedEmail(vendor.email, vendor.name).catch(err => console.error(err));

  res.status(200).json({ success: true, message: 'Vendor payment approved successfully', payment, vendor: { _id: vendor._id, status: vendor.status } });
});

// ========== REJECT VENDOR ==========
const rejectVendor = expressAsyncHandler(async (req, res) => {
  const { reason } = req.body;
  const vendor = await Vendor.findByIdAndUpdate(req.params.id, { status: "rejected", rejectionReason: reason }, { new: true });
  if (!vendor) return res.status(404).json({ error: "Vendor not found" });
  const bodyHtml = `
    <p style="margin:0 0 16px;color:#374151;font-size:16px;">Hi <strong>${vendor.name}</strong>,</p>
    <p style="margin:0 0 24px;color:#6b7280;font-size:14px;">We've reviewed your vendor application and unfortunately it wasn't approved at this time.</p>
    <div style="background:#fef2f2;border-radius:12px;padding:16px 20px;margin-bottom:24px;">
      <p style="margin:0;color:#991b1b;font-size:14px;"><strong>Reason:</strong> ${reason}</p>
    </div>
    <p style="margin:0;color:#6b7280;font-size:14px;">If you believe this is an error, please contact our support team.</p>
  `;
  await sendEmail({
    to: vendor.email,
    subject: "Vendor Application Update",
    html: buildEmailTemplate({ title: 'Application Update', body: bodyHtml, preheader: 'An update on your vendor application.' }),
  });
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
  const payments = await VendorPayment.find({ approvalStatus: 'pending' }).populate('vendor', 'name email phoneNumber businessName state city avatar').sort({ createdAt: -1 }).lean();
  res.status(200).json({ success: true, count: payments.length, payments });
});
const getAllVendorPayments = expressAsyncHandler(async (req, res) => {
  const VendorPayment = require('../models/vendorPaymentModel');
  const { status, approvalStatus, type } = req.query;
  let filter = {};
  if (status) filter.paymentStatus = status;
  if (approvalStatus) filter.approvalStatus = approvalStatus;
  if (type) filter.type = type;
  const payments = await VendorPayment.find(filter).populate('vendor', 'name email phoneNumber businessName state city avatar status').sort({ createdAt: -1 }).lean();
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
  const bodyHtml = `
    <p style="margin:0 0 16px;color:#374151;font-size:16px;">Hi <strong>${vendor.name}</strong>,</p>
    <p style="margin:0 0 24px;color:#6b7280;font-size:14px;">We've reviewed your vendor registration fee payment and were unable to approve it.</p>
    <div style="background:#fef2f2;border-radius:12px;padding:16px 20px;margin-bottom:24px;">
      <p style="margin:0;color:#991b1b;font-size:14px;"><strong>Reason:</strong> ${reason}</p>
    </div>
    <p style="margin:0;color:#6b7280;font-size:14px;">If you believe this is an error or would like to dispute this decision, please contact our support team.</p>
  `;
  await sendEmail({
    to: vendor.email,
    subject: 'Vendor Registration Fee - Under Review',
    html: buildEmailTemplate({ title: 'Registration Fee Update', body: bodyHtml, preheader: 'An update on your registration fee payment.' }),
  });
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
  const payments = await VendorPayment.find({ paymentStatus: 'completed', approvalStatus: 'pending' }).populate('vendor', 'name email phoneNumber businessName state city avatar status registrationFeePaid').sort({ createdAt: -1 }).lean();
  const vendorsData = payments.map(payment => ({ vendorId: payment.vendor._id, vendorName: payment.vendor.name, vendorEmail: payment.vendor.email, vendorPhone: payment.vendor.phoneNumber, vendorBusinessName: payment.vendor.businessName, vendorState: payment.vendor.state, vendorCity: payment.vendor.city, vendorAvatar: payment.vendor.avatar, vendorStatus: payment.vendor.status, paymentId: payment._id, paymentAmount: payment.amount, paymentDate: payment.createdAt, paymentReference: payment.paystackReference }));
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
  const { verifyClerkRequest, getClerkClient, getPrimaryEmailInfo } = require('../core/permissions');
  const { logAuditSafe } = require('../core/audit');

  let auth = req.auth;
  if (!auth?.userId) {
    try {
      auth = await verifyClerkRequest(req);
    } catch (err) {
      return res.status(401).json({ error: 'Invalid or missing Clerk session token' });
    }
  }
  const clerkUserId = auth?.userId;
  if (!clerkUserId) {
    return res.status(401).json({ error: 'Clerk authentication required' });
  }

  let clerkUser;
  try {
    clerkUser = await getClerkClient().users.getUser(clerkUserId);
  } catch (err) {
    return res.status(401).json({ error: 'Unable to verify Clerk user' });
  }

  const { email: verifiedEmail, isVerified } = getPrimaryEmailInfo(clerkUser);
  if (!verifiedEmail || !isVerified) {
    return res.status(403).json({ error: 'Verified Clerk primary email is required to link an admin account' });
  }

  if (req.body?.email && req.body.email.toLowerCase().trim() !== verifiedEmail) {
    return res.status(403).json({ error: 'Email mismatch with verified Clerk session' });
  }

  const admin = await Admin.findOne({ email: verifiedEmail });
  if (!admin) {
    return res.status(404).json({
      error: 'No admin account found with this email. Contact your super-admin.',
    });
  }

  if (admin.clerkUserId && admin.clerkUserId !== clerkUserId) {
    return res.status(409).json({ error: 'This admin account is already linked to a different Clerk user.' });
  }

  admin.clerkUserId = clerkUserId;
  await admin.save();

  await logAuditSafe({
    action: 'admin_clerk_linked',
    entity: 'Admin',
    entityId: admin._id,
    performedBy: admin,
    req,
    description: `Linked Clerk identity to admin ${admin.email}`,
  });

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

    // 4. Total Commission Profit
    const commissionAggr = await Order.aggregate([
      { $match: { status: { $nin: ['cancelled', 'failed', 'refunded', 'returned'] } } },
      { $project: { 
          legacyCommission: "$commission.commissionAmount",
          subOrderCommissions: { $sum: "$subOrders.commissionAmount" }
      }},
      { $group: {
          _id: null,
          total: { $sum: { $add: [{ $ifNull: ["$legacyCommission", 0] }, { $ifNull: ["$subOrderCommissions", 0] }] } }
      }}
    ]);
    const totalCommissionProfit = commissionAggr[0]?.total || 0;

    res.status(200).json({
      success: true,
      data: {
        totalCommissionProfit,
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

// ─── One-time migration: fix legacy Sales that have slug strings instead of ObjectIds ───
const migrateSaleCategories = expressAsyncHandler(async (req, res) => {
  const sales = await Sale.find({}).lean();
  let fixed = 0;
  const errors = [];

  for (const sale of sales) {
    const updates = {};

    // Only migrate fields that are NOT already valid ObjectIds
    if (sale.mainCategory && !mongoose.Types.ObjectId.isValid(String(sale.mainCategory))) {
      const cat = await MainCategory.findOne({
        $or: [{ slug: sale.mainCategory }, { name: new RegExp(`^${sale.mainCategory}$`, "i") }],
      });
      if (cat) updates.mainCategory = cat._id;
      else errors.push(`[${sale._id}] mainCategory "${sale.mainCategory}" unresolvable`);
    }

    if (sale.subCategory && !mongoose.Types.ObjectId.isValid(String(sale.subCategory))) {
      const sub = await SubCategory.findOne({
        $or: [{ slug: sale.subCategory }, { name: new RegExp(`^${sale.subCategory}$`, "i") }],
      });
      if (sub) updates.subCategory = sub._id;
      else errors.push(`[${sale._id}] subCategory "${sale.subCategory}" unresolvable`);
    }

    if (sale.subSubCategory && !mongoose.Types.ObjectId.isValid(String(sale.subSubCategory))) {
      const subSub = await SubSubCategory.findOne({
        $or: [{ slug: sale.subSubCategory }, { name: new RegExp(`^${sale.subSubCategory}$`, "i") }],
      });
      if (subSub) updates.subSubCategory = subSub._id;
      else errors.push(`[${sale._id}] subSubCategory "${sale.subSubCategory}" unresolvable`);
    }

    if (Object.keys(updates).length > 0) {
      await Sale.updateOne({ _id: sale._id }, { $set: updates });
      fixed++;
    }
  }

  res.status(200).json({
    success: true,
    message: `Migration complete. Fixed ${fixed} of ${sales.length} sales.`,
    errors: errors.length > 0 ? errors : undefined,
  });
});

// ---------- AUDIT LOGS ----------
const getAuditLogs = expressAsyncHandler(async (req, res) => {
  const AuditLog = require("../models/auditLogModel");
  const { page = 1, limit = 50, entity, action } = req.query;
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));

  const query = {};
  if (entity) query.entity = String(entity).trim();
  if (action) query.action = new RegExp(String(action).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');

  const [logs, total] = await Promise.all([
    AuditLog.find(query)
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    AuditLog.countDocuments(query),
  ]);

  res.status(200).json({
    success: true,
    logs,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum),
    },
  });
});

module.exports = {
    getAdminProfile, updateAdminProfile,
    getAllUsers, getUserById, updateUser, deleteUser,
    getAllVendors, getVendorById, updateVendor, deleteVendor, blockVendor, unblockVendor,
    getAllOrders, getOrderById, deleteOrder, updateOrderStatus, updateOrder, assignDeliveryPerson, getUserOrders,
    createProduct, getAllProducts, getProductById, editProduct, deleteProduct,
    archiveOfficialProduct, publishOfficialProduct, duplicateOfficialProduct, getOfficialProductAnalytics,
    getAllCategories, addCategory, getCategoryById, editCategory, deleteCategory, bulkCreateCategory,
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
    migrateSaleCategories,
    getAuditLogs,
};

