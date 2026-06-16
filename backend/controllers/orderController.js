const expressAsyncHandler = require("express-async-handler");
const Order = require("../models/orderModel");
const Product = require("../models/productModel");
const { Wallet } = require("../models/walletModel");
const Notification = require("../models/notificationModel");
const VendorNotification = require("../models/vendorNotificationModel");

const createOrder = expressAsyncHandler(async (req, res) => {
  const { 
    items, user, shippingAddress, totalPrice, status, paymentInfo, 
    isPaid, paidAt            // ← add these
  } = req.body;

  try {
    const vendorOrdersMap = new Map();

    for (const item of items) {
      const vendorId = item.vendorId;
      if (!vendorOrdersMap.has(vendorId)) vendorOrdersMap.set(vendorId, []);
      vendorOrdersMap.get(vendorId).push(item);
    }

    const orders = [];

    for (const [vendorId, vendorItems] of vendorOrdersMap) {
      const vendorTotalPrice = vendorItems.reduce(
        (acc, item) => acc + item.price * item.quantity,
        0
      );

      const newOrder = new Order({
        items: vendorItems.map((item) => ({
          productId: item.productId,
          name: item.name,
          quantity: item.quantity,
          price: item.price,
          vendorId: item.vendorId,
        })),
        user,
        vendorId,
        shippingAddress,
        totalPrice: vendorTotalPrice,
        status,
        paymentInfo,
        isPaid: isPaid || false,
        paidAt: paidAt || null,
      });

      const savedOrder = await newOrder.save();
      orders.push(savedOrder);

      // Decrement stock for each item
      for (const item of vendorItems) {
        if (item.productId) {
          await Product.findByIdAndUpdate(item.productId, {
            $inc: { stock: -item.quantity, totalSales: item.quantity, totalRevenue: item.price * item.quantity },
          });
        }
      }

      await VendorNotification.create({
        vendor: vendorId,
        type: "new_order",
        message: `📦 You received a new order with ${vendorItems.length} item(s)!`,
      });
    }

    await Notification.create({
      type: "new_order",
      message: `📦 New order placed with ${items.length} item(s)!`,
    });

    res.status(201).json({ success: true, orders, message: "Orders created successfully" });
  } catch (error) {
    console.error("Order creation error:", error);
    res.status(500).json({ error: error.message });
  }
});

// Get orders for a specific vendor
const getVendorOrders = expressAsyncHandler(async (req, res) => {
  try {
      const { vendorId } = req.params;
      const orders = await Order.find({ vendorId }).sort({ createdAt: -1 });
      res.status(200).json({ success: true, orders });
  } catch (error) {
      res.status(500).json({ error: error.message });
  }
});

