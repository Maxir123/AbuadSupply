import React, { useEffect, useState } from 'react';
import axiosInstance from '@/utils/axiosInstance';
import { toast } from 'react-toastify';
import { MdGavel } from 'react-icons/md';
import DashboardHeader from "@/components/vendor/layout/DashboardHeader";
import DashboardSideBar from "@/components/vendor/layout/DashboardSideBar";
import withVendorAuth from "@/lib/withVendorAuth";
import Head from 'next/head';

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
  const [respondingId, setRespondingId] = useState(null);
  const [responseText, setResponseText] = useState('');

  const fetchDisputes = async () => {
    try {
      setLoading(true);
      const res = await axiosInstance.get(`/api/disputes/vendor`);
      setDisputes(res.data.disputes || []);
    } catch (error) {
      toast.error('Failed to load disputes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDisputes();
  }, []);

  const handleRespond = async (id) => {
    try {
      await axiosInstance.put(`/api/disputes/${id}/vendor-respond`, {
        vendorResponse: responseText
      });
      
      toast.success('Response submitted successfully');
      setRespondingId(null);
      setResponseText('');
      fetchDisputes();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to submit response');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 sm:h-12 sm:w-12 border-t-2 border-b-2 border-blue-500" />
      </div>
    );
  }

  return (
    <div className="p-3 sm:p-4 md:p-8 max-w-6xl mx-auto w-full">
      {/* ── Header – compact ── */}
      <div className="mb-4 sm:mb-6 md:mb-8">
        <h1 className="text-lg sm:text-xl md:text-2xl font-bold text-gray-900 flex items-center gap-2">
          <MdGavel className="text-blue-600 text-base sm:text-xl" /> Disputes
        </h1>
        <p className="text-gray-500 text-sm md:text-xs sm:text-sm mt-0.5">Manage and resolve customer disputes</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {disputes.length === 0 ? (
          <div className="text-center py-12 sm:py-16 text-gray-500">
            <MdGavel className="text-4xl sm:text-5xl mx-auto mb-2 sm:mb-3 text-gray-300" />
            <p className="text-sm sm:text-base">No disputes found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto overscroll-x-contain">
            <table className="w-full text-left border-collapse min-w-[700px]">
              <thead>
                <tr className="bg-gray-50 text-gray-500 text-[10px] sm:text-xs uppercase tracking-wider border-b border-gray-100">
                  <th className="px-3 sm:px-6 py-2 sm:py-4 font-medium">Order ID</th>
                  <th className="px-3 sm:px-6 py-2 sm:py-4 font-medium">Date</th>
                  <th className="px-3 sm:px-6 py-2 sm:py-4 font-medium">Reason</th>
                  <th className="px-3 sm:px-6 py-2 sm:py-4 font-medium">Claim Amt</th>
                  <th className="px-3 sm:px-6 py-2 sm:py-4 font-medium">Status</th>
                  <th className="px-3 sm:px-6 py-2 sm:py-4 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {disputes.map((req) => (
                  <React.Fragment key={req._id}>
                    <tr className="hover:bg-gray-50 transition-colors">
                      <td className="px-3 sm:px-6 py-2 sm:py-4 text-[10px] sm:text-sm font-medium text-blue-600">
                        #{req.orderId?._id?.substring(0, 8) || 'N/A'}
                      </td>
                      <td className="px-3 sm:px-6 py-2 sm:py-4 text-[10px] sm:text-sm text-gray-600">
                        {new Date(req.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-3 sm:px-6 py-2 sm:py-4 text-[10px] sm:text-sm text-gray-600 capitalize">
                        {req.reason.replace(/_/g, ' ')}
                      </td>
                      <td className="px-3 sm:px-6 py-2 sm:py-4 text-[10px] sm:text-sm text-gray-900 font-medium">
                        {req.claimAmount ? formatNaira(req.claimAmount) : '-'}
                      </td>
                      <td className="px-3 sm:px-6 py-2 sm:py-4 text-[10px] sm:text-sm">
                        <span className={`px-1.5 sm:px-2.5 py-0.5 sm:py-1 inline-flex text-[9px] sm:text-xs leading-5 font-semibold rounded-full capitalize ${statusColors[req.status] || 'bg-gray-100 text-gray-800'}`}>
                          {req.status.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="px-3 sm:px-6 py-2 sm:py-4 text-[10px] sm:text-sm">
                        {['open', 'vendor_response_pending'].includes(req.status) ? (
                          <button 
                            onClick={() => setRespondingId(respondingId === req._id ? null : req._id)}
                            className="px-2 sm:px-3 py-0.5 sm:py-1 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded font-medium transition-colors text-[10px] sm:text-sm"
                          >
                            Respond
                          </button>
                        ) : (
                          <span className="text-gray-400 text-sm md:text-xs">Locked</span>
                        )}
                      </td>
                    </tr>
                    {respondingId === req._id && (
                      <tr className="bg-blue-50/50">
                        <td colSpan="6" className="px-3 sm:px-6 py-3 sm:py-4">
                          <div className="flex flex-col gap-2 max-w-2xl">
                            <label className="text-sm md:text-xs sm:text-sm font-medium text-gray-700">Your Response:</label>
                            <textarea 
                              placeholder="Provide your evidence or response to this dispute..."
                              value={responseText}
                              onChange={(e) => setResponseText(e.target.value)}
                              rows={3}
                              className="w-full p-2 sm:p-3 border border-blue-200 rounded text-sm md:text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 resize-none text-base"
                            />
                            <div className="flex justify-end gap-2 mt-2">
                              <button 
                                onClick={() => setRespondingId(null)}
                                className="px-3 sm:px-4 py-1.5 md:py-1.5 sm:py-2 bg-gray-200 text-gray-700 rounded text-sm md:text-xs sm:text-sm font-medium hover:bg-gray-300"
                              >
                                Cancel
                              </button>
                              <button 
                                onClick={() => handleRespond(req._id)}
                                disabled={!responseText.trim()}
                                className="px-3 sm:px-4 py-1.5 md:py-1.5 sm:py-2 bg-blue-600 text-white rounded text-sm md:text-xs sm:text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
                              >
                                Submit Response
                              </button>
                            </div>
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

const VendorDisputes = () => {
  return (
     <div className="flex flex-col h-dvh bg-gray-50">
      <Head>
        <title>Disputes | Vendor Dashboard</title>
      </Head>
      <div className="flex-shrink-0">
        <DashboardHeader active={13} /></div>
      <div className="flex flex-1 min-h-0 overflow-hidden">

        {/* Sidebar – hidden on mobile, visible on md+ */}
        <div className="hidden md:flex flex-shrink-0 h-full border-r border-gray-200 bg-white z-10">          <DashboardSideBar active={13} />
        </div>
         <div className="flex-1 min-h-0 overscroll-contain overflow-y-auto overflow-x-hidden pb-24 md:pb-8" style={{ WebkitOverflowScrolling: 'touch' }}>
          <div className="px-3 sm:px-4 py-4 sm:py-6 md:py-8">

          <DisputesContent />
        </div>
      </div>
    </div>
    </div>
  );
};

export default withVendorAuth(VendorDisputes);