import React, { useEffect, useState } from 'react';
import axios from '@/utils/axiosInstance';
import { useSelector } from 'react-redux';
import { Clock, RefreshCw, AlertCircle, Wallet as WalletIcon, ArrowUpRight, ArrowDownLeft, Loader2 } from 'lucide-react';

import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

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
      if (pageNum === 1) setTransactions(txs || []);
      else setTransactions((prev) => [...prev, ...(txs || [])]);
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
    return <div className="flex justify-center items-center h-40"><Loader2 className="h-6 w-6 animate-spin text-blue-600" /></div>;
  }

  if (error) {
    return (
      <div className="max-w-4xl mx-auto px-1 py-1">
        <div className="bg-red-50 border border-red-200 text-red-700 p-1.5 rounded-lg flex items-center justify-between text-[8px]">
          <span>{error}</span>
          <Button variant="outline" size="sm" className="h-5 text-[7px] px-1.5" onClick={fetchWallet}>
            <RefreshCw className="w-2.5 h-2.5 mr-0.5" /> Retry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-0.5 py-0.5 sm:px-3 sm:py-3 space-y-1">
      {/* ── Header ── */}
      <div className="flex items-center gap-1 pb-0.5 mb-0.5">
        <WalletIcon className="w-3 h-3 text-blue-600" />
        <h1 className="text-[9px] font-bold text-gray-900">Wallet</h1>
        <span className="text-[7px] text-gray-400 ml-auto">{wallet?.balance ? formatNaira(wallet.balance) : '₦0'}</span>
      </div>

      {/* ── Main Balance ── */}
      <Card className="border-transparent bg-gradient-to-br from-blue-700 via-blue-600 to-indigo-700 text-white shadow-sm overflow-hidden">
        <CardContent className="p-1.5 sm:p-3">
          <span className="text-[7px] text-blue-200 font-semibold uppercase tracking-wider">Available</span>
          <div className="text-lg sm:text-2xl font-bold">{formatNaira(wallet?.balance || 0)}</div>
        </CardContent>
      </Card>

      {/* ── Pending ── */}
      <Card className="shadow-sm border-gray-200">
        <CardContent className="p-1.5 sm:p-3 flex items-center justify-between">
          <div>
            <span className="text-[7px] text-gray-400 font-semibold uppercase tracking-wider flex items-center gap-1">
              <Clock className="w-2.5 h-2.5" /> Pending
            </span>
            <div className="text-sm sm:text-lg font-bold text-gray-900">{formatNaira(wallet?.pendingBalance || 0)}</div>
          </div>
          <span className="text-[6px] text-gray-400">Releases 3–7 days</span>
        </CardContent>
      </Card>

      {/* ── Stats ── */}
      <div className="grid grid-cols-2 gap-1">
        <Card className="shadow-sm border-green-100 bg-green-50/50">
          <CardContent className="p-1 flex items-center justify-between">
            <span className="text-[7px] font-semibold text-green-800">In</span>
            <span className="text-[9px] font-bold text-green-800">{formatNaira(wallet?.totalCredited || 0)}</span>
          </CardContent>
        </Card>
        <Card className="shadow-sm border-red-100 bg-red-50/50">
          <CardContent className="p-1 flex items-center justify-between">
            <span className="text-[7px] font-semibold text-red-800">Out</span>
            <span className="text-[9px] font-bold text-red-800">{formatNaira(wallet?.totalDebited || 0)}</span>
          </CardContent>
        </Card>
      </div>

      {/* ── Transactions ── */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-1 py-0.5 bg-gray-50/60 border-b border-gray-100">
          <span className="text-[7px] font-semibold text-gray-500 uppercase tracking-wider">History</span>
          <Badge className="text-[6px] px-1 py-0 bg-gray-200/50">{transactions.length}</Badge>
        </div>

        <div className="divide-y divide-gray-100 max-h-[300px] overflow-y-auto">
          {transactions.length === 0 && !txLoading ? (
            <div className="text-center py-6 flex flex-col items-center">
              <WalletIcon className="w-6 h-6 text-gray-300 mb-0.5" />
              <p className="text-[8px] font-medium text-gray-600">No transactions</p>
            </div>
          ) : (
            transactions.map((tx) => (
              <div key={tx._id} className="flex items-center justify-between py-1 px-1 hover:bg-gray-50/50">
                <div className="flex items-center gap-1.5 min-w-0">
                  <div className={`rounded-full p-1 flex-shrink-0 ${tx.type === 'credit' ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-600'}`}>
                    {tx.type === 'credit' ? <ArrowDownLeft className="w-2.5 h-2.5" /> : <ArrowUpRight className="w-2.5 h-2.5" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[8px] font-medium text-gray-900 truncate leading-tight">{tx.description || sourceLabels[tx.source] || tx.source}</p>
                    <p className="text-[6px] text-gray-400">{formatDate(tx.createdAt)}</p>
                  </div>
                </div>
                <div className="text-right flex-shrink-0 pl-1">
                  <p className={`text-[8px] font-bold ${tx.type === 'credit' ? 'text-green-600' : 'text-gray-700'}`}>
                    {tx.type === 'credit' ? '+' : '-'}{formatNaira(tx.amount)}
                  </p>
                  {tx.balance != null && <p className="text-[5px] text-gray-400">Bal: {formatNaira(tx.balance)}</p>}
                </div>
              </div>
            ))
          )}
          {txLoading && (
            <div className="text-center py-2">
              <Loader2 className="h-3 w-3 animate-spin text-blue-600 mx-auto" />
            </div>
          )}
        </div>

        {hasMore && !txLoading && (
          <div className="px-1 py-1 border-t border-gray-100 bg-gray-50/30">
            <Button variant="outline" className="w-full h-5 text-[7px] bg-white shadow-sm rounded-lg" onClick={loadMore}>
              <RefreshCw className="w-2.5 h-2.5 mr-1" /> Load more
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Wallet;