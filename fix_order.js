const fs = require('fs');
const file = 'c:/projects/AbuadSupply/backend/controllers/orderController.js';
let content = fs.readFileSync(file, 'utf8');

const targetStart = '// ── Emails: admin notification + buyer confirmation (fire-and-forget) ──';
const targetEnd = 'relatedEntityType: \'order\',\n    });';

const startIndex = content.indexOf(targetStart);
const endIndex = content.indexOf(targetEnd) + targetEnd.length;

if (startIndex === -1 || endIndex === -1) {
  console.log('Could not find start or end index');
  process.exit(1);
}

const block = content.substring(startIndex, endIndex);

const wrapper = "    const isCOD = (paymentMethod || paymentInfo?.method || '').toLowerCase() === 'cash on delivery' || (paymentMethod || paymentInfo?.method || '').toLowerCase() === 'cod';\n" +
                "    if (isCOD) {\n" +
                block +
                "\n    }\n";

content = content.substring(0, startIndex) + wrapper + content.substring(endIndex);

// Add the cancelPendingOrder handler at the end
const cancelPendingOrder = `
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

    if (order.status !== 'pending' && order.parentStatus !== 'awaiting_payment') {
      return res.status(400).json({ message: "Order cannot be cancelled at this stage." });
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
`;

content = content.replace("module.exports = {", cancelPendingOrder + "\nmodule.exports = {\n  cancelPendingOrder,");

fs.writeFileSync(file, content);
console.log('Successfully updated orderController.js');
