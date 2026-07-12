import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';
import { Gavel, RefreshCcw, CheckCircle } from 'lucide-react';
import { DataTable } from '@/components/ui/data-table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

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

  const columns = [
    {
      accessorKey: "customer",
      header: "Customer",
      cell: ({ row }) => {
        const dispute = row.original;
        return (
          <div>
            <p className="font-medium text-gray-900">{dispute.customerId?.name || 'Unknown'}</p>
            <p className="text-xs text-gray-500">{dispute.customerId?.email}</p>
          </div>
        );
      }
    },
    {
      accessorKey: "vendor",
      header: "Vendor",
      cell: ({ row }) => {
        const dispute = row.original;
        return (
          <div>
            <p className="font-medium text-gray-900">{dispute.vendorId?.name || 'Unknown'}</p>
            <p className="text-xs text-gray-500">Sub-Order: #{dispute.orderId?.substring(0,6)}</p>
          </div>
        );
      }
    },
    {
      accessorKey: "reason",
      header: "Reason",
      cell: ({ row }) => {
        const reason = row.original.reason || '';
        return (
          <span className="capitalize text-sm text-gray-700">
            {reason.replace(/_/g, ' ')}
          </span>
        );
      }
    },
    {
      accessorKey: "claimAmount",
      header: "Amount",
      cell: ({ row }) => {
        const amount = row.original.claimAmount;
        return (
          <span className="text-sm font-medium">
            {amount ? formatNaira(amount) : '-'}
          </span>
        );
      }
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        const status = row.original.status;
        return (
          <span className={`px-2.5 py-1 rounded-full text-xs font-medium capitalize ${statusColors[status] || 'bg-gray-100'}`}>
            {status?.replace(/_/g, ' ')}
          </span>
        );
      }
    },
    {
      id: "actions",
      header: () => <div className="text-right">Actions</div>,
      cell: ({ row }) => {
        const dispute = row.original;
        return (
          <div className="text-right">
            <button 
              onClick={() => setSelectedDispute(dispute)}
              className="text-blue-600 hover:bg-blue-50 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors"
            >
              Review
            </button>
          </div>
        );
      }
    }
  ];

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <Gavel className="text-blue-600" /> Dispute Resolution
          </h1>
          <p className="text-sm text-gray-500 mt-1">Manage and resolve customer-vendor disputes</p>
        </div>
        <button 
          onClick={fetchDisputes}
          className="flex items-center gap-2 bg-white border border-gray-200 text-gray-600 px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors"
        >
          <RefreshCcw className={loading ? "animate-spin" : ""} /> Refresh
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="flex justify-center p-12">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-600" />
          </div>
        ) : disputes.length === 0 ? (
          <div className="text-center p-12 text-gray-500">
            <Gavel className="text-4xl mx-auto mb-3 text-gray-300" />
            <p>No disputes found.</p>
          </div>
        ) : (
          <DataTable columns={columns} data={disputes} searchKey="reason" />
        )}
      </div>

      {/* Review Modal */}
      <Dialog open={!!selectedDispute} onOpenChange={(open) => !open && setSelectedDispute(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Resolve Dispute</DialogTitle>
          </DialogHeader>
          
          {selectedDispute && (
            <div className="space-y-6">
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
                    <Select value={actionDecision} onValueChange={setActionDecision}>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select outcome" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="favor_customer">Favor Customer (Full Refund)</SelectItem>
                        <SelectItem value="favor_vendor">Favor Vendor (No Refund)</SelectItem>
                        <SelectItem value="split">Split / Partial Refund</SelectItem>
                        <SelectItem value="no_action">Dismiss (No Action)</SelectItem>
                      </SelectContent>
                    </Select>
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
                      {submitting ? 'Resolving...' : <><CheckCircle className="w-4 h-4" /> Finalize Decision</>}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="border-t border-gray-100 pt-6">
                  <div className="bg-green-50 text-green-800 p-4 rounded-lg flex items-start gap-3">
                    <CheckCircle className="text-xl mt-0.5" />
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
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AllDisputesTable;
