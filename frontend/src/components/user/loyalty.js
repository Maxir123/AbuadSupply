import React, { useEffect, useState } from 'react';
import axios from '@/utils/axiosInstance';
import { Award, Star, History, Loader2 } from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const API_URL = process.env.NEXT_PUBLIC_SERVER_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

const LoyaltyDashboard = () => {
  const [loyaltyData, setLoyaltyData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLoyaltyData = async () => {
      try {
        setLoading(true);
        const res = await axios.get(`${API_URL}/api/loyalty/my`, { withCredentials: true });
        setLoyaltyData(res.data.loyalty);
      } catch (error) {
        // Suppress errors if loyalty profile doesn't exist yet, just show defaults
      } finally {
        setLoading(false);
      }
    };
    fetchLoyaltyData();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="animate-spin h-8 w-8 text-blue-600" />
      </div>
    );
  }

  const getVipColor = (level) => {
    switch (level?.toLowerCase()) {
      case 'diamond': return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'gold': return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'silver': return 'bg-slate-100 text-slate-700 border-slate-300';
      default: return 'bg-zinc-50 text-zinc-600 border-zinc-200';
    }
  };

  const level = loyaltyData?.vipLevel || 'standard';
  const points = loyaltyData?.availablePoints || 0;

  return (
    <div className="w-full max-w-5xl mx-auto md:mt-6 mb-10 px-2 sm:px-4 space-y-6">
      <div className="space-y-1 mb-6">
        <h2 className="text-2xl font-bold tracking-tight text-zinc-900 flex items-center gap-2">
          <Star className="text-amber-500 w-6 h-6" /> My Loyalty Rewards
        </h2>
        <p className="text-sm text-zinc-500">Earn points on every purchase and unlock VIP perks!</p>
      </div>

      {/* Main Stats Card */}
      <Card className="shadow-sm border-gray-200">
        <CardContent className="p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-6">
            <div className={`w-20 h-20 rounded-full flex items-center justify-center border-[3px] ${getVipColor(level)}`}>
              <Award className="w-10 h-10" />
            </div>
            <div>
              <p className="text-sm font-medium text-zinc-500">Current Status</p>
              <h3 className="text-3xl font-bold capitalize tracking-tight text-gray-900">{level} Member</h3>
              {level === 'standard' && <p className="text-sm text-blue-600 mt-1 font-medium">Earn 500 points to reach Silver!</p>}
            </div>
          </div>
          
          <div className="bg-gray-50 p-6 rounded-xl border border-gray-100 min-w-[200px] text-center shadow-inner">
            <p className="text-sm font-medium text-zinc-500 mb-1">Available Points</p>
            <h3 className="text-4xl font-bold text-blue-600 tracking-tight">{points}</h3>
            <p className="text-xs text-zinc-400 mt-2 font-medium">100 pts = ₦100 discount</p>
          </div>
        </CardContent>
      </Card>

      {/* Transactions History */}
      <Card className="shadow-sm border-gray-200 overflow-hidden">
        <CardHeader className="bg-gray-50/50 border-b border-gray-100 flex flex-row items-center gap-2 px-6 py-4">
          <History className="w-5 h-5 text-gray-500" />
          <CardTitle className="text-lg font-semibold text-gray-900">Points History</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {loyaltyData?.transactions?.length > 0 ? (
            <Table>
              <TableHeader className="bg-gray-50/50">
                <TableRow>
                  <TableHead className="px-6 py-4 font-medium">Date</TableHead>
                  <TableHead className="px-6 py-4 font-medium">Type</TableHead>
                  <TableHead className="px-6 py-4 font-medium">Reason</TableHead>
                  <TableHead className="px-6 py-4 font-medium text-right">Points</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loyaltyData.transactions.map((tx, i) => (
                  <TableRow key={i}>
                    <TableCell className="px-6 py-4 text-zinc-600">
                      {new Date(tx.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="px-6 py-4">
                      <Badge variant="outline" className={`font-semibold capitalize border-0 ${tx.type === 'earn' ? 'bg-green-100 text-green-800' : 
                        tx.type === 'redeem' ? 'bg-red-100 text-red-800' : 'bg-zinc-100 text-zinc-800'}`}>
                        {tx.type}
                      </Badge>
                    </TableCell>
                    <TableCell className="px-6 py-4 text-zinc-800">{tx.reason}</TableCell>
                    <TableCell className={`px-6 py-4 text-right font-bold ${tx.type === 'earn' ? 'text-green-600' : 'text-zinc-900'}`}>
                      {tx.type === 'earn' ? '+' : '-'}{tx.points}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="p-16 text-center text-zinc-500 flex flex-col items-center bg-gray-50/50">
              <History className="w-12 h-12 text-gray-300 mb-4" />
              <p className="font-medium text-gray-900 text-lg mb-1">No point transactions yet.</p>
              <p className="text-sm text-gray-500">Start shopping to earn points!</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default LoyaltyDashboard;
