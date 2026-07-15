import React, { useState, useEffect } from 'react';
import axiosInstance from '@/utils/axiosInstance';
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
      const res = await axiosInstance.get(`/api/admin/disputes`);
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
      await axiosInstance.put(`/api/admin/disputes/${selectedDispute._id}/decide`, {
        decision: actionDecision,
        reasoning: actionReason,
        refundAmount: refundAmount ? Number(refundAmount) : 0
      });
      
      toast.success('Dispute resolved successfully');
      setSelectedDispute(null);
      fetchDisputes();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to resolve dispute');
    } finally {
      setSubmitting(false);
    }
  };

  // ─── Desktop columns (minimised) ──────────────────────────────
  const columns = [
    {
      accessorKey: "customer",
      header: "Customer",
      cell: ({ row }) => {
        const dispute = row.original;
        return (
          <div>
            <p className="text-[8px] font-medium text-gray-900">{dispute.customerId?.name || 'Unknown'}</p>
            <p className="text-[6px] text-gray-500">{dispute.customerId?.email}</p>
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
            <p className="text-[8px] font-medium text-gray-900">{dispute.vendorId?.name || 'Unknown'}</p>
            <p className="text-[6px] text-gray-500">#{dispute.orderId?.substring(0,6)}</p>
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
          <span className="text-[8px] capitalize text-gray-700">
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
          <span className="text-[8px] font-medium">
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
          <span className={`text-[7px] px-1.5 py-0.5 rounded-full font-medium capitalize ${statusColors[status] || 'bg-gray-100'}`}>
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
              className="text-[8px] text-blue-600 hover:bg-blue-50 px-1.5 py-0.5 rounded font-medium transition-colors"
            >
              Review
            </button>
          </div>
        );
      }
    }
  ];

  return (
    <div className="p-0.5 sm:p-1 space-y-0.5">
      {/* ── Header – ultra compact ── */}
      <div className="flex items-center justify-between gap-1 bg-white p-1 rounded border border-gray-100">
        <div className="flex items-center gap-1">
          <Gavel className="text-blue-600 w-3 h-3" />
          <h1 className="text-[9px] font-bold text-gray-800">Disputes</h1>
          <p className="text-[6px] text-gray-400 hidden sm:inline">Manage disputes</p>
        </div>
        <button 
          onClick={fetchDisputes}
          className="flex items-center gap-0.5 bg-gray-50 border border-gray-200 text-gray-500 px-1.5 py-0.5 rounded text-[7px] hover:bg-gray-100 transition"
        >
          <RefreshCcw className={`w-2.5 h-2.5 ${loading ? "animate-spin" : ""}`} /> Refresh
        </button>
      </div>

      {/* ── DataTable – micro cells ── */}
      <div className="bg-white rounded border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="flex justify-center p-4">
            <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-blue-600" />
          </div>
        ) : disputes.length === 0 ? (
          <div className="text-center p-4 text-gray-400 text-[8px]">
            <Gavel className="text-2xl mx-auto mb-1 text-gray-300" />
            <p>No disputes found.</p>
          </div>
        ) : (
          <DataTable columns={columns} data={disputes} searchKey="reason" />
        )}
      </div>

      {/* ── Review Modal – compact ── */}
      <Dialog open={!!selectedDispute} onOpenChange={(open) => !open && setSelectedDispute(null)}>
        <DialogContent className="max-w-sm p-2 max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-[10px] font-bold">Resolve Dispute</DialogTitle>
          </DialogHeader>
          
          {selectedDispute && (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-1 text-[8px]">
                <div className="bg-gray-50 p-1.5 rounded border border-gray-100">
                  <p className="text-gray-500 mb-0.5 text-[7px]">Customer Claim</p>
                  <p className="font-medium mb-0.5">{selectedDispute.reason?.replace(/_/g, ' ')}</p>
                  <p className="text-gray-700">{selectedDispute.description}</p>
                </div>
                <div className="bg-blue-50 p-1.5 rounded border border-blue-100">
                  <p className="text-gray-500 mb-0.5 text-[7px]">Vendor Response</p>
                  <p className="font-medium text-gray-800">{selectedDispute.vendorResponse || 'None'}</p>
                </div>
              </div>

              {!['resolved_customer', 'resolved_vendor', 'closed'].includes(selectedDispute.status) ? (
                <form onSubmit={handleResolve} className="space-y-2 border-t border-gray-100 pt-2">
                  <h3 className="text-[8px] font-bold text-gray-900">Admin Decision</h3>
                  
                  <div>
                    <label className="block text-[7px] font-medium text-gray-600 mb-0.5">Outcome</label>
                    <Select value={actionDecision} onValueChange={setActionDecision}>
                      <SelectTrigger className="h-6 text-[8px] px-1.5 rounded">
                        <SelectValue placeholder="Select" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="favor_customer" className="text-[8px]">Favor Customer</SelectItem>
                        <SelectItem value="favor_vendor" className="text-[8px]">Favor Vendor</SelectItem>
                        <SelectItem value="split" className="text-[8px]">Split / Partial</SelectItem>
                        <SelectItem value="no_action" className="text-[8px]">Dismiss</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {(actionDecision === 'favor_customer' || actionDecision === 'split') && (
                    <div>
                      <label className="block text-[7px] font-medium text-gray-600 mb-0.5">Refund Amount (₦)</label>
                      <input 
                        type="number"
                        value={refundAmount}
                        onChange={(e) => setRefundAmount(e.target.value)}
                        placeholder="Amount"
                        required
                        className="w-full border border-gray-300 rounded px-1.5 py-0.5 text-[8px]"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-[7px] font-medium text-gray-600 mb-0.5">Reasoning</label>
                    <textarea 
                      value={actionReason}
                      onChange={(e) => setActionReason(e.target.value)}
                      required
                      rows={2}
                      className="w-full border border-gray-300 rounded p-1.5 text-[8px] resize-none"
                    />
                  </div>

                  <div className="flex justify-end gap-1 pt-1">
                    <button 
                      type="button"
                      onClick={() => setSelectedDispute(null)}
                      className="px-2 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded text-[8px] font-medium"
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit"
                      disabled={submitting}
                      className="px-2 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-[8px] font-medium flex items-center gap-0.5"
                    >
                      {submitting ? '...' : <><CheckCircle className="w-3 h-3" /> Resolve</>}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="border-t border-gray-100 pt-2">
                  <div className="bg-green-50 text-green-800 p-1.5 rounded flex items-start gap-1 text-[8px]">
                    <CheckCircle className="w-3.5 h-3.5 mt-0.5" />
                    <div>
                      <h4 className="font-bold text-[8px]">Resolved</h4>
                      <p className="mt-0.5">Decision: {selectedDispute.adminDecision?.decision}</p>
                      <p>Reasoning: {selectedDispute.adminDecision?.reasoning}</p>
                      {selectedDispute.adminDecision?.refundAmount > 0 && (
                        <p className="font-medium mt-0.5">Refund: {formatNaira(selectedDispute.adminDecision.refundAmount)}</p>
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