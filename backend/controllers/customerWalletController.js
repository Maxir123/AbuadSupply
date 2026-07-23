const expressAsyncHandler = require('express-async-handler');
const axios = require('axios');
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

// ── POST /api/customer-wallet/fund ─────────────────────────────────────────────
const fundWallet = expressAsyncHandler(async (req, res) => {
  const { reference } = req.body;
  if (!reference) {
    return res.status(400).json({ success: false, message: 'Payment reference is required' });
  }

  try {
    const response = await axios.get(
      `https://api.paystack.co/transaction/verify/${reference}`,
      { headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` } }
    );

    const paymentData = response.data.data;
    if (paymentData.status === 'success') {
      const amount = paymentData.amount / 100;
      
      // Check idempotency: Ensure this reference hasn't been used for funding already
      const wallet = await CustomerWallet.findOne({ userId: req.user._id });
      if (wallet && wallet.transactions.some(tx => tx.relatedOrderId === reference)) {
        return res.status(400).json({ success: false, message: 'Transaction already processed' });
      }

      const updatedWallet = await addToCustomerWallet(req.user._id, amount, 'checkout_payment', reference, 'Wallet Funding via Paystack');
      return res.status(200).json({ success: true, message: 'Wallet funded successfully', balance: updatedWallet.balance });
    } else {
      return res.status(400).json({ success: false, message: 'Payment verification failed' });
    }
  } catch (error) {
    console.error('Wallet funding verification error:', error);
    return res.status(500).json({ success: false, message: 'Internal Server Error' });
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
  fundWallet,
  adminGetAllCustomerWallets,
  adminAdjustCustomerWallet,
};
