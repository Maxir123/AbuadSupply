import React, { useState, useEffect } from 'react';
import axiosInstance from '@/utils/axiosInstance';
import InlineAlert from '@/components/common/InlineAlert';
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
import { Badge } from '@/components/ui/badge';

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
  const [alert, setAlert] = useState(null);

  const fetchDisputes = async () => {
    try {
      setLoading(true);
      const res = await axiosInstance.get(`/api/admin/disputes`);
      setDisputes(res.data.disputes || []);
    } catch (error) {
      setAlert({ type: 'error', message: 'Failed to load disputes' });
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
      
      setAlert({ type: 'success', message: 'Dispute resolved successfully' });
      setSelectedDispute(null);
      fetchDisputes();
    } catch (error) {
      setAlert({ type: 'error', message: error.response?.data?.message || 'Failed to resolve dispute' });
    } finally {
      setSubmitting(false);
    }
  };

  // ─── Desktop table columns ──────────────────────────────────────
  const columns = [
    {
      accessorKey: "customer",
      header: "Customer",
      cell: ({ row }) => {
        const dispute = row.original;
        return (
          <div>
            <p className="font-medium text-sm">{dispute.customerId?.name || 'Unknown'}</p>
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
            <p className="font-medium text-sm">{dispute.vendorId?.name || 'Unknown'}</p>
            <p className="text-xs text-gray-500">#{dispute.orderId?.substring(0,6)}</p>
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
          <span className="capitalize text-sm">{reason.replace(/_/g, ' ')}</span>
        );
      }
    },
    {
      accessorKey: "claimAmount",
      header: "Amount",
      cell: ({ row }) => {
        const amount = row.original.claimAmount;
        return (
          <span className="font-medium text-sm">{amount ? formatNaira(amount) : '-'}</span>
        );
      }
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        const status = row.original.status;
        return (
          <Badge className={`capitalize ${statusColors[status] || 'bg-gray-100'}`}>
            {status?.replace(/_/g, ' ')}
          </Badge>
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
              className="text-sm text-blue-600 hover:bg-blue-50 px-2 py-1 rounded font-medium transition-colors"
            >
              Review
            </button>
          </div>
        );
      }
    }
  ];

  // Helper to render status badge for mobile cards
  const getStatusBadge = (status) => (
    <Badge className={`capitalize ${statusColors[status] || 'bg-gray-100'}`}>
      {status?.replace(/_/g, ' ')}
    </Badge>
  );

  return (
    <div className="p-1 sm:p-2 space-y-1 sm:space-y-2">
      {/* ── Header ── */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-2 rounded border border-gray-100">
        <div className="flex items-center gap-2">
          <Gavel className="text-blue-600 w-4 h-4" />
          <h1 className="text-sm font-bold text-gray-800">Disputes</h1>
          <Badge variant="secondary" className="text-xs">
            {disputes.length}
          </Badge>
        </div>
        <button 
          onClick={fetchDisputes}
          className="flex items-center gap-1 bg-gray-50 border border-gray-200 text-gray-500 px-2 py-1 rounded text-sm hover:bg-gray-100 transition"
        >
          <RefreshCcw className={`w-3 h-3 ${loading ? "animate-spin" : ""}`} /> Refresh
        </button>
      </div>

      <InlineAlert type={alert?.type} message={alert?.message} onClose={() => setAlert(null)} />

      {/* ─── MOBILE CARD VIEW (hidden on md+) ─── */}
      <div className="block md:hidden space-y-2">
        {loading ? (
          <div className="flex justify-center p-4">
            <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-blue-600" />
          </div>
        ) : disputes.length === 0 ? (
          <div className="text-center p-4 text-gray-400 text-sm">
            <Gavel className="text-3xl mx-auto mb-1 text-gray-300" />
            <p>No disputes found.</p>
          </div>
        ) : (
          disputes.map((dispute) => (
            <div key={dispute._id} className="bg-white rounded border border-gray-100 p-3 shadow-sm space-y-1.5">
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-semibold text-sm">{dispute.customerId?.name || 'Unknown'}</p>
                  <p className="text-xs text-gray-500">{dispute.customerId?.email}</p>
                </div>
                {getStatusBadge(dispute.status)}
              </div>
              <div className="grid grid-cols-2 gap-1 text-xs text-gray-600">
                <span>Vendor: {dispute.vendorId?.name || 'Unknown'}</span>
                <span>Order: #{dispute.orderId?.substring(0,6)}</span>
                <span>Reason: <span className="capitalize">{dispute.reason?.replace(/_/g, ' ')}</span></span>
                <span>Amount: {dispute.claimAmount ? formatNaira(dispute.claimAmount) : '-'}</span>
              </div>
              <div className="flex justify-end">
                <button
                  onClick={() => setSelectedDispute(dispute)}
                  className="text-sm text-blue-600 hover:bg-blue-50 px-2 py-1 rounded font-medium transition-colors"
                >
                  Review
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* ─── DESKTOP TABLE (hidden on mobile) ─── */}
      <div className="hidden md:block bg-white rounded border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="flex justify-center p-4">
            <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-blue-600" />
          </div>
        ) : disputes.length === 0 ? (
          <div className="text-center p-4 text-gray-400 text-sm">
            <Gavel className="text-3xl mx-auto mb-1 text-gray-300" />
            <p>No disputes found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <DataTable columns={columns} data={disputes} searchKey="reason" />
          </div>
        )}
      </div>

      {/* ─── Review Modal – responsive ─── */}
      <Dialog open={!!selectedDispute} onOpenChange={(open) => !open && setSelectedDispute(null)}>
        <DialogContent className="max-w-sm sm:max-w-md md:max-w-lg lg:max-w-xl p-3 md:p-4 max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold">Resolve Dispute</DialogTitle>
          </DialogHeader>
          
          {selectedDispute && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="bg-gray-50 p-2 rounded border border-gray-100">
                  <p className="text-gray-500 text-xs mb-1">Customer Claim</p>
                  <p className="font-medium text-sm capitalize">{selectedDispute.reason?.replace(/_/g, ' ')}</p>
                  <p className="text-sm text-gray-700">{selectedDispute.description}</p>
                </div>
                <div className="bg-blue-50 p-2 rounded border border-blue-100">
                  <p className="text-gray-500 text-xs mb-1">Vendor Response</p>
                  <p className="font-medium text-sm">{selectedDispute.vendorResponse || 'None'}</p>
                </div>
              </div>

              {!['resolved_customer', 'resolved_vendor', 'closed'].includes(selectedDispute.status) ? (
                <form onSubmit={handleResolve} className="space-y-3 border-t border-gray-100 pt-3">
                  <h3 className="text-xs font-bold text-gray-900">Admin Decision</h3>
                  
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Outcome</label>
                    <Select value={actionDecision} onValueChange={setActionDecision}>
                      <SelectTrigger className="h-8 text-sm">
                        <SelectValue placeholder="Select" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="favor_customer">Favor Customer</SelectItem>
                        <SelectItem value="favor_vendor">Favor Vendor</SelectItem>
                        <SelectItem value="split">Split / Partial</SelectItem>
                        <SelectItem value="no_action">Dismiss</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {(actionDecision === 'favor_customer' || actionDecision === 'split') && (
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Refund Amount (₦)</label>
                      <input 
                        type="number"
                        value={refundAmount}
                        onChange={(e) => setRefundAmount(e.target.value)}
                        placeholder="Amount"
                        required
                        className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Reasoning</label>
                    <textarea 
                      value={actionReason}
                      onChange={(e) => setActionReason(e.target.value)}
                      required
                      rows={2}
                      className="w-full border border-gray-300 rounded p-2 text-sm resize-none"
                    />
                  </div>

                  <div className="flex justify-end gap-2">
                    <button 
                      type="button"
                      onClick={() => setSelectedDispute(null)}
                      className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded text-sm font-medium"
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit"
                      disabled={submitting}
                      className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-sm font-medium flex items-center gap-1"
                    >
                      {submitting ? '...' : <><CheckCircle className="w-4 h-4" /> Resolve</>}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="border-t border-gray-100 pt-3">
                  <div className="bg-green-50 text-green-800 p-2 rounded flex items-start gap-2 text-sm">
                    <CheckCircle className="w-4 h-4 mt-0.5" />
                    <div>
                      <h4 className="font-bold">Resolved</h4>
                      <p>Decision: {selectedDispute.adminDecision?.decision}</p>
                      <p>Reasoning: {selectedDispute.adminDecision?.reasoning}</p>
                      {selectedDispute.adminDecision?.refundAmount > 0 && (
                        <p className="font-medium mt-1">Refund: {formatNaira(selectedDispute.adminDecision.refundAmount)}</p>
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