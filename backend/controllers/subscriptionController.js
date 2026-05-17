const initiateSubscription = expressAsyncHandler(async (req, res) => {
  const vendor = await Vendor.findById(req.params.vendorId);
  if (!vendor) return res.status(404).json({ error: "Vendor not found" });
  if (vendor.isApproved !== 'approved')
    return res.status(403).json({ error: "Only approved vendors can subscribe" });

  // Determine price: ₦25k if first 3 months, else ₦20k
  const isFirstCycle = !vendor.subscription?.startDate;
  const amount = isFirstCycle ? 2500000 : 2000000; // kobo

  const response = await axios.post(
    "https://api.paystack.co/transaction/initialize",
    {
      email: vendor.email,
      amount,
      metadata: { vendorId: vendor._id.toString(), type: "subscription" },
    },
    { headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` } }
  );

  res.status(200).json({ paymentUrl: response.data.data.authorization_url });
});

const verifySubscription = expressAsyncHandler(async (req, res) => {
  const { reference } = req.query;
  const response = await axios.get(
    `https://api.paystack.co/transaction/verify/${reference}`,
    { headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` } }
  );

  const { status, metadata } = response.data.data;
  if (status !== "success") return res.status(400).json({ error: "Payment failed" });

  const vendor = await Vendor.findById(metadata.vendorId);
  const isFirstCycle = !vendor.subscription?.startDate;
  const now = new Date();

  vendor.subscription = {
    status: 'active',
    startDate: isFirstCycle ? now : vendor.subscription.startDate,
    expiresAt: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000), // +30 days
    plan: isFirstCycle ? '3-month' : 'ongoing',
  };
  await vendor.save();

  res.status(200).json({ success: true, message: "Subscription activated" });
});

const cron = require('node-cron');

cron.schedule('0 0 * * *', async () => {
  await Vendor.updateMany(
    { 'subscription.expiresAt': { $lt: new Date() }, 'subscription.status': 'active' },
    { 'subscription.status': 'expired' }
  );
  console.log('Subscription expiry check done');
});
module.exports = {
  ...
  initiateSubscription,
  verifySubscription,
};