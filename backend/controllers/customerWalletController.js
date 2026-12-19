const expressAsyncHandler = require('express-async-handler');
const axios = require('axios');
const CustomerWallet = require('../models/customerWalletModel');
const WebhookEvent = require('../models/webhookEventModel');
const { assertIntegerKobo } = require('../core/money');
const { logAuditSafe } = require('../core/audit');

// ─── Internal helper: atomic credit to a customer wallet (kobo) ──────────────
const addToCustomerWallet = async (userId, amount, source, relatedOrderId, description) => {
  const creditKobo = Number(amount);
  assertIntegerKobo(creditKobo, 'amount');
  if (!userId || creditKobo <= 0) throw new Error('Invalid wallet credit parameters');

  const existing = await CustomerWallet.findOneAndUpdate(
    { userId },
    { $setOnInsert: { userId } },
    { upsert: true, new: true }
  );
  const newBalance = Number(existing.balance || 0) + creditKobo;

  const wallet = await CustomerWallet.findOneAndUpdate(
    { userId },
    {
      $inc: { balance: creditKobo, totalCredited: creditKobo },
      $set: { lastTransactionAt: new Date() },
      $push: {
        transactions: {
          type: 'credit',
          source: source || 'refund',
          amount: creditKobo,
          description: description || 'Wallet credit',
          relatedOrderId: relatedOrderId || null,
          balance: newBalance,
          status: 'completed',
        },
      },
    },
    { new: true }
  );

  return wallet;
};

// ─── Internal helper: atomic overdraft-safe debit (kobo) ─────────────────────
const deductFromWalletInternal = async (userId, amount, relatedOrderId, description) => {
  const debitKobo = Number(amount);
  assertIntegerKobo(debitKobo, 'amount');
  if (!userId || debitKobo <= 0) throw new Error('Invalid wallet debit parameters');

  const preCheck = await CustomerWallet.findOne({ userId }).select('balance').lean();
  if (!preCheck || preCheck.balance < debitKobo) {
    throw new Error('Insufficient wallet balance');
  }

  const expectedBalanceAfter = preCheck.balance - debitKobo;
  const wallet = await CustomerWallet.findOneAndUpdate(
    { userId, balance: { $gte: debitKobo } },
    {
      $inc: { balance: -debitKobo, totalDebited: debitKobo },
      $set: { lastTransactionAt: new Date() },
      $push: {
        transactions: {
          type: 'debit',
          source: 'checkout_payment',
          amount: debitKobo,
          description: description || 'Checkout payment',
          relatedOrderId: relatedOrderId || null,
          balance: expectedBalanceAfter,
          status: 'completed',
        },
      },
    },
    { new: true }
  );

  if (!wallet) {
    throw new Error('Insufficient wallet balance');
  }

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
  if (!reference || typeof reference !== 'string') {
    return res.status(400).json({ success: false, message: 'Payment reference is required' });
  }

  try {
    const response = await axios.get(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      { headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` }, timeout: 15000 }
    );

    const paymentData = response.data.data;
    if (paymentData.status !== 'success') {
      return res.status(400).json({ success: false, message: 'Payment verification failed' });
    }
    if (paymentData.currency !== 'NGN') {
      return res.status(400).json({ success: false, message: 'Invalid currency' });
    }

    // Ownership verification: if Paystack metadata includes userId, it MUST belong to requester
    const metaUserId = paymentData.metadata?.userId?.toString();
    if (metaUserId && metaUserId !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Payment reference belongs to a different account' });
    }
    const payerEmail = paymentData.customer?.email?.toLowerCase().trim();
    if (!metaUserId && payerEmail && req.user.email && payerEmail !== req.user.email.toLowerCase().trim()) {
      return res.status(403).json({ success: false, message: 'Payment email does not match requester account' });
    }

    // Global atomic idempotency lock prevents concurrent or cross-user double-credit
    const existingRef = await WebhookEvent.findOneAndUpdate(
      { provider: 'paystack', eventId: `wallet_fund:${reference}` },
      {
        $setOnInsert: {
          provider: 'paystack',
          eventId: `wallet_fund:${reference}`,
          eventType: 'customer_wallet_fund',
          status: 'processed',
        },
      },
      { upsert: true, new: false }
    );
    if (existingRef) {
      return res.status(400).json({ success: false, message: 'Transaction already processed' });
    }

    const amountKobo = Number(paymentData.amount);
    const updatedWallet = await addToCustomerWallet(
      req.user._id,
      amountKobo,
      'checkout_payment',
      reference,
      'Wallet Funding via Paystack'
    );
    return res.status(200).json({ success: true, message: 'Wallet funded successfully', balance: updatedWallet.balance });
  } catch (error) {
    console.error('Wallet funding verification error:', error.message);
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
  const amount = Math.round(Number(req.body.amount));
  const { type, description } = req.body;
  if (!Number.isSafeInteger(amount) || amount <= 0 || !['credit', 'debit'].includes(type)) {
    return res.status(400).json({ message: 'Valid integer kobo amount and type (credit|debit) are required.' });
  }
  assertIntegerKobo(amount, 'adjustment.amount');

  const wallet = await CustomerWallet.findById(req.params.id);
  if (!wallet) return res.status(404).json({ message: 'Wallet not found' });

  const beforeBalance = wallet.balance;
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

  await logAuditSafe({
    action: 'admin_customer_wallet_adjusted',
    entity: 'CustomerWallet',
    entityId: wallet._id,
    performedBy: req.admin,
    req,
    description: `Admin ${type}ed customer wallet ${wallet._id} by ${amount} kobo. Reason: ${description || 'manual adjustment'}`,
    changes: { before: { balance: beforeBalance }, after: { balance: wallet.balance } },
  });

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
