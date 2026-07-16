import React, { useEffect, useState } from 'react';
import Header from '@/components/layout/Header';
import ProfileSideBar from '@/components/user/layout/ProfileSideBar';
import withUserAuth from '@/lib/withUserAuth';
import { useDispatch } from 'react-redux';
import { fetchCategories } from '@/redux/slices/categorySlice';
import Head from 'next/head';
import axios from '@/utils/axiosInstance';
import { FiRefreshCcw, FiSearch, FiAlertCircle } from 'react-icons/fi';
import Link from 'next/link';

const API_URL = process.env.NEXT_PUBLIC_SERVER_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

const formatNaira = (amount) =>
  new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', minimumFractionDigits: 2 }).format(Number(amount || 0));

const statusColors = {
  pending: 'bg-yellow-100 text-yellow-800',
  vendor_review: 'bg-blue-100 text-blue-800',
  approved: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-800',
  refunded: 'bg-teal-100 text-teal-800',
  completed: 'bg-gray-100 text-gray-800'
};

const ReturnsContent = () => {
  const [returns, setReturns] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReturns = async () => {
      try {
        setLoading(true);
        const res = await axios.get(`${API_URL}/api/returns/my`, { withCredentials: true });
        setReturns(res.data.returns || []);
      } catch (error) {
        console.error('Failed to load returns', error);
      } finally {
        setLoading(false);
      }
    };
    fetchReturns();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 sm:h-12 sm:w-12 border-t-2 border-b-2 border-blue-500" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-4 sm:space-y-6 py-1 sm:py-2">
      <div>
        <h1 className="text-lg sm:text-2xl font-bold text-gray-900">My Returns</h1>
        <p className="text-gray-500 text-xs sm:text-sm mt-0.5 sm:mt-1">Track your return and refund requests</p>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        {returns.length === 0 ? (
          <div className="text-center py-12 sm:py-16 text-gray-400">
            <FiRefreshCcw className="text-4xl sm:text-5xl mx-auto mb-2 sm:mb-3" />
            <p className="font-medium text-gray-900 text-sm sm:text-base">No return requests yet.</p>
            <p className="text-xs sm:text-sm mt-1 mb-3 sm:mb-4">Returns can be initiated from your order details.</p>
            <Link 
              href="/user/orders"
              className="inline-block px-3 sm:px-4 py-1.5 sm:py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-xs sm:text-sm font-medium"
            >
              View My Orders
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[600px]">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="px-3 sm:px-6 py-2 sm:py-4 text-[10px] sm:text-xs font-semibold text-gray-500 uppercase tracking-wider">Date</th>
                  <th className="px-3 sm:px-6 py-2 sm:py-4 text-[10px] sm:text-xs font-semibold text-gray-500 uppercase tracking-wider">Order ID</th>
                  <th className="px-3 sm:px-6 py-2 sm:py-4 text-[10px] sm:text-xs font-semibold text-gray-500 uppercase tracking-wider">Reason</th>
                  <th className="px-3 sm:px-6 py-2 sm:py-4 text-[10px] sm:text-xs font-semibold text-gray-500 uppercase tracking-wider">Refund Amt</th>
                  <th className="px-3 sm:px-6 py-2 sm:py-4 text-[10px] sm:text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {returns.map((req) => (
                  <tr key={req._id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-3 sm:px-6 py-2 sm:py-4 whitespace-nowrap text-[10px] sm:text-sm text-gray-600">
                      {new Date(req.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-3 sm:px-6 py-2 sm:py-4 whitespace-nowrap text-[10px] sm:text-sm text-gray-900 font-medium">
                      #{req.orderId?._id?.substring(0, 8) || 'N/A'}
                    </td>
                    <td className="px-3 sm:px-6 py-2 sm:py-4 whitespace-nowrap text-[10px] sm:text-sm text-gray-600 capitalize">
                      {req.reason.replace('_', ' ')}
                    </td>
                    <td className="px-3 sm:px-6 py-2 sm:py-4 whitespace-nowrap text-[10px] sm:text-sm text-gray-900 font-medium">
                      {formatNaira(req.refundAmount)}
                    </td>
                    <td className="px-3 sm:px-6 py-2 sm:py-4 whitespace-nowrap text-[10px] sm:text-sm">
                      <span className={`px-1.5 sm:px-2.5 py-0.5 sm:py-1 inline-flex text-[9px] sm:text-xs leading-5 font-semibold rounded-full capitalize ${statusColors[req.status] || 'bg-gray-100 text-gray-800'}`}>
                        {req.status.replace('_', ' ')}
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

const ReturnsPage = () => {
  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(fetchCategories());
  }, [dispatch]);

  return (
     <div className="flex flex-col h-screen bg-gray-50">
      <Head>
        <title>Returns | AbuadSupply</title>
      </Head>
      <Header />
      <div className="flex flex-1 min-h-0 overflow-hidden">

        {/* Sidebar – hidden on mobile, visible on md+ */}
        <div className="hidden md:block w-[100px] lg:w-[280px] bg-white shrink-0 border-r border-gray-200">
          <ProfileSideBar active={7} />
        </div>
        <div className="flex-1 overflow-y-auto px-2 sm:px-4 py-2 sm:py-6 md:py-8">
          <ReturnsContent />
        </div>
      </div>
    </div>
  );
};

export default withUserAuth(ReturnsPage);