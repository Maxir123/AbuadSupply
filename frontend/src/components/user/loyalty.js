import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';
import { FaCrown, FaStar, FaHistory } from 'react-icons/fa';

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
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const getVipColor = (level) => {
    switch (level?.toLowerCase()) {
      case 'diamond': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'gold': return 'bg-yellow-100 text-yellow-700 border-yellow-200';
      case 'silver': return 'bg-gray-200 text-gray-700 border-gray-300';
      default: return 'bg-gray-100 text-gray-600 border-gray-200';
    }
  };

  const level = loyaltyData?.vipLevel || 'standard';
  const points = loyaltyData?.availablePoints || 0;

  return (
    <div className="w-full">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <FaStar className="text-yellow-500" /> My Loyalty Rewards
        </h2>
        <p className="text-sm text-gray-500">Earn points on every purchase and unlock VIP perks!</p>
      </div>

      {/* Main Stats Card */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 md:p-8 mb-6 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-6">
          <div className={`w-20 h-20 rounded-full flex items-center justify-center border-4 ${getVipColor(level)}`}>
            <FaCrown className="text-3xl" />
          </div>
          <div>
            <p className="text-gray-500 font-medium">Current Status</p>
            <h3 className="text-3xl font-bold capitalize text-gray-800">{level} Member</h3>
            {level === 'standard' && <p className="text-sm text-blue-600 mt-1">Earn 500 points to reach Silver!</p>}
          </div>
        </div>
        
        <div className="bg-gray-50 p-6 rounded-xl border border-gray-200 min-w-[200px] text-center">
          <p className="text-gray-500 font-medium mb-1">Available Points</p>
          <h3 className="text-4xl font-bold text-blue-600">{points}</h3>
          <p className="text-xs text-gray-400 mt-2">100 pts = ₦100 discount</p>
        </div>
      </div>

      {/* Transactions History */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 bg-gray-50 flex items-center gap-2">
          <FaHistory className="text-gray-400" />
          <h3 className="font-semibold text-gray-800">Points History</h3>
        </div>
        
        {loyaltyData?.transactions?.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-white border-b border-gray-100 text-gray-500">
                <tr>
                  <th className="px-6 py-3 font-medium">Date</th>
                  <th className="px-6 py-3 font-medium">Type</th>
                  <th className="px-6 py-3 font-medium">Reason</th>
                  <th className="px-6 py-3 font-medium text-right">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {loyaltyData.transactions.map((tx, i) => (
                  <tr key={i} className="hover:bg-gray-50">
                    <td className="px-6 py-4 text-gray-600">
                      {new Date(tx.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded text-xs font-medium capitalize
                        ${tx.type === 'earn' ? 'bg-green-100 text-green-700' : 
                          tx.type === 'redeem' ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-700'}`}>
                        {tx.type}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-gray-800">{tx.reason}</td>
                    <td className={`px-6 py-4 text-right font-bold ${tx.type === 'earn' ? 'text-green-600' : 'text-gray-700'}`}>
                      {tx.type === 'earn' ? '+' : '-'}{tx.points}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8 text-center text-gray-500">
            <p>No point transactions yet. Start shopping to earn points!</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default LoyaltyDashboard;
