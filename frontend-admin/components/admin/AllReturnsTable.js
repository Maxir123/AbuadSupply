import React, { useEffect, useState } from "react";
import { format } from "date-fns";
import { toast } from "react-toastify";
import { Search, Eye, RefreshCcw, CheckCircle, XCircle } from "lucide-react";
import axiosInstance from "@/utils/axiosInstance";
import Loader from "./layout/Loader";

import { DataTable } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const formatDate = (date) => {
  if (!date) return "N/A";
  try { return format(new Date(date), "MMM dd, yyyy"); }
  catch { return "N/A"; }
};

const formatNaira = (amount) =>
  new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", minimumFractionDigits: 0 }).format(amount || 0);

const STATUS_CONFIG = {
  pending:        { label: "Pending",         color: "text-amber-700 bg-amber-50 border-amber-200" },
  vendor_review:  { label: "Vendor Review",   color: "text-blue-700 bg-blue-50 border-blue-200"    },
  approved:       { label: "Approved",        color: "text-green-700 bg-green-50 border-green-200" },
  rejected:       { label: "Rejected",        color: "text-red-700 bg-red-50 border-red-200"   },
  completed:      { label: "Completed",       color: "text-green-700 bg-green-50 border-green-200" },
  cancelled:      { label: "Cancelled",       color: "text-gray-700 bg-gray-50 border-gray-200" },
};

const StatusBadge = ({ status }) => {
  const cfg = STATUS_CONFIG[status] || { label: status || "Unknown", color: "text-gray-700 bg-gray-50 border-gray-200" };
  return (
    <span className={`px-1.5 py-0 text-[7px] font-medium rounded-full border ${cfg.color}`}>
      {cfg.label}
    </span>
  );
};

