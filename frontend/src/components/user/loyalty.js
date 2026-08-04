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
        const res = await axios.get(`/api/loyalty/my`, { withCredentials: true });
        setLoyaltyData(res.data.loyalty);
      } catch (error) { /* silent fail */ } finally { setLoading(false); }
    };
    fetchLoyaltyData();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-48 sm:h-56 md:h-64 lg:h-72">
        <Loader2 className="h-6 w-6 sm:h-7 sm:w-7 md:h-8 md:w-8 lg:h-10 lg:w-10 animate-spin text-blue-600" />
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
    <div className="max-w-4xl sm:max-w-5xl md:max-w-6xl mx-auto px-2 md:px-1 sm:px-3 md:px-4 lg:px-6 py-1.5 md:py-1 sm:py-2 md:py-3 lg:py-4 space-y-2 sm:space-y-3 md:space-y-4 lg:space-y-5">
      {/* ── header – responsive ── */}
      <div className="flex items-center gap-1.5 sm:gap-2 md:gap-3 pb-1 sm:pb-2 border-b border-gray-100">
        <Star className="text-amber-500 w-5 md:w-4 h-5 md:h-4 sm:w-5 sm:h-5 md:w-6 md:h-6" />
        <h2 className="text-sm md:text-xs sm:text-sm md:text-base lg:text-lg font-bold text-zinc-900">Loyalty Rewards</h2>
        <span className="text-[8px] sm:text-[10px] md:text-xs lg:text-sm text-gray-400 ml-auto">{points} pts</span>
      </div>

      {/* ── stats card – responsive ── */}
      <Card className="shadow-sm border-gray-200">
        <CardContent className="p-2 sm:p-3 md:p-4 lg:p-5 flex flex-row items-center justify-between gap-2 sm:gap-3 md:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 md:gap-4">
            <div className={`w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 lg:w-16 lg:h-16 rounded-full flex items-center justify-center border-[2px] sm:border-[3px] ${getVipColor(level)}`}>
              <Award className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 lg:w-8 lg:h-8" />
            </div>
            <div>
              <p className="text-[8px] sm:text-[10px] md:text-xs lg:text-sm font-medium text-zinc-500">Status</p>
              <h3 className="text-sm md:text-xs sm:text-sm md:text-base lg:text-lg font-bold capitalize text-gray-900">{level}</h3>
              {level === 'standard' && (
                <p className="text-[8px] sm:text-[10px] md:text-xs lg:text-sm text-blue-600 font-medium">500 pts → Silver</p>
              )}
            </div>
          </div>
          <div className="bg-gray-50 p-2 sm:p-3 md:p-4 rounded-xl border border-gray-100 text-center min-w-[80px] sm:min-w-[100px] md:min-w-[120px] lg:min-w-[140px]">
            <p className="text-[8px] sm:text-[10px] md:text-xs lg:text-sm font-medium text-zinc-500">Points</p>
            <h3 className="text-base sm:text-lg md:text-xl lg:text-2xl font-bold text-blue-600">{points}</h3>
            <p className="text-[7px] sm:text-[8px] md:text-[10px] lg:text-xs text-zinc-400">100 pts = ₦100</p>
          </div>
        </CardContent>
      </Card>

      {/* ── transactions – responsive table ── */}
      <Card className="shadow-sm border-gray-200 overflow-hidden">
        <div className="flex items-center gap-1 sm:gap-1.5 md:gap-2 px-3 sm:px-4 md:px-5 lg:px-6 py-1.5 md:py-1.5 sm:py-2 md:py-2.5 lg:py-3 bg-gray-50/60 border-b border-gray-100">
          <History className="w-5 md:w-4 md:w-3.5 h-5 md:h-4 md:h-3.5 sm:w-4 sm:h-4 md:w-5 md:h-5 text-gray-500" />
          <span className="text-[10px] sm:text-xs md:text-sm lg:text-base font-semibold text-gray-900">Points History</span>
          <span className="text-[8px] sm:text-[10px] md:text-xs lg:text-sm text-gray-400 ml-auto">
            {loyaltyData?.transactions?.length || 0}
          </span>
        </div>
        <CardContent className="p-0">
          {loyaltyData?.transactions?.length > 0 ? (
            <Table>
              <TableHeader className="bg-gray-50/50">
                <TableRow>
                  <TableHead className="px-3 sm:px-4 md:px-5 lg:px-6 py-1.5 md:py-1.5 sm:py-2 md:py-2.5 lg:py-3 text-[8px] sm:text-[10px] md:text-xs lg:text-sm font-medium">
                    Date
                  </TableHead>
                  <TableHead className="px-3 sm:px-4 md:px-5 lg:px-6 py-1.5 md:py-1.5 sm:py-2 md:py-2.5 lg:py-3 text-[8px] sm:text-[10px] md:text-xs lg:text-sm font-medium">
                    Type
                  </TableHead>
                  <TableHead className="px-3 sm:px-4 md:px-5 lg:px-6 py-1.5 md:py-1.5 sm:py-2 md:py-2.5 lg:py-3 text-[8px] sm:text-[10px] md:text-xs lg:text-sm font-medium">
                    Reason
                  </TableHead>
                  <TableHead className="px-3 sm:px-4 md:px-5 lg:px-6 py-1.5 md:py-1.5 sm:py-2 md:py-2.5 lg:py-3 text-[8px] sm:text-[10px] md:text-xs lg:text-sm font-medium text-right">
                    Points
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loyaltyData.transactions.slice(0, 10).map((tx, i) => (
                  <TableRow key={i}>
                    <TableCell className="px-3 sm:px-4 md:px-5 lg:px-6 py-1.5 md:py-1.5 sm:py-2 md:py-2.5 lg:py-3 text-[8px] sm:text-[10px] md:text-xs lg:text-sm text-zinc-600">
                      {new Date(tx.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                    </TableCell>
                    <TableCell className="px-3 sm:px-4 md:px-5 lg:px-6 py-1.5 md:py-1.5 sm:py-2 md:py-2.5 lg:py-3">
                      <Badge className={`text-[7px] sm:text-[8px] md:text-[10px] lg:text-xs px-1 sm:px-1.5 md:px-2 py-0 border-0 ${tx.type === 'earn' ? 'bg-green-100 text-green-800' : tx.type === 'redeem' ? 'bg-red-100 text-red-800' : 'bg-zinc-100 text-zinc-800'}`}>
                        {tx.type}
                      </Badge>
                    </TableCell>
                    <TableCell className="px-3 sm:px-4 md:px-5 lg:px-6 py-1.5 md:py-1.5 sm:py-2 md:py-2.5 lg:py-3 text-[8px] sm:text-[10px] md:text-xs lg:text-sm text-zinc-800 truncate max-w-[100px] sm:max-w-[140px] md:max-w-[180px] lg:max-w-[220px]">
                      {tx.reason}
                    </TableCell>
                    <TableCell className={`px-3 sm:px-4 md:px-5 lg:px-6 py-1.5 sm:py-2 md:py-2.5 lg:py-3 text-[8px] sm:text-[10px] md:text-xs lg:text-sm text-right font-bold ${tx.type === 'earn' ? 'text-green-600' : 'text-zinc-900'}`}>
                      {tx.type === 'earn' ? '+' : '-'}{tx.points}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="p-8 sm:p-10 md:p-12 lg:p-16 text-center text-zinc-400">
              <History className="w-6 h-6 sm:w-8 sm:h-8 md:w-10 md:h-10 lg:w-12 lg:h-12 text-gray-300 mx-auto mb-1 sm:mb-2" />
              <p className="text-[10px] sm:text-xs md:text-sm lg:text-base font-medium text-gray-900">No transactions yet</p>
              <p className="text-[8px] sm:text-[10px] md:text-xs lg:text-sm text-gray-500">Start shopping to earn points!</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default LoyaltyDashboard;