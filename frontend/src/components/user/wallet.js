import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useSelector } from 'react-redux';
import { FiArrowDownCircle, FiArrowUpCircle, FiClock, FiRefreshCw, FiAlertCircle } from 'react-icons/fi';
import { FaWallet } from 'react-icons/fa';

const API_URL = process.env.NEXT_PUBLIC_SERVER_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

const formatNaira = (amount) =>
  new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', minimumFractionDigits: 2 }).format(Number(amount || 0));

const formatDate = (dateStr) => {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};

const sourceLabels = {
  refund: 'Refund',
  cashback: 'Cashback',
  gift_card: 'Gift Card',
  promo_credit: 'Promo Credit',
  referral_bonus: 'Referral Bonus',
  loyalty_reward: 'Loyalty Reward',
  checkout_payment: 'Checkout Payment',
  manual_adjustment: 'Admin Adjustment',
};

const Wallet = () => {
  const { userInfo } = useSelector((state) => state.user);
  const [wallet, setWallet] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [txLoading, setTxLoading] = useState(false);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  const fetchWallet = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await axios.get(`${API_URL}/api/customer-wallet`, { withCredentials: true });
      setWallet(res.data.wallet);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load wallet');
    } finally {
      setLoading(false);
    }
  };

  const fetchTransactions = async (pageNum = 1) => {
    try {
      setTxLoading(true);
      const res = await axios.get(`${API_URL}/api/customer-wallet/transactions?page=${pageNum}&limit=15`, { withCredentials: true });
      const { transactions: txs, pagination } = res.data;
      if (pageNum === 1) {
        setTransactions(txs || []);
      } else {
        setTransactions((prev) => [...prev, ...(txs || [])]);
      }
      setHasMore(pagination?.hasNextPage || false);
    } catch (err) {
      console.error('Failed to load transactions', err);
    } finally {
      setTxLoading(false);
    }
  };

  useEffect(() => {
    if (userInfo) {
      fetchWallet();
      fetchTransactions(1);
    }
  }, [userInfo]);

  const loadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    fetchTransactions(nextPage);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-2xl mx-auto mt-8">
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 flex items-center gap-4">
          <FiAlertCircle className="text-red-500 text-2xl flex-shrink-0" />
          <div>
            <p className="font-medium text-red-800">Could not load wallet</p>
            <p className="text-red-600 text-sm mt-1">{error}</p>
            <button onClick={fetchWallet} className="mt-3 text-sm text-blue-600 hover:underline flex items-center gap-1">
              <FiRefreshCw className="text-xs" /> Try again
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 py-2">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">My Wallet</h1>
        <p className="text-gray-500 text-sm mt-1">Your AbuadSupply wallet balance and transaction history</p>
      </div>

      {/* Balance Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Available Balance */}
        <div className="bg-gradient-to-br from-blue-600 to-indigo-700 rounded-2xl p-6 text-white shadow-lg">
          <div className="flex items-center gap-2 mb-3">
            <FaWallet className="text-blue-200" />
            <span className="text-blue-100 text-sm font-medium">Available Balance</span>
          </div>
          <div className="text-3xl font-bold">{formatNaira(wallet?.balance || 0)}</div>
          <p className="text-blue-200 text-xs mt-2">Ready to use at checkout</p>
        </div>

        {/* Pending Balance */}
        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <FiClock className="text-amber-500" />
            <span className="text-gray-500 text-sm font-medium">Pending Balance</span>
          </div>
          <div className="text-3xl font-bold text-gray-800">{formatNaira(wallet?.pendingBalance || 0)}</div>
          <p className="text-gray-400 text-xs mt-2">Releases 3–7 days after delivery</p>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-green-50 rounded-xl p-4">
          <div className="flex items-center gap-2 text-green-600 mb-1">
            <FiArrowDownCircle />
            <span className="text-xs font-medium">Total Credited</span>
          </div>
          <div className="text-lg font-bold text-green-700">{formatNaira(wallet?.totalCredited || 0)}</div>
        </div>
        <div className="bg-red-50 rounded-xl p-4">
          <div className="flex items-center gap-2 text-red-500 mb-1">
            <FiArrowUpCircle />
            <span className="text-xs font-medium">Total Debited</span>
          </div>
          <div className="text-lg font-bold text-red-600">{formatNaira(wallet?.totalDebited || 0)}</div>
        </div>
      </div>

      {/* Transaction History */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">Transaction History</h2>
        </div>

        {transactions.length === 0 && !txLoading ? (
          <div className="text-center py-16 text-gray-400">
            <FaWallet className="text-4xl mx-auto mb-3" />
            <p className="font-medium">No transactions yet</p>
            <p className="text-sm mt-1">Your wallet activity will appear here</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {transactions.map((tx) => (
              <div key={tx._id} className="flex items-center justify-between px-6 py-4 hover:bg-gray-50 transition-colors">
                <div className="flex items-center gap-3">
                  <div className={`rounded-full p-2 ${tx.type === 'credit' ? 'bg-green-100' : 'bg-red-100'}`}>
                    {tx.type === 'credit'
                      ? <FiArrowDownCircle className="text-green-600" />
                      : <FiArrowUpCircle className="text-red-500" />}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">{tx.description || sourceLabels[tx.source] || tx.source}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{formatDate(tx.createdAt)}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={`font-semibold text-sm ${tx.type === 'credit' ? 'text-green-600' : 'text-red-500'}`}>
                    {tx.type === 'credit' ? '+' : '-'}{formatNaira(tx.amount)}
                  </p>
                  {tx.balance != null && (
                    <p className="text-xs text-gray-400 mt-0.5">Bal: {formatNaira(tx.balance)}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {txLoading && (
          <div className="text-center py-6">
            <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-blue-500 mx-auto" />
          </div>
        )}

        {hasMore && !txLoading && (
          <div className="px-6 py-4 border-t border-gray-100">
            <button
              onClick={loadMore}
              className="w-full text-center text-sm text-blue-600 hover:text-blue-800 font-medium py-2 rounded-lg hover:bg-blue-50 transition-colors"
            >
              Load more transactions
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Wallet;
