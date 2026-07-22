const cron = require('node-cron');
const Order = require('../models/orderModel');
const Product = require('../models/productModel');
const Sale = require('../models/saleModel');

// Run every 15 minutes to find stale payment_pending orders
cron.schedule('*/15 * * * *', async () => {
  try {
    // 30 minutes ago
    const thirtyMinutesAgo = new Date(Date.now() - 30 * 60 * 1000);

    const staleOrders = await Order.find({
      status: 'payment_pending',
      createdAt: { $lt: thirtyMinutesAgo }
    });

    if (staleOrders.length === 0) return;
    console.log(`[OrderCron] Found ${staleOrders.length} stale payment_pending orders. Cancelling and restoring stock...`);

    for (const order of staleOrders) {
      // Restore stock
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
            changedByModel: 'System',
            timestamp: new Date(),
            note: 'Auto-cancelled due to payment timeout.'
          });
        });
      }

      order.statusHistory = order.statusHistory || [];
      order.statusHistory.push({
        status: 'cancelled',
        timestamp: new Date(),
        note: 'Auto-cancelled due to payment timeout.'
      });

      await order.save();
      console.log(`[OrderCron] Auto-cancelled order ${order._id}`);
    }
  } catch (error) {
    console.error('[OrderCron] Error auto-cancelling stale orders:', error);
  }
});

console.log('[Cron] Order cron jobs initialized.');
