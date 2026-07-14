import React, { useEffect, useState } from 'react';
import axios from '@/utils/axiosInstance';
import { Award, Star, History, Loader2 } from 'lucide-react';

import { Card, CardContent } from '@/components/ui/card';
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
      } catch (error) { /* silent fail */ } finally { setLoading(false); }
    };
    fetchLoyaltyData();
  }, []);

  if (loading) {
    return <div className="flex justify-center items-center h-48"><Loader2 className="h-6 w-6 animate-spin text-blue-600" /></div>;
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
    <div className="max-w-4xl mx-auto px-1 py-1 sm:px-3 sm:py-3 space-y-2">
      {/* ── header – compact ── */}
      <div className="flex items-center gap-1.5 pb-1 border-b border-gray-100">
        <Star className="text-amber-500 w-4 h-4" />
        <h2 className="text-xs font-bold text-zinc-900">Loyalty Rewards</h2>
        <span className="text-[8px] text-gray-400 ml-auto">{points} pts</span>
      </div>

      {/* ── stats card – dense ── */}
      <Card className="shadow-sm border-gray-200">
        <CardContent className="p-2 flex flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center border-[2px] ${getVipColor(level)}`}>
              <Award className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[8px] font-medium text-zinc-500">Status</p>
              <h3 className="text-xs font-bold capitalize text-gray-900">{level}</h3>
              {level === 'standard' && <p className="text-[8px] text-blue-600 font-medium">500 pts → Silver</p>}
            </div>
          </div>
          <div className="bg-gray-50 p-2 rounded-xl border border-gray-100 text-center min-w-[80px]">
            <p className="text-[8px] font-medium text-zinc-500">Points</p>
            <h3 className="text-base font-bold text-blue-600">{points}</h3>
            <p className="text-[7px] text-zinc-400">100 pts = ₦100</p>
          </div>
        </CardContent>
      </Card>

      {/* ── transactions – compact table ── */}
      <Card className="shadow-sm border-gray-200 overflow-hidden">
        <div className="flex items-center gap-1 px-3 py-1.5 bg-gray-50/60 border-b border-gray-100">
          <History className="w-3.5 h-3.5 text-gray-500" />
          <span className="text-[10px] font-semibold text-gray-900">Points History</span>
          <span className="text-[8px] text-gray-400 ml-auto">{loyaltyData?.transactions?.length || 0}</span>
        </div>
        <CardContent className="p-0">
          {loyaltyData?.transactions?.length > 0 ? (
            <Table>
              <TableHeader className="bg-gray-50/50">
                <TableRow>
                  <TableHead className="px-3 py-1.5 text-[8px] font-medium">Date</TableHead>
                  <TableHead className="px-3 py-1.5 text-[8px] font-medium">Type</TableHead>
                  <TableHead className="px-3 py-1.5 text-[8px] font-medium">Reason</TableHead>
                  <TableHead className="px-3 py-1.5 text-[8px] font-medium text-right">Points</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loyaltyData.transactions.slice(0, 10).map((tx, i) => (
                  <TableRow key={i}>
                    <TableCell className="px-3 py-1.5 text-[8px] text-zinc-600">
                      {new Date(tx.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                    </TableCell>
                    <TableCell className="px-3 py-1.5">
                      <Badge className={`text-[7px] px-1 py-0 border-0 ${tx.type === 'earn' ? 'bg-green-100 text-green-800' : tx.type === 'redeem' ? 'bg-red-100 text-red-800' : 'bg-zinc-100 text-zinc-800'}`}>
                        {tx.type}
                      </Badge>
                    </TableCell>
                    <TableCell className="px-3 py-1.5 text-[8px] text-zinc-800 truncate max-w-[100px]">{tx.reason}</TableCell>
                    <TableCell className={`px-3 py-1.5 text-[8px] text-right font-bold ${tx.type === 'earn' ? 'text-green-600' : 'text-zinc-900'}`}>
                      {tx.type === 'earn' ? '+' : '-'}{tx.points}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="p-8 text-center text-zinc-400">
              <History className="w-6 h-6 text-gray-300 mx-auto mb-1" />
              <p className="text-[10px] font-medium text-gray-900">No transactions yet</p>
              <p className="text-[8px] text-gray-500">Start shopping to earn points!</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default LoyaltyDashboard;