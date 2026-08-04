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
      const res = await axios.get(`/api/customer-wallet`, { withCredentials: true });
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
      const res = await axios.get(`/api/customer-wallet/transactions?page=${pageNum}&limit=15`, { withCredentials: true });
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
    return (
      <div className="flex justify-center items-center h-40">
        <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-4xl mx-auto px-2 md:px-1 py-1.5 md:py-1 md:px-4 md:py-4">
        <div className="bg-red-50 border border-red-200 text-red-700 p-1.5 rounded-lg flex items-center justify-between text-[8px] md:text-sm">
          <span>{error}</span>
          <Button variant="outline" size="sm" className="h-5 text-[7px] px-2 md:px-1.5 md:h-auto md:text-xs md:px-3" onClick={fetchWallet}>
            <RefreshCw className="w-2.5 h-2.5 mr-0.5 md:w-4 md:h-4" /> Retry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-0.5 py-0.5 space-y-1 md:px-4 md:py-3 md:space-y-3 lg:max-w-6xl lg:px-6 lg:py-4 xl:max-w-7xl">

      {/* ── Header ── */}
      <div className="flex items-center gap-1 pb-0.5 mb-0.5 md:gap-2 md:pb-1 md:mb-1">
        <WalletIcon className="w-5 md:w-4 md:w-3 h-5 md:h-4 md:h-3 text-blue-600 md:w-5 md:h-5" />
        <h1 className="text-[9px] font-bold text-gray-900 md:text-base lg:text-lg">Wallet</h1>
        <span className="text-[7px] text-gray-400 ml-auto md:text-xs lg:text-sm">
          {wallet?.balance ? formatNaira(wallet.balance) : '₦0'}
        </span>
      </div>

      {/* ── Main Balance ── */}
      <Card className="border-transparent bg-gradient-to-br from-blue-700 via-blue-600 to-indigo-700 text-white shadow-sm overflow-hidden">
        <CardContent className="p-1.5 md:p-4 lg:p-6">
          <span className="text-[7px] text-blue-200 font-semibold uppercase tracking-wider md:text-xs lg:text-sm">
            Available
          </span>
          <div className="text-lg font-bold md:text-2xl lg:text-4xl xl:text-5xl">
            {formatNaira(wallet?.balance || 0)}
          </div>
        </CardContent>
      </Card>

      {/* ── Pending ── */}
      <Card className="shadow-sm border-gray-200">
        <CardContent className="p-1.5 flex items-center justify-between md:p-4 lg:p-5">
          <div>
            <span className="text-[7px] text-gray-400 font-semibold uppercase tracking-wider flex items-center gap-1 md:text-xs lg:text-sm">
              <Clock className="w-2.5 h-2.5 md:w-4 md:h-4" /> Pending
            </span>
            <div className="text-sm font-bold text-gray-900 md:text-lg lg:text-2xl xl:text-3xl">
              {formatNaira(wallet?.pendingBalance || 0)}
            </div>
          </div>
          <span className="text-[6px] text-gray-400 md:text-xs">Releases 3–7 days</span>
        </CardContent>
      </Card>

      {/* ── Stats ── */}
      <div className="grid grid-cols-2 gap-1 md:gap-3 lg:gap-4">
        <Card className="shadow-sm border-green-100 bg-green-50/50">
          <CardContent className="p-1 flex items-center justify-between md:p-3 lg:p-4">
            <span className="text-[7px] font-semibold text-green-800 md:text-xs lg:text-sm">In</span>
            <span className="text-[9px] font-bold text-green-800 md:text-base lg:text-lg">
              {formatNaira(wallet?.totalCredited || 0)}
            </span>
          </CardContent>
        </Card>
        <Card className="shadow-sm border-red-100 bg-red-50/50">
          <CardContent className="p-1 flex items-center justify-between md:p-3 lg:p-4">
            <span className="text-[7px] font-semibold text-red-800 md:text-xs lg:text-sm">Out</span>
            <span className="text-[9px] font-bold text-red-800 md:text-base lg:text-lg">
              {formatNaira(wallet?.totalDebited || 0)}
            </span>
          </CardContent>
        </Card>
      </div>

      {/* ── Transactions ── */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-2 md:px-1 py-0.5 bg-gray-50/60 border-b border-gray-100 md:px-4 md:py-2">
          <span className="text-[7px] font-semibold text-gray-500 uppercase tracking-wider md:text-xs lg:text-sm">
            History
          </span>
          <Badge className="text-[6px] px-2 md:px-1 py-0 bg-gray-200/50 md:text-xs md:px-2 md:py-0.5">
            {transactions.length}
          </Badge>
        </div>

        <div className="divide-y divide-gray-100 max-h-[300px] overflow-y-auto md:max-h-[400px]">
          {transactions.length === 0 && !txLoading ? (
            <div className="text-center py-6 flex flex-col items-center md:py-10">
              <WalletIcon className="w-6 h-6 text-gray-300 mb-0.5 md:w-10 md:h-10 md:mb-2" />
              <p className="text-[8px] font-medium text-gray-600 md:text-sm">No transactions</p>
            </div>
          ) : (
            transactions.map((tx) => (
              <div
                key={tx._id}
                className="flex items-center justify-between py-1.5 md:py-1 px-2 md:px-1 hover:bg-gray-50/50 md:py-2 md:px-4"
              >
                <div className="flex items-center gap-1.5 min-w-0 md:gap-3">
                  <div
                    className={`rounded-full p-1 flex-shrink-0 ${
                      tx.type === 'credit' ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-600'
                    } md:p-1.5`}
                  >
                    {tx.type === 'credit' ? (
                      <ArrowDownLeft className="w-2.5 h-2.5 md:w-3.5 md:h-3.5" />
                    ) : (
                      <ArrowUpRight className="w-2.5 h-2.5 md:w-3.5 md:h-3.5" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[8px] font-medium text-gray-900 truncate leading-tight md:text-sm">
                      {tx.description || sourceLabels[tx.source] || tx.source}
                    </p>
                    <p className="text-[6px] text-gray-400 md:text-xs">{formatDate(tx.createdAt)}</p>
                  </div>
                </div>
                <div className="text-right flex-shrink-0 pl-1">
                  <p
                    className={`text-[8px] font-bold ${
                      tx.type === 'credit' ? 'text-green-600' : 'text-gray-700'
                    } md:text-sm`}
                  >
                    {tx.type === 'credit' ? '+' : '-'}
                    {formatNaira(tx.amount)}
                  </p>
                  {tx.balance != null && (
                    <p className="text-[5px] text-gray-400 md:text-xs">Bal: {formatNaira(tx.balance)}</p>
                  )}
                </div>
              </div>
            ))
          )}
          {txLoading && (
            <div className="text-center py-2 md:py-4">
              <Loader2 className="h-5 md:h-4 md:h-3 w-5 md:w-4 md:w-3 animate-spin text-blue-600 mx-auto md:h-5 md:w-5" />
            </div>
          )}
        </div>

        {hasMore && !txLoading && (
          <div className="px-2 md:px-1 py-1.5 md:py-1 border-t border-gray-100 bg-gray-50/30 md:px-4 md:py-3">
            <Button
              variant="outline"
              className="w-full h-5 text-[7px] bg-white shadow-sm rounded-lg md:h-8 md:text-sm"
              onClick={loadMore}
            >
              <RefreshCw className="w-2.5 h-2.5 mr-1 md:w-4 md:h-4" /> Load more
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Wallet;