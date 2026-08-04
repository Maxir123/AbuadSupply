import React, { useEffect, useState } from 'react';
import Header from '@/components/layout/Header';
import ProfileSideBar from '@/components/user/layout/ProfileSideBar';
import withUserAuth from '@/lib/withUserAuth';
import { useDispatch } from 'react-redux';
import { fetchCategories } from '@/redux/slices/categorySlice';
import Head from 'next/head';
import axios from '@/utils/axiosInstance';
import { MdGavel } from 'react-icons/md';
import Link from 'next/link';

const API_URL = process.env.NEXT_PUBLIC_SERVER_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

const formatNaira = (amount) =>
  new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', minimumFractionDigits: 2 }).format(Number(amount || 0));

const statusColors = {
  open: 'bg-orange-100 text-orange-800',
  vendor_response_pending: 'bg-yellow-100 text-yellow-800',
  under_review: 'bg-blue-100 text-blue-800',
  resolved_customer: 'bg-green-100 text-green-800',
  resolved_vendor: 'bg-amber-100 text-amber-800',
  escalated: 'bg-red-100 text-red-800',
  closed: 'bg-gray-100 text-gray-800'
};

const DisputesContent = () => {
  const [disputes, setDisputes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDisputes = async () => {
      try {
        setLoading(true);
        const res = await axios.get(`/api/disputes/my`, { withCredentials: true });
        setDisputes(res.data.disputes || []);
      } catch (error) {
        console.error('Failed to load disputes', error);
      } finally {
        setLoading(false);
      }
    };
    fetchDisputes();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 sm:h-12 sm:w-12 border-t-2 border-b-2 border-blue-500" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-4 sm:space-y-6 py-1.5 md:py-1 sm:py-2">
      <div>
        <h1 className="text-lg sm:text-2xl font-bold text-gray-900">My Disputes</h1>
        <p className="text-gray-500 text-sm md:text-xs sm:text-sm mt-0.5 sm:mt-1">Manage your active and past dispute cases</p>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        {disputes.length === 0 ? (
          <div className="text-center py-12 sm:py-16 text-gray-400">
            <MdGavel className="text-4xl sm:text-5xl mx-auto mb-2 sm:mb-3" />
            <p className="font-medium text-gray-900 text-sm sm:text-base">No active disputes.</p>
            <p className="text-sm md:text-xs sm:text-sm mt-1 mb-3 sm:mb-4">If you have an issue with an order, you can open a dispute from the order details page.</p>
            <Link 
              href="/user/orders"
              className="inline-block px-3 sm:px-4 py-1.5 md:py-1.5 sm:py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm md:text-xs sm:text-sm font-medium"
            >
              View My Orders
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto overscroll-x-contain">
            <table className="w-full text-left border-collapse min-w-[600px]">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="px-3 sm:px-6 py-2 sm:py-4 text-[10px] sm:text-xs font-semibold text-gray-500 uppercase tracking-wider">Date</th>
                  <th className="px-3 sm:px-6 py-2 sm:py-4 text-[10px] sm:text-xs font-semibold text-gray-500 uppercase tracking-wider">Order ID</th>
                  <th className="px-3 sm:px-6 py-2 sm:py-4 text-[10px] sm:text-xs font-semibold text-gray-500 uppercase tracking-wider">Reason</th>
                  <th className="px-3 sm:px-6 py-2 sm:py-4 text-[10px] sm:text-xs font-semibold text-gray-500 uppercase tracking-wider">Claim Amt</th>
                  <th className="px-3 sm:px-6 py-2 sm:py-4 text-[10px] sm:text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {disputes.map((req) => (
                  <tr key={req._id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-3 sm:px-6 py-2 sm:py-4 whitespace-nowrap text-[10px] sm:text-sm text-gray-600">
                      {new Date(req.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-3 sm:px-6 py-2 sm:py-4 whitespace-nowrap text-[10px] sm:text-sm text-gray-900 font-medium">
                      #{req.orderId?._id?.substring(0, 8) || 'N/A'}
                    </td>
                    <td className="px-3 sm:px-6 py-2 sm:py-4 whitespace-nowrap text-[10px] sm:text-sm text-gray-600 capitalize">
                      {req.reason.replace(/_/g, ' ')}
                    </td>
                    <td className="px-3 sm:px-6 py-2 sm:py-4 whitespace-nowrap text-[10px] sm:text-sm text-gray-900 font-medium">
                      {req.claimAmount ? formatNaira(req.claimAmount) : '-'}
                    </td>
                    <td className="px-3 sm:px-6 py-2 sm:py-4 whitespace-nowrap text-[10px] sm:text-sm">
                      <span className={`px-1.5 sm:px-2.5 py-0.5 sm:py-1 inline-flex text-[9px] sm:text-xs leading-5 font-semibold rounded-full capitalize ${statusColors[req.status] || 'bg-gray-100 text-gray-800'}`}>
                        {req.status.replace(/_/g, ' ')}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

const DisputesPage = () => {
  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(fetchCategories());
  }, [dispatch]);

  return (
     <div className="flex flex-col h-dvh bg-gray-50">
      <Head>
        <title>Disputes | AbuadSupply</title>
      </Head>
      <Header />
      <div className="flex flex-1 min-h-0 overflow-hidden">

        {/* Sidebar – hidden on mobile, visible on md+ */}
        <div className="hidden md:block w-[100px] lg:w-[280px] bg-white shrink-0 border-r border-gray-200">
          <ProfileSideBar active={8} />
        </div>
        <div className="flex-1 min-h-0 overscroll-contain overflow-y-auto px-2 sm:px-4 py-2 sm:py-6 md:py-8" style={{ WebkitOverflowScrolling: 'touch' }}>
          <DisputesContent />
        </div>
      </div>
    </div>
  );
};

export default withUserAuth(DisputesPage);