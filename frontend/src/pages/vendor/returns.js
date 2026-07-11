import React, { useEffect, useState } from 'react';
import axios from 'axios';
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
      const res = await axios.get(`${API_URL}/api/returns/my`, { withCredentials: true });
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
      await axios.put(`${API_URL}/api/returns/${id}/vendor-respond`, {
        decision,
        vendorResponse: response
      }, { withCredentials: true });
      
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
      <div className="flex items-center justify-center h-full min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500" />
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto w-full">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <HiOutlineReceiptRefund className="text-blue-600" /> Return Requests
        </h1>
        <p className="text-gray-500 text-sm mt-1">Manage customer returns and refunds</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {returns.length === 0 ? (
          <div className="text-center py-16 text-gray-500">
            <HiOutlineReceiptRefund className="text-4xl mx-auto mb-3 text-gray-300" />
            <p>No return requests found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider border-b border-gray-100">
                  <th className="px-6 py-4 font-medium">Order ID</th>
                  <th className="px-6 py-4 font-medium">Date</th>
                  <th className="px-6 py-4 font-medium">Reason</th>
                  <th className="px-6 py-4 font-medium">Refund Amt</th>
                  <th className="px-6 py-4 font-medium">Status</th>
                  <th className="px-6 py-4 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {returns.map((req) => (
                  <React.Fragment key={req._id}>
                    <tr className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 text-sm font-medium text-blue-600">
                        #{req.orderId?._id?.substring(0, 8) || 'N/A'}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {new Date(req.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600 capitalize">
                        {req.reason.replace(/_/g, ' ')}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900 font-medium">
                        {formatNaira(req.refundAmount)}
                      </td>
                      <td className="px-6 py-4 text-sm">
                        <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full capitalize ${statusColors[req.status] || 'bg-gray-100 text-gray-800'}`}>
                          {req.status.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm space-x-2">
                        {req.status === 'pending' || req.status === 'vendor_review' ? (
                          <>
                            <button 
                              onClick={() => handleRespond(req._id, 'approve')}
                              className="px-3 py-1 bg-green-50 text-green-600 hover:bg-green-100 rounded font-medium transition-colors"
                            >
                              Approve
                            </button>
                            <button 
                              onClick={() => setRejectingId(rejectingId === req._id ? null : req._id)}
                              className="px-3 py-1 bg-red-50 text-red-600 hover:bg-red-100 rounded font-medium transition-colors"
                            >
                              Reject
                            </button>
                          </>
                        ) : (
                          <span className="text-gray-400">Resolved</span>
                        )}
                      </td>
                    </tr>
                    {rejectingId === req._id && (
                      <tr className="bg-red-50">
                        <td colSpan="6" className="px-6 py-4">
                          <div className="flex gap-2 items-center max-w-xl">
                            <input 
                              type="text" 
                              placeholder="Reason for rejection (required)"
                              value={rejectReason}
                              onChange={(e) => setRejectReason(e.target.value)}
                              className="flex-1 p-2 border border-red-200 rounded text-sm focus:outline-none focus:ring-1 focus:ring-red-500"
                            />
                            <button 
                              onClick={() => handleRespond(req._id, 'reject', rejectReason)}
                              disabled={!rejectReason.trim()}
                              className="px-4 py-2 bg-red-600 text-white rounded text-sm font-medium hover:bg-red-700 disabled:opacity-50"
                            >
                              Confirm Reject
                            </button>
                            <button 
                              onClick={() => setRejectingId(null)}
                              className="px-4 py-2 bg-gray-200 text-gray-700 rounded text-sm font-medium hover:bg-gray-300"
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
    <div className="flex flex-col h-screen">
      <Head>
        <title>Returns | Vendor Dashboard</title>
      </Head>
      <DashboardHeader />
      <div className="flex flex-1 overflow-hidden bg-gray-100">
        <div className="hidden 800px:block">
          <DashboardSideBar active={12} /> 
        </div>
        <div className="flex-1 overflow-y-auto">
          <ReturnsContent />
        </div>
      </div>
    </div>
  );
};

export default withVendorAuth(VendorReturns);
