import React, { useEffect, useState } from 'react';
import axiosInstance from '@/utils/axiosInstance';
import { toast } from 'react-toastify';
import { HiOutlineReceiptRefund } from 'react-icons/hi';
import DashboardHeader from "@/components/vendor/layout/DashboardHeader";
import DashboardSideBar from "@/components/vendor/layout/DashboardSideBar";
import withVendorAuth from "@/lib/withVendorAuth";
import Head from 'next/head';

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
  const [rejectingId, setRejectingId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const fetchReturns = async () => {
    try {
      setLoading(true);
      const res = await axiosInstance.get(`/api/returns/my`);
      setReturns(res.data.returns || []);
    } catch (error) {
      toast.error('Failed to load returns');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReturns();
  }, []);

  const handleRespond = async (id, decision, response = '') => {
    try {
      await axiosInstance.put(`/api/returns/${id}/vendor-respond`, {
        decision,
        vendorResponse: response
      });
      toast.success(`Return ${decision}d successfully`);
      setRejectingId(null);
      setRejectReason('');
      fetchReturns();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update return');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-6 w-6 sm:h-8 sm:w-8 border-2 border-blue-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="p-1 sm:p-2 md:p-4 max-w-6xl mx-auto w-full">
      <div className="mb-2 sm:mb-4">
        <h1 className="text-sm sm:text-lg font-bold text-gray-900 flex items-center gap-1.5">
          <HiOutlineReceiptRefund className="text-blue-600 text-base sm:text-xl" /> Return Requests
        </h1>
        <p className="text-[9px] sm:text-xs text-gray-500 mt-0.5">Manage customer returns & refunds</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {returns.length === 0 ? (
          <div className="text-center py-8 sm:py-12 text-gray-500">
            <HiOutlineReceiptRefund className="text-3xl sm:text-4xl mx-auto mb-2 text-gray-300" />
            <p className="text-xs sm:text-sm">No return requests found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[600px]">
              <thead>
                <tr className="bg-gray-50 text-gray-500 text-[8px] sm:text-[10px] uppercase tracking-wider border-b border-gray-100">
                  <th className="px-1.5 sm:px-4 py-1.5 sm:py-2 font-medium">Order ID</th>
                  <th className="px-1.5 sm:px-4 py-1.5 sm:py-2 font-medium">Date</th>
                  <th className="px-1.5 sm:px-4 py-1.5 sm:py-2 font-medium">Reason</th>
                  <th className="px-1.5 sm:px-4 py-1.5 sm:py-2 font-medium">Refund Amt</th>
                  <th className="px-1.5 sm:px-4 py-1.5 sm:py-2 font-medium">Status</th>
                  <th className="px-1.5 sm:px-4 py-1.5 sm:py-2 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {returns.map((req) => (
                  <React.Fragment key={req._id}>
                    <tr className="hover:bg-gray-50 transition-colors">
                      <td className="px-1.5 sm:px-4 py-1.5 sm:py-2 text-[9px] sm:text-sm font-medium text-blue-600">
                        #{req.orderId?._id?.substring(0, 6) || 'N/A'}
                      </td>
                      <td className="px-1.5 sm:px-4 py-1.5 sm:py-2 text-[9px] sm:text-sm text-gray-600">
                        {new Date(req.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-1.5 sm:px-4 py-1.5 sm:py-2 text-[9px] sm:text-sm text-gray-600 capitalize truncate max-w-[80px] sm:max-w-none">
                        {req.reason.replace(/_/g, ' ')}
                      </td>
                      <td className="px-1.5 sm:px-4 py-1.5 sm:py-2 text-[9px] sm:text-sm text-gray-900 font-medium">
                        {formatNaira(req.refundAmount)}
                      </td>
                      <td className="px-1.5 sm:px-4 py-1.5 sm:py-2 text-[9px] sm:text-sm">
                        <span className={`px-1 py-0.5 inline-flex text-[7px] sm:text-[10px] leading-4 font-semibold rounded-full capitalize ${statusColors[req.status] || 'bg-gray-100 text-gray-800'}`}>
                          {req.status.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="px-1.5 sm:px-4 py-1.5 sm:py-2 text-[9px] sm:text-sm space-x-1">
                        {req.status === 'pending' || req.status === 'vendor_review' ? (
                          <>
                            <button 
                              onClick={() => handleRespond(req._id, 'approve')}
                              className="px-1.5 sm:px-2.5 py-0.5 bg-green-50 text-green-600 hover:bg-green-100 rounded font-medium text-[8px] sm:text-xs transition"
                            >
                              Approve
                            </button>
                            <button 
                              onClick={() => setRejectingId(rejectingId === req._id ? null : req._id)}
                              className="px-1.5 sm:px-2.5 py-0.5 bg-red-50 text-red-600 hover:bg-red-100 rounded font-medium text-[8px] sm:text-xs transition"
                            >
                              Reject
                            </button>
                          </>
                        ) : (
                          <span className="text-gray-400 text-[8px] sm:text-xs">Resolved</span>
                        )}
                      </td>
                    </tr>
                    {rejectingId === req._id && (
                      <tr className="bg-red-50">
                        <td colSpan="6" className="px-1.5 sm:px-4 py-2">
                          <div className="flex flex-wrap gap-1 items-center max-w-xl">
                            <input 
                              type="text" 
                              placeholder="Reason (required)"
                              value={rejectReason}
                              onChange={(e) => setRejectReason(e.target.value)}
                              className="flex-1 p-1.5 sm:p-2 border border-red-200 rounded text-[9px] sm:text-sm focus:outline-none focus:ring-1 focus:ring-red-500 min-w-[120px]"
                            />
                            <button 
                              onClick={() => handleRespond(req._id, 'reject', rejectReason)}
                              disabled={!rejectReason.trim()}
                              className="px-2 sm:px-3 py-1 bg-red-600 text-white rounded text-[9px] sm:text-xs font-medium hover:bg-red-700 disabled:opacity-50"
                            >
                              Confirm
                            </button>
                            <button 
                              onClick={() => setRejectingId(null)}
                              className="px-2 sm:px-3 py-1 bg-gray-200 text-gray-700 rounded text-[9px] sm:text-xs font-medium hover:bg-gray-300"
                            >
                              Cancel
                            </button>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

const VendorReturns = () => {
  return (
     <div className="flex flex-col h-screen bg-gray-50">
      <Head>
        <title>Returns | Vendor Dashboard</title>
      </Head>
      <div className="flex-shrink-0">
        <DashboardHeader active={12} /></div>
      <div className="flex flex-1 min-h-0 overflow-hidden">

        {/* Sidebar – hidden on mobile, visible on md+ */}
        <div className="hidden md:flex flex-shrink-0">
          <DashboardSideBar active={12} />
        </div>
         <div className="flex-1 overflow-y-auto overflow-x-hidden">
          <div className="px-3 sm:px-4 py-4 sm:py-6 md:py-8">

          <ReturnsContent />
          
          </div>
        </div>
      </div>
    </div>
  );
};

export default withVendorAuth(VendorReturns);