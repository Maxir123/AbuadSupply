import React, { useEffect, useState } from 'react';
import axios from '@/utils/axiosInstance';
import { useSelector } from 'react-redux';
import { 
  Clock, 
  RefreshCw, 
  AlertCircle, 
  Wallet as WalletIcon,
  ArrowUpRight,
  ArrowDownLeft,
  Loader2
} from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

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
        <Loader2 className="animate-spin h-8 w-8 text-blue-600" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-4xl mx-auto md:mt-6 mb-10 px-2 sm:px-4">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error loading wallet</AlertTitle>
          <AlertDescription className="mt-2 flex flex-col gap-3 items-start">
            {error}
            <Button variant="outline" size="sm" onClick={fetchWallet}>
              <RefreshCw className="w-4 h-4 mr-2" /> Try again
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto md:mt-6 mb-10 px-2 sm:px-4 space-y-8">
      {/* Header */}
      <div className="space-y-1 mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-gray-900 flex items-center gap-2">
          <WalletIcon className="w-7 h-7 text-blue-600" /> My Wallet
        </h1>
        <p className="text-gray-500 text-sm">Manage your AbuadSupply wallet balance and transaction history</p>
      </div>

      {/* Balance Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Available Balance */}
        <Card className="border-transparent bg-gradient-to-br from-blue-700 via-blue-600 to-indigo-700 text-white shadow-md relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <WalletIcon className="w-32 h-32" />
          </div>
          <CardContent className="p-6 relative z-10">
            <div className="flex items-center gap-2 mb-4">
              <span className="text-blue-100 text-xs font-semibold uppercase tracking-wider">Available Balance</span>
            </div>
            <div className="text-4xl font-bold tracking-tight mb-2">{formatNaira(wallet?.balance || 0)}</div>
            <p className="text-blue-200 text-sm">Ready to use at checkout</p>
          </CardContent>
        </Card>

        {/* Pending Balance */}
        <Card className="shadow-sm border-gray-200 flex flex-col justify-center">
          <CardContent className="p-6">
            <div className="flex items-center gap-2 mb-4">
              <Clock className="w-4 h-4 text-amber-500" />
              <span className="text-gray-500 text-xs font-semibold uppercase tracking-wider">Pending Balance</span>
            </div>
            <div className="text-3xl font-bold tracking-tight text-gray-900 mb-2">{formatNaira(wallet?.pendingBalance || 0)}</div>
            <p className="text-gray-400 text-sm">Releases 3–7 days after delivery</p>
          </CardContent>
        </Card>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 gap-4">
        <Card className="shadow-sm border-green-100 bg-green-50/50">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <div className="flex items-center gap-1.5 text-green-700 mb-1">
                <span className="text-xs font-semibold uppercase tracking-wider">Total Credited</span>
              </div>
              <div className="text-lg font-bold text-green-800">{formatNaira(wallet?.totalCredited || 0)}</div>
            </div>
            <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center text-green-600">
              <ArrowDownLeft className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
        
        <Card className="shadow-sm border-red-100 bg-red-50/50">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <div className="flex items-center gap-1.5 text-red-700 mb-1">
                <span className="text-xs font-semibold uppercase tracking-wider">Total Debited</span>
              </div>
              <div className="text-lg font-bold text-red-800">{formatNaira(wallet?.totalDebited || 0)}</div>
            </div>
            <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center text-red-600">
              <ArrowUpRight className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Transaction History */}
      <Card className="shadow-sm border-gray-200 overflow-hidden">
        <CardHeader className="bg-gray-50/50 border-b border-gray-100 flex flex-row items-center justify-between px-6 py-4">
          <CardTitle className="text-lg font-semibold text-gray-900">Transaction History</CardTitle>
          <Badge variant="secondary" className="font-medium bg-gray-200/50">Recent Activity</Badge>
        </CardHeader>

        <CardContent className="p-0">
          {transactions.length === 0 && !txLoading ? (
            <div className="text-center py-16 flex flex-col items-center justify-center bg-gray-50/50">
              <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mb-4 border border-gray-200">
                <WalletIcon className="w-8 h-8 text-gray-300" />
              </div>
              <p className="font-medium text-gray-900">No transactions yet</p>
              <p className="text-sm text-gray-500 mt-1">Your wallet activity will appear here</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {transactions.map((tx) => (
                <div key={tx._id} className="flex items-center justify-between px-6 py-4 hover:bg-gray-50/50 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className={`rounded-full p-2.5 flex-shrink-0 ${tx.type === 'credit' ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-600'}`}>
                      {tx.type === 'credit' ? <ArrowDownLeft className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-900">{tx.description || sourceLabels[tx.source] || tx.source}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{formatDate(tx.createdAt)}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`font-bold tracking-tight ${tx.type === 'credit' ? 'text-green-600' : 'text-gray-900'}`}>
                      {tx.type === 'credit' ? '+' : '-'}{formatNaira(tx.amount)}
                    </p>
                    {tx.balance != null && (
                      <p className="text-xs font-medium text-gray-400 mt-0.5">Bal: {formatNaira(tx.balance)}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {txLoading && (
            <div className="text-center py-8">
              <Loader2 className="animate-spin h-6 w-6 text-blue-600 mx-auto" />
            </div>
          )}

          {hasMore && !txLoading && (
            <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/30">
              <Button
                variant="outline"
                className="w-full bg-white shadow-sm"
                onClick={loadMore}
              >
                <RefreshCw className="w-4 h-4 mr-2" /> Load more transactions
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Wallet;
