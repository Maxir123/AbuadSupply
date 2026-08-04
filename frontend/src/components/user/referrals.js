import React, { useEffect, useState } from 'react';
import axios from '@/utils/axiosInstance';
import { toast } from 'react-toastify';
import { Users, Copy, Share2, ArrowUpRight, Star } from 'lucide-react';

const API_URL = process.env.NEXT_PUBLIC_SERVER_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

const ReferralsDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReferralData = async () => {
      try {
        setLoading(true);
        const res = await axios.get(`/api/referrals/my`, { withCredentials: true });
        setData(res.data);
      } catch (err) {
        toast.error(err.response?.data?.message || err.message || 'Failed to load');
      } finally {
        setLoading(false);
      }
    };
    fetchReferralData();
  }, []);

  const referralCode = data?.referralCode || '';
  const referrals = data?.referrals || [];
  const stats = data?.stats || {};
  const shareLink = `${typeof window !== 'undefined' ? window.location.origin : ''}/user/register?ref=${referralCode}`;

  const handleCopy = () => {
    if (!referralCode) return;
    navigator.clipboard.writeText(referralCode);
    toast.success('Code copied!');
  };

  const handleCopyLink = () => {
    if (!referralCode) return;
    navigator.clipboard.writeText(shareLink);
    toast.success('Link copied!');
  };

  const handleShare = () => {
    if (!referralCode) return;
    if (navigator.share) {
      navigator.share({
        title: 'Join AbuadSupply',
        text: 'Sign up using my referral code and we both get rewarded!',
        url: shareLink,
      }).catch(console.error);
    } else {
      handleCopyLink();
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-40 sm:h-48 md:h-56">
        <div className="animate-spin rounded-full h-6 w-6 sm:h-7 sm:w-7 md:h-8 md:w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <div className="w-full space-y-2 sm:space-y-3 md:space-y-4 lg:space-y-5 px-0.5 sm:px-2 md:px-3 lg:px-4 py-1.5 md:py-1 sm:py-2 md:py-3">
      {/* ── Header ── */}
      <div className="flex items-center gap-1 sm:gap-2 md:gap-3">
        <Users className="h-5 md:h-4 w-5 md:w-4 sm:h-5 sm:w-5 md:h-6 md:w-6 text-blue-600" />
        <h2 className="text-sm md:text-xs sm:text-sm md:text-base lg:text-lg font-bold text-gray-900">Refer & Earn</h2>
        <span className="text-[8px] sm:text-[10px] md:text-xs lg:text-sm text-gray-400 ml-auto">{referrals.length} refs</span>
      </div>

      {/* ── Stats row ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 sm:gap-1.5 md:gap-2 lg:gap-3">
        {[
          { label: 'Referred', value: stats.total || 0 },
          { label: 'Vendors', value: stats.vendorConversions || 0 },
          { label: 'Points', value: stats.pointsBalance || 0, highlight: true },
          { label: 'Earned', value: stats.totalPointsEarned || 0 },
        ].map((s) => (
          <div
            key={s.label}
            className={`rounded-lg border p-1.5 sm:p-2 md:p-3 text-center ${s.highlight ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white border-gray-200 text-gray-900'}`}
          >
            <p className={`text-sm sm:text-base md:text-lg lg:text-xl font-bold ${s.highlight ? 'text-white' : 'text-gray-900'}`}>{s.value}</p>
            <p className={`text-[7px] sm:text-[8px] md:text-[10px] lg:text-xs font-medium ${s.highlight ? 'text-blue-100' : 'text-gray-500'}`}>{s.label}</p>
          </div>
        ))}
      </div>

      {/* ── Referral Code Card ── */}
      <div className="rounded-xl sm:rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 text-white shadow-md overflow-hidden relative">
        <div className="absolute inset-0 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:12px_12px sm:background-size:16px_16px] opacity-10" />
        <div className="relative z-10 p-3 sm:p-4 md:p-5 lg:p-6">
          <div className="text-center">
            <h3 className="text-[9px] sm:text-xs md:text-sm font-semibold tracking-tight">Your Referral Code</h3>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-2 md:gap-3 mt-1 sm:mt-1.5 md:mt-2">
              <div className="bg-white/10 px-3 sm:px-4 md:px-5 py-1.5 md:py-1 sm:py-1.5 md:py-2 rounded-lg border border-white/20 backdrop-blur-sm text-base sm:text-lg md:text-xl lg:text-2xl font-mono font-bold tracking-widest">
                {referralCode || 'LOADING'}
              </div>
              <div className="flex gap-1 sm:gap-1.5 md:gap-2">
                <button onClick={handleCopy} className="px-2 sm:px-3 md:px-4 py-0.5 sm:py-1 bg-white text-blue-700 rounded-lg text-[8px] sm:text-[10px] md:text-xs font-medium flex items-center gap-0.5 hover:bg-gray-50 transition">
                  <Copy className="w-5 md:w-4 md:w-3 h-5 md:h-4 md:h-3 sm:w-3.5 sm:h-3.5" /> Copy
                </button>
                <button onClick={handleShare} className="px-2 sm:px-3 md:px-4 py-0.5 sm:py-1 bg-blue-500/30 border border-blue-400/30 text-white rounded-lg text-[8px] sm:text-[10px] md:text-xs font-medium flex items-center gap-0.5 hover:bg-blue-500/40 transition">
                  <Share2 className="w-5 md:w-4 md:w-3 h-5 md:h-4 md:h-3 sm:w-3.5 sm:h-3.5" /> Share
                </button>
              </div>
            </div>
            <div className="mt-1 sm:mt-1.5 md:mt-2 flex justify-center items-center gap-1 text-[7px] sm:text-[8px] md:text-[10px] lg:text-xs text-blue-200 cursor-pointer hover:text-white transition" onClick={handleCopyLink}>
              <Copy className="w-2.5 h-2.5 sm:w-3 sm:h-3 md:w-3.5 md:h-3.5" /> {shareLink}
            </div>
          </div>
        </div>
      </div>

      {/* ── How it works ── */}
      <div className="rounded-xl border border-gray-200 bg-white p-2 sm:p-3 md:p-4">
        <h3 className="text-[9px] sm:text-xs md:text-sm font-semibold text-gray-900 mb-1 sm:mb-1.5 md:mb-2">How it works</h3>
        <ol className="space-y-0.5 sm:space-y-1 text-[7px] sm:text-[8px] md:text-[10px] lg:text-xs text-gray-600">
          <li className="flex gap-1"><span className="font-bold text-blue-600">1.</span> Share your unique referral code or link with friends.</li>
          <li className="flex gap-1"><span className="font-bold text-blue-600">2.</span> They sign up using your link or enter your code during registration.</li>
          <li className="flex gap-1"><span className="font-bold text-blue-600">3.</span> When they get approved as a vendor, you automatically earn points.</li>
        </ol>
      </div>

      {/* ── Referrals List ── */}
      <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
        <div className="flex items-center justify-between px-2 sm:px-3 md:px-4 lg:px-5 py-1.5 md:py-1 sm:py-1.5 md:py-2 bg-gray-50/50 border-b border-gray-100">
          <h3 className="text-[9px] sm:text-xs md:text-sm font-semibold text-gray-900">Referrals</h3>
          <span className="text-[7px] sm:text-[8px] md:text-[10px] lg:text-xs bg-blue-100 text-blue-700 px-2 md:px-1.5 sm:px-2 md:px-2.5 py-0.5 rounded-full">
            {referrals.length}
          </span>
        </div>
        {referrals.length > 0 ? (
          <div className="overflow-x-auto overscroll-x-contain">
            <table className="w-full text-left text-[8px] sm:text-[10px] md:text-xs lg:text-sm">
              <thead className="bg-white border-b border-gray-100 text-gray-500">
                <tr>
                  <th className="px-2 sm:px-3 md:px-4 py-1.5 md:py-1 sm:py-1.5 md:py-2 font-medium">Friend</th>
                  <th className="px-2 sm:px-3 md:px-4 py-1.5 md:py-1 sm:py-1.5 md:py-2 font-medium">Date</th>
                  <th className="px-2 sm:px-3 md:px-4 py-1.5 md:py-1 sm:py-1.5 md:py-2 font-medium">Status</th>
                  <th className="px-2 sm:px-3 md:px-4 py-1.5 md:py-1 sm:py-1.5 md:py-2 font-medium">Reward</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {referrals.map((ref, i) => (
                  <tr key={i} className="hover:bg-gray-50/50 transition">
                    <td className="px-2 sm:px-3 md:px-4 py-1.5 md:py-1 sm:py-1.5 md:py-2 font-medium text-gray-900 truncate max-w-[60px] sm:max-w-[80px] md:max-w-[100px] lg:max-w-[140px]">
                      {ref.refereeId?.name || 'Unknown'}
                    </td>
                    <td className="px-2 sm:px-3 md:px-4 py-1.5 md:py-1 sm:py-1.5 md:py-2 text-gray-500">
                      {new Date(ref.registeredAt || ref.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-2 sm:px-3 md:px-4 py-1.5 md:py-1 sm:py-1.5 md:py-2">
                      <span className={`inline-flex px-1.5 sm:px-2 md:px-2.5 py-0.5 rounded-full text-[7px] sm:text-[8px] md:text-[10px] lg:text-xs font-semibold capitalize
                        ${ref.status === 'rewarded' ? 'bg-green-100 text-green-800' :
                          ref.status === 'registered' ? 'bg-blue-100 text-blue-800' :
                          'bg-amber-100 text-amber-800'}`}
                      >
                        {ref.status.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="px-2 sm:px-3 md:px-4 py-1.5 md:py-1 sm:py-1.5 md:py-2">
                      {ref.referrerReward?.issued ? (
                        <span className="text-green-600 font-medium flex items-center gap-0.5 text-[8px] sm:text-[10px] md:text-xs">
                          <ArrowUpRight className="w-5 md:w-4 md:w-3 h-5 md:h-4 md:h-3 sm:w-3.5 sm:h-3.5" /> {ref.referrerReward?.amount} pts
                        </span>
                      ) : (
                        <span className="text-gray-400 text-[7px] sm:text-[8px] md:text-[10px]">Pending</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-6 sm:p-8 md:p-10 lg:p-12 text-center text-gray-400">
            <Users className="h-6 w-6 sm:h-8 sm:w-8 md:h-10 md:w-10 lg:h-12 lg:w-12 text-gray-300 mx-auto mb-0.5 sm:mb-1 md:mb-2" />
            <p className="text-[8px] sm:text-[10px] md:text-xs lg:text-sm font-medium text-gray-600">No referrals yet</p>
            <p className="text-[7px] sm:text-[8px] md:text-[10px] lg:text-xs text-gray-400">Share your code to get started!</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ReferralsDashboard;