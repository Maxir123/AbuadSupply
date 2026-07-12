import re

file_path = 'c:\\Users\\maxBuisness\\OneDrive\\Documentos\\abuadsupply\\AbuadSupply\\backend\\controllers\\paystackController.js'

with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

new_method = '''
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

        // Build sub-orders from items if they don't exist yet
        if (!existingOrder.subOrders || existingOrder.subOrders.length === 0) {
          const vendorMap = new Map();
          for (const item of existingOrder.items) {
            const vid = item.vendorId?.toString();
            if (vid) {
              if (!vendorMap.has(vid)) vendorMap.set(vid, []);
              vendorMap.get(vid).push(item);
            }
          }
          existingOrder.subOrders = [...vendorMap.entries()].map(([vendorId, items]) => ({
            vendorId,
            items: items.map((i) => ({
              productId: i.productId,
              name: i.name,
              quantity: i.quantity,
              image: i.image,
              sku: i.sku,
            })),
            subtotal: items.reduce((sum, i) => sum + i.price * i.quantity, 0),
            status: 'pending_acceptance',
            statusHistory: [{ status: 'pending_acceptance', timestamp: new Date(), note: 'Order paid - awaiting vendor acceptance' }],
          }));
        }

        await existingOrder.save();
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
'''

content += new_method

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)

print("Updated paystackController.js successfully")