const AllReturnsTable = () => {
  const [returns, setReturns] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [decisionOpen, setDecisionOpen] = useState(false);
  const [selectedReturn, setSelectedReturn] = useState(null);
  const [pendingDecision, setPendingDecision] = useState("");
  const [adminNote, setAdminNote] = useState("");

  const [viewOpen, setViewOpen] = useState(false);
  const [viewReturn, setViewReturn] = useState(null);

  const fetchReturns = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const { data } = await axiosInstance.get("/api/admin/returns");
      setReturns(data.returns || data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load returns.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchReturns(); }, []);

  const TAB_STATUSES = [null, "pending", "vendor_review", "approved", "rejected", "completed"];

  const filtered = returns.filter((r) => {
    const statusOk = !TAB_STATUSES[tab] || r.status === TAB_STATUSES[tab];
    const q = searchQuery.toLowerCase();
    const searchOk = !q ||
      (r.customerId?.name || "").toLowerCase().includes(q) ||
      (r.vendorId?.name || "").toLowerCase().includes(q) ||
      (r.reason || "").toLowerCase().includes(q) ||
      (r._id || "").toLowerCase().includes(q);
    return statusOk && searchOk;
  });

  const countByStatus = (s) => returns.filter((r) => r.status === s).length;

  const openDecision = (ret, decision) => {
    setSelectedReturn(ret);
    setPendingDecision(decision);
    setAdminNote("");
    setDecisionOpen(true);
  };

  const handleConfirmDecision = async () => {
    if (!selectedReturn) return;
    setIsSubmitting(true);
    try {
      await axiosInstance.put(`/api/admin/returns/${selectedReturn._id}`, {
        adminDecision: pendingDecision,
        adminNote,
      });
      toast.success(`Return ${pendingDecision === "approve" ? "approved" : "rejected"} successfully.`);
      setDecisionOpen(false);
      fetchReturns();
    } catch (err) {
      toast.error(err.response?.data?.message || "Action failed.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const rows = filtered.map((r) => ({
    id: r._id,
    orderNumber: r.orderId?.orderNumber || r.orderId?.slice?.(-6) || "N/A",
    customer: r.customerId?.name || "N/A",
    vendor: r.vendorId?.name || "N/A",
    itemsCount: r.items?.length || 0,
    reason: r.reason || "N/A",
    refundAmount: r.refundAmount || 0,
    status: r.status || "pending",
    createdAt: r.createdAt,
    _raw: r,
  }));

  const columns = [
    {
      accessorKey: "id",
      header: "Return ID",
      cell: ({ row }) => <span className="text-[7px] font-mono text-gray-400">…{row.original.id?.slice(-6)}</span>,
    },
    { accessorKey: "orderNumber", header: "Order", cell: ({ row }) => <span className="text-[8px]">{row.original.orderNumber}</span> },
    { accessorKey: "customer", header: "Customer", cell: ({ row }) => <span className="text-[8px]">{row.original.customer}</span> },
    { accessorKey: "vendor", header: "Vendor", cell: ({ row }) => <span className="text-[8px]">{row.original.vendor}</span> },
    { accessorKey: "itemsCount", header: "Items", cell: ({ row }) => <span className="text-[8px]">{row.original.itemsCount}</span> },
    { accessorKey: "reason", header: "Reason", cell: ({ row }) => <span className="text-[8px] truncate max-w-[80px]">{row.original.reason}</span> },
    {
      accessorKey: "refundAmount",
      header: "Refund",
      cell: ({ row }) => <span className="text-[8px] font-semibold text-emerald-600">{formatNaira(row.original.refundAmount)}</span>,
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
    {
      accessorKey: "createdAt",
      header: "Date",
      cell: ({ row }) => <span className="text-[7px]">{formatDate(row.original.createdAt)}</span>,
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => (
        <div className="flex items-center gap-0.5">
          <button
            title="View Details"
            className="p-0.5 text-blue-600 hover:bg-blue-50 rounded"
            onClick={() => { setViewReturn(row.original._raw); setViewOpen(true); }}
          >
            <Eye size={12} />
          </button>
          {(row.original.status === "pending" || row.original.status === "vendor_review") && (
            <>
              <Button
                size="sm"
                className="h-5 text-[7px] px-1 bg-green-600 hover:bg-green-700 text-white rounded flex items-center gap-0.5"
                onClick={() => openDecision(row.original._raw, "approve")}
              >
                <CheckCircle size={9} /> Approve
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="h-5 text-[7px] px-1 text-red-600 border-red-200 hover:bg-red-50 rounded flex items-center gap-0.5"
                onClick={() => openDecision(row.original._raw, "reject")}
              >
                <XCircle size={9} /> Reject
              </Button>
            </>
          )}
        </div>
      ),
    },
  ];

  if (isLoading) return <Loader />;
  if (error) return (
    <div className="p-1">
      <p className="text-[8px] text-red-500 mb-0.5">{error}</p>
      <Button onClick={fetchReturns} variant="outline" size="sm" className="h-5 text-[7px] px-1.5">Retry</Button>
    </div>
  );

  return (
    <div className="p-0.5 sm:p-1 bg-gray-50 min-h-screen space-y-0.5">
      {/* ── Header – ultra compact ── */}
      <div className="flex items-center justify-between gap-1 p-1 bg-white rounded border border-gray-100 shadow-sm">
        <div className="flex items-center gap-1">
          <RefreshCcw size={12} className="text-blue-500" />
          <h2 className="text-[9px] font-bold">Returns</h2>
          <span className="text-[8px] bg-blue-100 text-blue-700 px-1.5 py-0 rounded-full">{returns.length}</span>
          {countByStatus("pending") > 0 && (
            <span
              className="text-[7px] bg-amber-100 text-amber-700 px-1.5 py-0 rounded-full cursor-pointer hover:bg-amber-200 transition-colors"
              onClick={() => setTab(1)}
            >
              {countByStatus("pending")} pending
            </span>
          )}
        </div>
      </div>

      {/* ── Tabs + Search – compressed ── */}
      <div className="bg-white rounded border border-gray-100 shadow-sm overflow-hidden">
        <div className="flex overflow-x-auto border-b border-gray-100 px-1 pt-0.5 gap-0.5">
          {[
            { label: `All (${returns.length})` },
            { label: `Pending (${countByStatus("pending")})` },
            { label: `Vendor Review (${countByStatus("vendor_review")})` },
            { label: `Approved (${countByStatus("approved")})` },
            { label: `Rejected (${countByStatus("rejected")})` },
            { label: `Completed (${countByStatus("completed")})` },
          ].map((t, i) => (
            <button
              key={i}
              onClick={() => setTab(i)}
              className={`whitespace-nowrap px-1.5 py-0.5 text-[7px] font-medium border-b-2 transition-colors ${
                tab === i
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="p-0.5 relative">
          <div className="relative">
            <Search className="absolute left-1.5 top-1/2 -translate-y-1/2 text-gray-400" size={12} />
            <input
              type="text"
              className="w-full pl-6 pr-2 py-0.5 h-6 text-[8px] border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* ── DataTable – micro cells ── */}
      {filtered.length === 0 ? (
        <div className="p-4 rounded bg-white border border-gray-100 text-center">
          <RefreshCcw size={20} className="text-gray-300 mx-auto mb-1" />
          <p className="text-[7px] text-gray-400">No returns found.</p>
        </div>
      ) : (
        <div className="bg-white rounded border border-gray-100 shadow-sm overflow-hidden">
          <DataTable columns={columns} data={rows} searchKey="reason" />
        </div>
      )}

      {/* ── Decision Dialog – compact ── */}
      <Dialog open={decisionOpen} onOpenChange={setDecisionOpen}>
        <DialogContent className="max-w-xs p-2">
          <DialogHeader>
            <DialogTitle className="text-[10px] font-bold">
              {pendingDecision === "approve" ? "Approve Return" : "Reject Return"}
            </DialogTitle>
          </DialogHeader>
          <div className="py-1">
            <p className="text-[7px] text-gray-500 mb-1">
              {pendingDecision === "approve"
                ? "Approve and initiate refund."
                : "Reject and provide a reason."}
            </p>
            <div className="space-y-1">
              <label className="text-[7px] font-medium">
                {pendingDecision === "approve" ? "Admin Note (optional)" : "Rejection Reason (required)"}
              </label>
              <textarea
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                className="w-full p-1 h-12 text-[8px] border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 resize-none"
                placeholder={pendingDecision === "approve" ? "Note..." : "Reason..."}
              />
            </div>
          </div>
          <div className="flex justify-end gap-1 mt-1">
            <Button variant="outline" size="sm" className="h-5 text-[7px] px-1.5" onClick={() => setDecisionOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              className={`h-5 text-[7px] px-1.5 ${pendingDecision === "approve" ? "bg-green-600 hover:bg-green-700 text-white" : "bg-red-600 hover:bg-red-700 text-white"}`}
              onClick={handleConfirmDecision}
              disabled={isSubmitting || (pendingDecision === "reject" && !adminNote.trim())}
            >
              {isSubmitting ? "..." : pendingDecision === "approve" ? "Approve" : "Reject"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── View Dialog – compact ── */}
      <Dialog open={viewOpen} onOpenChange={setViewOpen}>
        <DialogContent className="max-w-xs p-2">
          <DialogHeader>
            <DialogTitle className="text-[10px] font-bold">Return Details</DialogTitle>
          </DialogHeader>
          {viewReturn && (
            <div className="flex flex-col gap-1 py-1 max-h-[70vh] overflow-y-auto pr-1">
              {[
                { label: "Return ID", value: viewReturn._id },
                { label: "Order #", value: viewReturn.orderId?.orderNumber || viewReturn.orderId?.slice?.(-6) },
                { label: "Customer", value: viewReturn.customerId?.name },
                { label: "Vendor", value: viewReturn.vendorId?.name },
                { label: "Items", value: viewReturn.items?.length },
                { label: "Reason", value: viewReturn.reason },
                { label: "Refund", value: formatNaira(viewReturn.refundAmount) },
                { label: "Status", value: viewReturn.status },
                { label: "Admin Note", value: viewReturn.adminNote || "None" },
                { label: "Date", value: formatDate(viewReturn.createdAt) },
              ].map(({ label, value }) => (
                <div key={label}>
                  <p className="text-[6px] text-gray-400 uppercase tracking-wider font-semibold">{label}</p>
                  <p className="text-[8px] font-medium mt-0.5">{value || "N/A"}</p>
                </div>
              ))}
            </div>
          )}
          <div className="flex justify-end mt-1">
            <Button variant="outline" size="sm" className="h-5 text-[7px] px-1.5" onClick={() => setViewOpen(false)}>Close</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AllReturnsTable;