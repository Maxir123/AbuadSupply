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
        const res = await axios.get(`${API_URL}/api/referrals/my`, { withCredentials: true });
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
      <div className="flex justify-center items-center h-40">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <div className="w-full space-y-2 px-0.5 sm:px-2 py-1">
      {/* ── Header ── */}
      <div className="flex items-center gap-1">
        <Users className="h-4 w-4 text-blue-600" />
        <h2 className="text-xs font-bold text-gray-900">Refer & Earn</h2>
        <span className="text-[8px] text-gray-400 ml-auto">{referrals.length} refs</span>
      </div>

      {/* ── Stats row – ultra compact ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1">
        {[
          { label: 'Referred', value: stats.total || 0 },
          { label: 'Vendors', value: stats.vendorConversions || 0 },
          { label: 'Points', value: stats.pointsBalance || 0, highlight: true },
          { label: 'Earned', value: stats.totalPointsEarned || 0 },
        ].map((s) => (
          <div
            key={s.label}
            className={`rounded-lg border p-1.5 text-center ${s.highlight ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white border-gray-200 text-gray-900'}`}
          >
            <p className={`text-sm font-bold ${s.highlight ? 'text-white' : 'text-gray-900'}`}>{s.value}</p>
            <p className={`text-[7px] font-medium ${s.highlight ? 'text-blue-100' : 'text-gray-500'}`}>{s.label}</p>
          </div>
        ))}
      </div>

      {/* ── Referral Code Card – compressed ── */}
      <div className="rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 text-white shadow-md overflow-hidden relative">
        <div className="absolute inset-0 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:12px_12px] opacity-10" />
        <div className="relative z-10 p-3">
          <div className="text-center">
            <h3 className="text-[9px] font-semibold tracking-tight">Your Code</h3>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-1.5 mt-1">
              <div className="bg-white/10 px-3 py-1 rounded-lg border border-white/20 backdrop-blur-sm text-base font-mono font-bold tracking-widest">
                {referralCode || 'LOADING'}
              </div>
              <div className="flex gap-1">
                <button onClick={handleCopy} className="px-2 py-0.5 bg-white text-blue-700 rounded-lg text-[8px] font-medium flex items-center gap-0.5 hover:bg-gray-50">
                  <Copy className="w-3 h-3" /> Copy
                </button>
                <button onClick={handleShare} className="px-2 py-0.5 bg-blue-500/30 border border-blue-400/30 text-white rounded-lg text-[8px] font-medium flex items-center gap-0.5 hover:bg-blue-500/40">
                  <Share2 className="w-3 h-3" /> Share
                </button>
              </div>
            </div>
            <div className="mt-1 flex justify-center items-center gap-1 text-[7px] text-blue-200 cursor-pointer" onClick={handleCopyLink}>
              <Copy className="w-2.5 h-2.5" /> {shareLink}
            </div>
          </div>
        </div>
      </div>

      {/* ── How it works – tiny ── */}
      <div className="rounded-xl border border-gray-200 bg-white p-2">
        <h3 className="text-[9px] font-semibold text-gray-900 mb-1">How it works</h3>
        <ol className="space-y-0.5 text-[7px] text-gray-600">
          <li className="flex gap-1"><span className="font-bold text-blue-600">1.</span> Share your code</li>
          <li className="flex gap-1"><span className="font-bold text-blue-600">2.</span> Friend signs up</li>
          <li className="flex gap-1"><span className="font-bold text-blue-600">3.</span> They become vendor → you earn points</li>
        </ol>
      </div>

      {/* ── Referrals List – super compressed ── */}
      <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
        <div className="flex items-center justify-between px-2 py-1 bg-gray-50/50 border-b border-gray-100">
          <h3 className="text-[9px] font-semibold text-gray-900">Referrals</h3>
          <span className="text-[7px] bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded-full">{referrals.length}</span>
        </div>
        {referrals.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[8px]">
              <thead className="bg-white border-b border-gray-100 text-gray-500">
                <tr>
                  <th className="px-2 py-1 font-medium">Friend</th>
                  <th className="px-2 py-1 font-medium">Date</th>
                  <th className="px-2 py-1 font-medium">Status</th>
                  <th className="px-2 py-1 font-medium">Reward</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {referrals.map((ref, i) => (
                  <tr key={i} className="hover:bg-gray-50/50">
                    <td className="px-2 py-1 font-medium text-gray-900 truncate max-w-[60px]">{ref.refereeId?.name || 'Unknown'}</td>
                    <td className="px-2 py-1 text-gray-500">{new Date(ref.registeredAt || ref.createdAt).toLocaleDateString()}</td>
                    <td className="px-2 py-1">
                      <span className={`inline-flex px-1.5 py-0.5 rounded-full text-[7px] font-semibold capitalize
                        ${ref.status === 'rewarded' ? 'bg-green-100 text-green-800' :
                          ref.status === 'registered' ? 'bg-blue-100 text-blue-800' :
                          'bg-amber-100 text-amber-800'}`}
                      >
                        {ref.status.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="px-2 py-1">
                      {ref.referrerReward?.issued ? (
                        <span className="text-green-600 font-medium flex items-center gap-0.5 text-[8px]">
                          <ArrowUpRight className="w-3 h-3" /> {ref.referrerReward?.amount} pts
                        </span>
                      ) : (
                        <span className="text-gray-400 text-[7px]">Pending</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-6 text-center text-gray-400">
            <Users className="h-6 w-6 text-gray-300 mx-auto mb-0.5" />
            <p className="text-[8px] font-medium text-gray-600">No referrals yet</p>
            <p className="text-[7px]">Share your code!</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ReferralsDashboard;