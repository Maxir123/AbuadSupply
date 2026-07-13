import React, { useEffect, useState } from 'react';
import axios from '@/utils/axiosInstance';
import { toast } from 'react-toastify';
import { Users, Copy, Share2, ArrowUpRight, Star } from 'lucide-react';

const API_URL = process.env.NEXT_PUBLIC_SERVER_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

const ReferralsDashboard = () => {
  const [data, setData]     = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReferralData = async () => {
      try {
        setLoading(true);
        const res = await axios.get(`${API_URL}/api/referrals/my`, { withCredentials: true });
        setData(res.data);
      } catch (err) {
        console.error(err);
        toast.error(err.response?.data?.message || err.message || 'Failed to load referral data');
      } finally {
        setLoading(false);
      }
    };
    fetchReferralData();
  }, []);

  const referralCode  = data?.referralCode || '';
  const referrals     = data?.referrals || [];
  const stats         = data?.stats || {};
  const shareLink     = `${typeof window !== 'undefined' ? window.location.origin : ''}/user/register?ref=${referralCode}`;

  const handleCopy = () => {
    if (!referralCode) return;
    navigator.clipboard.writeText(referralCode);
    toast.success('Referral code copied!');
  };

  const handleCopyLink = () => {
    if (!referralCode) return;
    navigator.clipboard.writeText(shareLink);
    toast.success('Referral link copied!');
  };

  const handleShare = () => {
    if (!referralCode) return;
    if (navigator.share) {
      navigator.share({
        title: 'Join AbuadSupply',
        text: 'Sign up using my referral code and we both get rewarded when you become a vendor!',
        url: shareLink,
      }).catch(console.error);
    } else {
      handleCopyLink();
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      {/* Title */}
      <div className="space-y-1">
        <h2 className="text-2xl font-bold tracking-tight text-zinc-900 flex items-center gap-2">
          <Users className="text-blue-500 w-6 h-6" /> Refer &amp; Earn
        </h2>
        <p className="text-sm text-zinc-500">
          Invite friends to AbuadSupply. When they become a verified vendor, you earn points automatically.
        </p>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Referred', value: stats.total || 0, icon: '👥' },
          { label: 'Became Vendor', value: stats.vendorConversions || 0, icon: '🏪' },
          { label: 'Points Balance', value: stats.pointsBalance || 0, icon: '⭐', highlight: true },
          { label: 'Total Earned', value: stats.totalPointsEarned || 0, icon: '🎁' },
        ].map((s) => (
          <div
            key={s.label}
            className={`rounded-xl border p-4 ${s.highlight ? 'bg-gradient-to-br from-blue-600 to-indigo-600 border-transparent text-white' : 'bg-white border-zinc-200 text-zinc-900'}`}
          >
            <div className="text-2xl mb-1">{s.icon}</div>
            <p className={`text-3xl font-bold`}>{s.value}</p>
            <p className={`text-xs font-medium mt-0.5 ${s.highlight ? 'text-blue-100' : 'text-zinc-500'}`}>{s.label}</p>
          </div>
        ))}
      </div>

      {/* Referral Code Card */}
      <div className="rounded-xl border border-transparent bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 text-white shadow-lg overflow-hidden relative">
        <div className="absolute inset-0 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px] opacity-10" />
        <div className="p-6 md:p-8 relative z-10">
          <div className="max-w-2xl mx-auto text-center">
            <h3 className="text-xl font-semibold tracking-tight mb-1">Your Referral Code</h3>
            <p className="text-blue-100 text-sm mb-6">
              Share this code. When the person you refer becomes a vendor, you automatically earn points.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <div className="bg-white/10 px-6 py-3 rounded-xl border border-white/20 backdrop-blur-md text-2xl font-mono tracking-widest font-bold shadow-inner">
                {referralCode || 'LOADING...'}
              </div>
              <div className="flex gap-2">
                <button
                  id="referral-copy-code"
                  onClick={handleCopy}
                  className="px-4 py-3 bg-white text-blue-700 rounded-xl hover:bg-zinc-50 transition-colors font-medium flex items-center gap-2 shadow-sm text-sm"
                >
                  <Copy className="w-4 h-4" /> Copy Code
                </button>
                <button
                  id="referral-share"
                  onClick={handleShare}
                  className="px-4 py-3 bg-blue-500/30 border border-blue-400/30 text-white rounded-xl hover:bg-blue-500/40 transition-colors font-medium flex items-center gap-2 backdrop-blur-sm text-sm"
                >
                  <Share2 className="w-4 h-4" /> Share Link
                </button>
              </div>
            </div>

            {/* Link preview */}
            <div
              className="mt-4 flex items-center justify-center gap-2 cursor-pointer text-blue-200 hover:text-white transition-colors text-xs font-mono"
              onClick={handleCopyLink}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && handleCopyLink()}
            >
              <Copy className="w-3 h-3" />
              {shareLink}
            </div>
          </div>
        </div>
      </div>

      {/* How it works */}
      <div className="rounded-xl border border-zinc-200 bg-white p-6">
        <h3 className="font-semibold text-zinc-900 mb-4">How it works</h3>
        <ol className="space-y-3">
          {[
            { step: 1, text: 'Share your unique referral code or link with friends.' },
            { step: 2, text: 'They sign up using your link (or enter your code during registration).' },
            { step: 3, text: 'When they get approved as a vendor on AbuadSupply, you earn points automatically.' },
            { step: 4, text: 'Points accumulate in your balance and can be redeemed for rewards.' },
          ].map((item) => (
            <li key={item.step} className="flex gap-3 text-sm text-zinc-600">
              <span className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-xs font-bold">
                {item.step}
              </span>
              {item.text}
            </li>
          ))}
        </ol>
      </div>

      {/* Referrals List */}
      <div className="rounded-xl border border-zinc-200 bg-white text-zinc-950 shadow-sm overflow-hidden">
        <div className="border-b border-zinc-200 bg-zinc-50/50 px-6 py-4 flex items-center justify-between">
          <h3 className="font-semibold text-zinc-900">Your Referrals</h3>
          <span className="inline-flex items-center justify-center bg-blue-100 text-blue-700 text-xs font-bold px-2.5 py-0.5 rounded-full">
            {referrals.length}
          </span>
        </div>

        {referrals.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-white border-b border-zinc-200 text-zinc-500">
                <tr>
                  <th className="px-6 py-3.5 font-medium">Friend</th>
                  <th className="px-6 py-3.5 font-medium">Date Joined</th>
                  <th className="px-6 py-3.5 font-medium">Status</th>
                  <th className="px-6 py-3.5 font-medium">Reward</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {referrals.map((ref, i) => (
                  <tr key={i} className="hover:bg-zinc-50/50 transition-colors">
                    <td className="px-6 py-4 font-medium text-zinc-900">
                      {ref.refereeId?.name || 'Unknown User'}
                    </td>
                    <td className="px-6 py-4 text-zinc-500">
                      {new Date(ref.registeredAt || ref.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize
                          ${ref.status === 'rewarded'    ? 'bg-green-100 text-green-800' :
                            ref.status === 'registered'  ? 'bg-blue-100 text-blue-800' :
                            'bg-amber-100 text-amber-800'}`}
                      >
                        {ref.status.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {ref.referrerReward?.issued ? (
                        <span className="text-green-600 font-medium flex items-center gap-1">
                          <ArrowUpRight className="w-4 h-4" />
                          {ref.referrerReward?.amount} pts
                        </span>
                      ) : (
                        <span className="text-zinc-400 text-sm">Pending vendor approval</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-12 text-center text-zinc-500 flex flex-col items-center">
            <div className="w-16 h-16 bg-zinc-50 rounded-full flex items-center justify-center mb-4 border border-zinc-100">
              <Users className="w-8 h-8 text-zinc-300" />
            </div>
            <p className="font-medium text-zinc-900">You haven&apos;t referred anyone yet.</p>
            <p className="text-sm mt-1">Share your code above to get started!</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ReferralsDashboard;
