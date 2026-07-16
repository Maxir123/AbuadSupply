import React, { useEffect, useState } from "react";
import { format } from "date-fns";
import { toast } from "react-toastify";
import { Search, Eye, RefreshCcw, CheckCircle, XCircle } from "lucide-react";
import axiosInstance from "@/utils/axiosInstance";
import Loader from "./layout/Loader";

import { DataTable } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
    <span className={`px-1.5 py-0 text-[7px] sm:text-xs font-medium rounded-full border ${cfg.color}`}>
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

  // ─── Desktop columns ──────────────────────────────────────────
  const columns = [
    {
      accessorKey: "id",
      header: "Return ID",
      cell: ({ row }) => <span className="font-mono text-xs text-gray-400">…{row.original.id?.slice(-6)}</span>,
    },
    { accessorKey: "orderNumber", header: "Order", cell: ({ row }) => <span className="text-sm">{row.original.orderNumber}</span> },
    { accessorKey: "customer", header: "Customer", cell: ({ row }) => <span className="text-sm">{row.original.customer}</span> },
    { accessorKey: "vendor", header: "Vendor", cell: ({ row }) => <span className="text-sm">{row.original.vendor}</span> },
    { accessorKey: "itemsCount", header: "Items", cell: ({ row }) => <span className="text-sm">{row.original.itemsCount}</span> },
    { accessorKey: "reason", header: "Reason", cell: ({ row }) => <span className="text-sm truncate max-w-[120px]">{row.original.reason}</span> },
    {
      accessorKey: "refundAmount",
      header: "Refund",
      cell: ({ row }) => <span className="font-semibold text-emerald-600 text-sm">{formatNaira(row.original.refundAmount)}</span>,
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
    {
      accessorKey: "createdAt",
      header: "Date",
      cell: ({ row }) => <span className="text-xs">{formatDate(row.original.createdAt)}</span>,
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          <button
            title="View Details"
            className="p-1 text-blue-600 hover:bg-blue-50 rounded transition-colors"
            onClick={() => { setViewReturn(row.original._raw); setViewOpen(true); }}
          >
            <Eye size={14} />
          </button>
          {(row.original.status === "pending" || row.original.status === "vendor_review") && (
            <>
              <Button
                size="sm"
                className="h-7 text-xs px-2 bg-green-600 hover:bg-green-700 text-white rounded flex items-center gap-1"
                onClick={() => openDecision(row.original._raw, "approve")}
              >
                <CheckCircle size={13} /> Approve
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs px-2 text-red-600 border-red-200 hover:bg-red-50 rounded flex items-center gap-1"
                onClick={() => openDecision(row.original._raw, "reject")}
              >
                <XCircle size={13} /> Reject
              </Button>
            </>
          )}
        </div>
      ),
    },
  ];

  if (isLoading) return <Loader />;
  if (error) return (
    <div className="p-2">
      <p className="text-sm text-red-500 mb-1">{error}</p>
      <Button onClick={fetchReturns} variant="outline" size="sm" className="h-7 text-xs px-3">Retry</Button>
    </div>
  );

  return (
    <div className="p-1 sm:p-2 md:p-3 bg-gray-50 min-h-screen space-y-1 sm:space-y-2">
      {/* ── Header ── */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-2 bg-white rounded border border-gray-100 shadow-sm">
        <div className="flex items-center gap-2">
          <RefreshCcw size={16} className="text-blue-500" />
          <h2 className="text-sm font-bold">Returns</h2>
          <Badge variant="secondary" className="text-xs">{returns.length}</Badge>
          {countByStatus("pending") > 0 && (
            <span
              className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full cursor-pointer hover:bg-amber-200 transition-colors"
              onClick={() => setTab(1)}
            >
              {countByStatus("pending")} pending
            </span>
          )}
        </div>
      </div>

      {/* ── Tabs + Search ── */}
      <div className="bg-white rounded border border-gray-100 shadow-sm overflow-hidden">
        <div className="flex overflow-x-auto border-b border-gray-100 px-2 pt-1.5 gap-1">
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
              className={`whitespace-nowrap px-2 py-1 text-xs font-medium border-b-2 transition-colors ${
                tab === i
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="p-1.5">
          <div className="relative max-w-sm">
            <Search className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
            <input
              type="text"
              className="w-full pl-7 pr-2 py-1 h-7 text-sm border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* ─── MOBILE CARD VIEW (hidden on md+) ─── */}
      <div className="block md:hidden space-y-2">
        {filtered.length === 0 ? (
          <div className="p-4 bg-white rounded border border-gray-100 text-center">
            <RefreshCcw size={24} className="text-gray-300 mx-auto mb-1" />
            <p className="text-xs text-gray-400">No returns found.</p>
          </div>
        ) : (
          filtered.map((ret) => {
            const status = ret.status || "pending";
            const isActionable = status === "pending" || status === "vendor_review";
            return (
              <div key={ret._id} className="bg-white rounded border border-gray-100 p-3 shadow-sm space-y-1.5">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-semibold text-sm">#{ret._id.slice(-6)}</p>
                    <p className="text-xs text-gray-500">Order: {ret.orderId?.orderNumber || ret.orderId?.slice?.(-6) || "N/A"}</p>
                  </div>
                  <StatusBadge status={status} />
                </div>
                <div className="grid grid-cols-2 gap-1 text-xs text-gray-600">
                  <span>Customer: {ret.customerId?.name || "N/A"}</span>
                  <span>Vendor: {ret.vendorId?.name || "N/A"}</span>
                  <span>Items: {ret.items?.length || 0}</span>
                  <span>Refund: <span className="font-semibold text-emerald-600">{formatNaira(ret.refundAmount)}</span></span>
                  <span className="col-span-2">Reason: <span className="font-medium">{ret.reason || "N/A"}</span></span>
                  <span className="col-span-2">Date: {formatDate(ret.createdAt)}</span>
                </div>
                <div className="flex flex-wrap items-center justify-end gap-1 pt-1 border-t border-gray-50">
                  <button
                    title="View Details"
                    className="p-1 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                    onClick={() => { setViewReturn(ret); setViewOpen(true); }}
                  >
                    <Eye size={14} />
                  </button>
                  {isActionable && (
                    <>
                      <Button
                        size="sm"
                        className="h-6 text-[10px] px-1.5 bg-green-600 hover:bg-green-700 text-white rounded flex items-center gap-0.5"
                        onClick={() => openDecision(ret, "approve")}
                      >
                        <CheckCircle size={11} /> Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-6 text-[10px] px-1.5 text-red-600 border-red-200 hover:bg-red-50 rounded flex items-center gap-0.5"
                        onClick={() => openDecision(ret, "reject")}
                      >
                        <XCircle size={11} /> Reject
                      </Button>
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* ─── DESKTOP TABLE (hidden on mobile) ─── */}
      <div className="hidden md:block bg-white rounded border border-gray-100 shadow-sm overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-6 text-center">
            <RefreshCcw size={28} className="text-gray-300 mx-auto mb-1" />
            <p className="text-sm text-gray-400">No returns found.</p>
          </div>
        ) : (
          <DataTable columns={columns} data={rows} searchKey="reason" />
        )}
      </div>

      {/* ── Decision Dialog – responsive ── */}
      <Dialog open={decisionOpen} onOpenChange={setDecisionOpen}>
        <DialogContent className="max-w-sm sm:max-w-md p-3 md:p-4">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold">
              {pendingDecision === "approve" ? "Approve Return" : "Reject Return"}
            </DialogTitle>
          </DialogHeader>
          <div className="py-2">
            <p className="text-xs text-gray-500 mb-1">
              {pendingDecision === "approve"
                ? "Approve and initiate refund."
                : "Reject and provide a reason."}
            </p>
            <div className="space-y-1">
              <label className="text-xs font-medium">
                {pendingDecision === "approve" ? "Admin Note (optional)" : "Rejection Reason (required)"}
              </label>
              <textarea
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                className="w-full p-2 h-14 text-sm border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 resize-none"
                placeholder={pendingDecision === "approve" ? "Note..." : "Reason..."}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-1">
            <Button variant="outline" size="sm" onClick={() => setDecisionOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              className={pendingDecision === "approve" ? "bg-green-600 hover:bg-green-700 text-white" : "bg-red-600 hover:bg-red-700 text-white"}
              onClick={handleConfirmDecision}
              disabled={isSubmitting || (pendingDecision === "reject" && !adminNote.trim())}
            >
              {isSubmitting ? "..." : pendingDecision === "approve" ? "Approve" : "Reject"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── View Dialog – responsive ── */}
      <Dialog open={viewOpen} onOpenChange={setViewOpen}>
        <DialogContent className="max-w-sm sm:max-w-md p-3 md:p-4">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold">Return Details</DialogTitle>
          </DialogHeader>
          {viewReturn && (
            <div className="flex flex-col gap-1.5 py-1 max-h-[70vh] overflow-y-auto pr-1">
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
                  <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">{label}</p>
                  <p className="text-sm font-medium mt-0.5">{value || "N/A"}</p>
                </div>
              ))}
            </div>
          )}
          <div className="flex justify-end mt-2">
            <Button variant="outline" size="sm" onClick={() => setViewOpen(false)}>Close</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AllReturnsTable;