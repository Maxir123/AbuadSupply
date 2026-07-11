import React, { useEffect, useState } from 'react';
import axios from 'axios';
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
      const res = await axios.get(`${API_URL}/api/disputes/vendor`, { withCredentials: true });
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
      await axios.put(`${API_URL}/api/disputes/${id}/vendor-respond`, {
        vendorResponse: responseText
      }, { withCredentials: true });
      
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
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500" />
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto w-full">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <MdGavel className="text-blue-600" /> Disputes
        </h1>
        <p className="text-gray-500 text-sm mt-1">Manage and resolve customer disputes</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {disputes.length === 0 ? (
          <div className="text-center py-16 text-gray-500">
            <MdGavel className="text-4xl mx-auto mb-3 text-gray-300" />
            <p>No disputes found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider border-b border-gray-100">
                  <th className="px-6 py-4 font-medium">Order ID</th>
                  <th className="px-6 py-4 font-medium">Date</th>
                  <th className="px-6 py-4 font-medium">Reason</th>
                  <th className="px-6 py-4 font-medium">Claim Amt</th>
                  <th className="px-6 py-4 font-medium">Status</th>
                  <th className="px-6 py-4 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {disputes.map((req) => (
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
                        {req.claimAmount ? formatNaira(req.claimAmount) : '-'}
                      </td>
                      <td className="px-6 py-4 text-sm">
                        <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full capitalize ${statusColors[req.status] || 'bg-gray-100 text-gray-800'}`}>
                          {req.status.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm">
                        {['open', 'vendor_response_pending'].includes(req.status) ? (
                          <button 
                            onClick={() => setRespondingId(respondingId === req._id ? null : req._id)}
                            className="px-3 py-1 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded font-medium transition-colors"
                          >
                            Respond
                          </button>
                        ) : (
                          <span className="text-gray-400">Locked</span>
                        )}
                      </td>
                    </tr>
                    {respondingId === req._id && (
                      <tr className="bg-blue-50/50">
                        <td colSpan="6" className="px-6 py-4">
                          <div className="flex flex-col gap-2 max-w-2xl">
                            <label className="text-sm font-medium text-gray-700">Your Response:</label>
                            <textarea 
                              placeholder="Provide your evidence or response to this dispute..."
                              value={responseText}
                              onChange={(e) => setResponseText(e.target.value)}
                              rows={3}
                              className="w-full p-3 border border-blue-200 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 resize-none"
                            />
                            <div className="flex justify-end gap-2 mt-2">
                              <button 
                                onClick={() => setRespondingId(null)}
                                className="px-4 py-2 bg-gray-200 text-gray-700 rounded text-sm font-medium hover:bg-gray-300"
                              >
                                Cancel
                              </button>
                              <button 
                                onClick={() => handleRespond(req._id)}
                                disabled={!responseText.trim()}
                                className="px-4 py-2 bg-blue-600 text-white rounded text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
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
    <div className="flex flex-col h-screen">
      <Head>
        <title>Disputes | Vendor Dashboard</title>
      </Head>
      <DashboardHeader />
      <div className="flex flex-1 overflow-hidden bg-gray-100">
        <div className="hidden 800px:block">
          <DashboardSideBar active={13} /> 
        </div>
        <div className="flex-1 overflow-y-auto">
          <DisputesContent />
        </div>
      </div>
    </div>
  );
};

export default withVendorAuth(VendorDisputes);
