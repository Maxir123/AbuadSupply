import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';
import { MdGavel } from 'react-icons/md';
import { FiSearch, FiRefreshCcw, FiEye, FiCheckCircle } from 'react-icons/fi';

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

const AllDisputesTable = () => {
  const [disputes, setDisputes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDispute, setSelectedDispute] = useState(null);
  const [actionDecision, setActionDecision] = useState('favor_customer');
  const [actionReason, setActionReason] = useState('');
  const [refundAmount, setRefundAmount] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchDisputes = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_URL}/api/admin/disputes`, { withCredentials: true });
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

  const handleResolve = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await axios.put(`${API_URL}/api/admin/disputes/${selectedDispute._id}/decide`, {
        decision: actionDecision,
        reasoning: actionReason,
        refundAmount: refundAmount ? Number(refundAmount) : 0
      }, { withCredentials: true });
      
      toast.success('Dispute resolved successfully');
      setSelectedDispute(null);
      fetchDisputes();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to resolve dispute');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <MdGavel className="text-blue-600" /> Dispute Resolution
          </h1>
          <p className="text-sm text-gray-500 mt-1">Manage and resolve customer-vendor disputes</p>
        </div>
        <button 
          onClick={fetchDisputes}
          className="flex items-center gap-2 bg-white border border-gray-200 text-gray-600 px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors"
        >
          <FiRefreshCcw className={loading ? "animate-spin" : ""} /> Refresh
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="flex justify-center p-12">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-600" />
          </div>
        ) : disputes.length === 0 ? (
          <div className="text-center p-12 text-gray-500">
            <MdGavel className="text-4xl mx-auto mb-3 text-gray-300" />
            <p>No disputes found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Customer</th>
                  <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Vendor</th>
                  <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Reason</th>
                  <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Amount</th>
                  <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Status</th>
                  <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {disputes.map((dispute) => (
                  <tr key={dispute._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <p className="font-medium text-gray-900">{dispute.customerId?.name || 'Unknown'}</p>
                      <p className="text-xs text-gray-500">{dispute.customerId?.email}</p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-medium text-gray-900">{dispute.vendorId?.name || 'Unknown'}</p>
                      <p className="text-xs text-gray-500">Sub-Order: #{dispute.orderId?.substring(0,6)}</p>
                    </td>
                    <td className="px-6 py-4 capitalize text-sm text-gray-700">
                      {dispute.reason?.replace(/_/g, ' ')}
                    </td>
                    <td className="px-6 py-4 text-sm font-medium">
                      {dispute.claimAmount ? formatNaira(dispute.claimAmount) : '-'}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium capitalize ${statusColors[dispute.status] || 'bg-gray-100'}`}>
                        {dispute.status?.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button 
                        onClick={() => setSelectedDispute(dispute)}
                        className="text-blue-600 hover:bg-blue-50 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors"
                      >
                        Review
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Review Modal */}
      {selectedDispute && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center">
              <h2 className="text-xl font-bold text-gray-900">Resolve Dispute</h2>
              <button onClick={() => setSelectedDispute(null)} className="text-gray-400 hover:text-gray-600">✕</button>
            </div>
            
            <div className="p-6 space-y-6">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="bg-gray-50 p-4 rounded-lg border border-gray-100">
                  <p className="text-gray-500 mb-1">Customer Claim</p>
                  <p className="font-medium mb-2">{selectedDispute.reason?.replace(/_/g, ' ')}</p>
                  <p className="text-gray-700">{selectedDispute.description}</p>
                </div>
                <div className="bg-blue-50 p-4 rounded-lg border border-blue-100">
                  <p className="text-gray-500 mb-1">Vendor Response</p>
                  <p className="font-medium text-gray-800">{selectedDispute.vendorResponse || 'No response provided yet'}</p>
                </div>
              </div>

              {!['resolved_customer', 'resolved_vendor', 'closed'].includes(selectedDispute.status) ? (
                <form onSubmit={handleResolve} className="space-y-4 border-t border-gray-100 pt-6">
                  <h3 className="font-bold text-gray-900">Admin Decision</h3>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Resolution Outcome</label>
                    <select 
                      value={actionDecision}
                      onChange={(e) => setActionDecision(e.target.value)}
                      className="w-full border border-gray-300 rounded-lg p-2.5 text-sm"
                    >
                      <option value="favor_customer">Favor Customer (Full Refund)</option>
                      <option value="favor_vendor">Favor Vendor (No Refund)</option>
                      <option value="split">Split / Partial Refund</option>
                      <option value="no_action">Dismiss (No Action)</option>
                    </select>
                  </div>

                  {(actionDecision === 'favor_customer' || actionDecision === 'split') && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Refund Amount (NGN)</label>
                      <input 
                        type="number"
                        value={refundAmount}
                        onChange={(e) => setRefundAmount(e.target.value)}
                        placeholder="Enter amount to refund"
                        required
                        className="w-full border border-gray-300 rounded-lg p-2.5 text-sm"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Admin Reasoning (Visible to both parties)</label>
                    <textarea 
                      value={actionReason}
                      onChange={(e) => setActionReason(e.target.value)}
                      required
                      rows={3}
                      className="w-full border border-gray-300 rounded-lg p-3 text-sm"
                    />
                  </div>

                  <div className="flex justify-end gap-3 pt-4">
                    <button 
                      type="button"
                      onClick={() => setSelectedDispute(null)}
                      className="px-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg font-medium"
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit"
                      disabled={submitting}
                      className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium flex items-center gap-2"
                    >
                      {submitting ? 'Resolving...' : <><FiCheckCircle /> Finalize Decision</>}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="border-t border-gray-100 pt-6">
                  <div className="bg-green-50 text-green-800 p-4 rounded-lg flex items-start gap-3">
                    <FiCheckCircle className="text-xl mt-0.5" />
                    <div>
                      <h4 className="font-bold">Dispute Resolved</h4>
                      <p className="text-sm mt-1">Decision: {selectedDispute.adminDecision?.decision}</p>
                      <p className="text-sm">Reasoning: {selectedDispute.adminDecision?.reasoning}</p>
                      {selectedDispute.adminDecision?.refundAmount > 0 && (
                        <p className="text-sm font-medium mt-1">Refund Issued: {formatNaira(selectedDispute.adminDecision.refundAmount)}</p>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AllDisputesTable;