// Get a single order
const getSingleOrder = expressAsyncHandler(async (req, res) => {
  try {
    const { orderId } = req.params;
    const order = await Order.findById(orderId);
    if (order) {
      res.status(200).json({
        success: true,
        order,
      });
    } else {
      res.status(404).json({ message: "Order not found" });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get a single order for user
 const getMyOrderById = expressAsyncHandler(async (req, res) => {
  const { orderId } = req.params;

  const order = await Order.findOne({ _id: orderId, user: req.user._id }).lean();
  if (!order) return res.status(404).json({ message: "Order not found" });

  res.status(200).json({ success: true, order });
});

// Update order status (vendor can only update their own orders)
const updateOrderStatus = expressAsyncHandler(async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status, vendorId } = req.body;  
    
    if (!vendorId) {
      return res.status(403).json({ message: "Unauthorized: Vendor information is missing" });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    // Check if the vendor is authorized to update the order
    if (order.vendorId.toString() !== vendorId.toString()) {
      return res.status(403).json({ message: "You are not authorized to update this order" });
    }

    // Update the order status
    const previousStatus = order.status;
    order.status = status;
    await order.save();

    // If order is delivered, credit vendor wallet (minus marketplace commission)
    if (status === "delivered" && previousStatus !== "delivered") {
      const commissionRate = 0.10; // 10% marketplace commission
      const commissionAmount = Math.round(order.totalPrice * commissionRate);
      const vendorPayout = order.totalPrice - commissionAmount;

      // Update commission/payout fields on the order
      order.commission = {
        marketplaceFee: commissionAmount,
        commissionRate: commissionRate,
        commissionAmount: commissionAmount,
        vendorPayout: vendorPayout,
        payoutStatus: "pending",
      };
      order.escrow = {
        isEnabled: true,
        status: "held",
        releasedToVendor: false,
      };
      await order.save();

      // Credit vendor wallet (pending balance)
      let wallet = await Wallet.findOne({ vendor: vendorId });
      if (!wallet) {
        wallet = await Wallet.create({ vendor: vendorId });
      }

      wallet.balance += vendorPayout;
      wallet.totalEarned += vendorPayout;
      wallet.totalCommissionDeducted += commissionAmount;
      wallet.transactions.push({
        type: "sale",
        amount: vendorPayout,
        fee: commissionAmount,
        netAmount: vendorPayout,
        reference: order.orderNumber || order._id.toString(),
        description: `Payout for Order #${order.orderNumber || order._id} (${commissionRate * 100}% commission deducted)`,
        status: "completed",
        balance: wallet.balance,
      });
      wallet.lastTransactionAt = new Date();
      await wallet.save();
    }

    const statusFormatted = status
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
  
    res.status(200).json({
      message: `Order status updated to "${statusFormatted}"`,
      order,
    });
    } catch (error) {
    console.error("Error occurred while updating order status:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});


// delete order by vendor (vendor can only update their own orders)
const deleteOrder = expressAsyncHandler(async (req, res) => {
  try {
    const order = await Order.findOneAndDelete({ _id: req.params.orderId, vendorId: req.body.vendorId });
    if (!order) return res.status(404).json({ message: "Order not found." });

    res.json({ message: "Order deleted successfully." });
  } catch (error) {
    res.status(500).json({ message: "Server error." });
  }
});

// Get orders for a specific user
const getUserOrders = expressAsyncHandler(async (req, res) => {
  try {
    const { userId } = req.params;
    const orders = await Order.find({ user: userId }).sort({ createdAt: -1 });

    if (!orders.length) {
      return res.status(404).json({ success: false, message: "No orders found for this user." });
    }

    res.status(200).json({ success: true, orders });
  } catch (error) {
    console.error("Error fetching user orders:", error);
    res.status(500).json({ error: error.message });
  }
});

// Refund an order
const refundOrder = expressAsyncHandler(async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status } = req.body;
    console.error("Order ID and Status:", orderId, status );

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    if (order.status === "refunded") {
      return res.status(400).json({ message: "Order has already been refunded" });
    }

    order.status = status;
    await order.save();

    //Create a refund request notification for admin
    await Notification.create({
      type: "refund_request",
      message: `💸 Refund requested for Order #${order._id}`,
    });
    
    res.status(200).json({
      success: true,
      message: "Order refund requested successfully",
      order,
    });
  } catch (error) {
    console.error("Error processing refund:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Get refunded orders for a specific vendor
const getVendorRefundedOrders = expressAsyncHandler(async (req, res) => {
  try {
    const { vendorId } = req.params;
    const refundedOrders = await Order.find({
      vendorId,
      status: { $in: [ "refund_approved", "refund_rejected"] },
    }).sort({ createdAt: -1 });

    res.status(200).json({ success: true, orders: refundedOrders });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch refunded orders", error: error.message });
  }
});


module.exports = {
  createOrder,
  getVendorOrders,
  getSingleOrder,
  getMyOrderById,
  updateOrderStatus,
  deleteOrder,
  getUserOrders,
  refundOrder,
  getVendorRefundedOrders
};
