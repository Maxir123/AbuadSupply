import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';
import { FaUsers, FaCopy, FaShareAlt } from 'react-icons/fa';

const API_URL = process.env.NEXT_PUBLIC_SERVER_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

const ReferralsDashboard = () => {
  const [referrals, setReferrals] = useState([]);
  const [referralCode, setReferralCode] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReferralData = async () => {
      try {
        setLoading(true);
        // Assuming we fetch the user's referral code from their profile or a specific endpoint
        const res = await axios.get(`${API_URL}/api/referrals/my`, { withCredentials: true });
        setReferrals(res.data.referrals || []);
        if (res.data.referralCode) {
          setReferralCode(res.data.referralCode);
        }
      } catch (error) {
        // Suppress errors if no referrals yet
      } finally {
        setLoading(false);
      }
    };
    fetchReferralData();
  }, []);

  const handleCopy = () => {
    if (!referralCode) return;
    navigator.clipboard.writeText(referralCode);
    toast.success('Referral code copied to clipboard!');
  };

  const shareLink = `${typeof window !== 'undefined' ? window.location.origin : ''}/register?ref=${referralCode}`;

  const handleShare = () => {
    if (!referralCode) return;
    if (navigator.share) {
      navigator.share({
        title: 'Join AbuadSupply',
        text: 'Sign up using my referral code and we both get rewarded!',
        url: shareLink,
      }).catch(console.error);
    } else {
      navigator.clipboard.writeText(shareLink);
      toast.success('Referral link copied to clipboard!');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <FaUsers className="text-blue-500" /> Refer & Earn
        </h2>
        <p className="text-sm text-gray-500">Invite your friends and earn rewards when they make their first purchase.</p>
      </div>

      {/* Referral Code Card */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-2xl shadow-md p-6 md:p-8 mb-8 text-white">
        <div className="max-w-2xl mx-auto text-center">
          <h3 className="text-xl font-semibold mb-2">Your Unique Referral Code</h3>
          <p className="text-blue-100 mb-6">Share this code with friends. They get a discount, and you get points!</p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <div className="bg-white/20 px-6 py-3 rounded-xl border border-white/30 backdrop-blur-sm text-2xl font-mono tracking-wider font-bold">
              {referralCode || 'GENERATING...'}
            </div>
            <div className="flex gap-2">
              <button 
                onClick={handleCopy}
                className="p-3 bg-white text-blue-600 rounded-xl hover:bg-gray-50 transition-colors font-medium flex items-center gap-2"
              >
                <FaCopy /> Copy Code
              </button>
              <button 
                onClick={handleShare}
                className="p-3 bg-blue-500 border border-blue-400 text-white rounded-xl hover:bg-blue-400 transition-colors font-medium flex items-center gap-2"
              >
                <FaShareAlt /> Share Link
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Referrals List */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 bg-gray-50">
          <h3 className="font-semibold text-gray-800">Your Referrals ({referrals.length})</h3>
        </div>
        
        {referrals.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-white border-b border-gray-100 text-gray-500">
                <tr>
                  <th className="px-6 py-3 font-medium">Friend</th>
                  <th className="px-6 py-3 font-medium">Date Joined</th>
                  <th className="px-6 py-3 font-medium">Status</th>
                  <th className="px-6 py-3 font-medium">Reward Earned</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {referrals.map((ref, i) => (
                  <tr key={i} className="hover:bg-gray-50">
                    <td className="px-6 py-4 font-medium text-gray-800">
                      {ref.refereeId?.name || 'Unknown User'}
                    </td>
                    <td className="px-6 py-4 text-gray-600">
                      {new Date(ref.registeredAt || ref.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium capitalize
                        ${ref.status === 'rewarded' ? 'bg-green-100 text-green-700' : 
                          ref.status === 'first_purchase' ? 'bg-blue-100 text-blue-700' : 
                          'bg-yellow-100 text-yellow-700'}`}>
                        {ref.status.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-gray-800">
                      {ref.referrerReward?.issued ? (
                        <span className="text-green-600 font-medium">
                          +{ref.referrerReward?.amount} {ref.referrerReward?.type}
                        </span>
                      ) : (
                        <span className="text-gray-400">Pending</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8 text-center text-gray-500">
            <FaUsers className="text-4xl mx-auto mb-3 text-gray-300" />
            <p>You haven&apos;t referred anyone yet.</p>
            <p className="text-sm mt-1">Share your code above to get started!</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ReferralsDashboard;
