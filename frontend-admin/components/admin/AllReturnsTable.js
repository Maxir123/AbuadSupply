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

// ─── Helpers ──────────────────────────────────────────────────
const formatDate = (date) => {
  if (!date) return "N/A";
  try { return format(new Date(date), "MMM dd, yyyy"); }
  catch { return "N/A"; }
};

const formatNaira = (amount) =>
  new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", minimumFractionDigits: 0 }).format(amount || 0);

// ─── Status badge ─────────────────────────────────────────────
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
    <span className={`px-2 py-1 text-xs font-medium rounded-full border whitespace-nowrap ${cfg.color}`}>
      {cfg.label}
    </span>
  );
};

// ─── Main component ───────────────────────────────────────────
const AllReturnsTable = () => {
  const [returns, setReturns] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Decision dialog
  const [decisionOpen, setDecisionOpen] = useState(false);
  const [selectedReturn, setSelectedReturn] = useState(null);
  const [pendingDecision, setPendingDecision] = useState("");
  const [adminNote, setAdminNote] = useState("");

  // View dialog
  const [viewOpen, setViewOpen] = useState(false);
  const [viewReturn, setViewReturn] = useState(null);

  // ── Fetch ──────────────────────────────────────────────────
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

  // ── Filter ─────────────────────────────────────────────────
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

  // ── Decision handlers ──────────────────────────────────────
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

  // ── Rows ───────────────────────────────────────────────────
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

  // ── Columns ────────────────────────────────────────────────
  const columns = [
    {
      accessorKey: "id",
      header: "Return ID",
      cell: ({ row }) => <span className="text-xs text-gray-500 font-mono">...{row.original.id?.slice(-6)}</span>,
    },
    { accessorKey: "orderNumber", header: "Order #" },
    { accessorKey: "customer", header: "Customer" },
    { accessorKey: "vendor", header: "Vendor" },
    { accessorKey: "itemsCount", header: "Items" },
    { accessorKey: "reason", header: "Reason" },
    {
      accessorKey: "refundAmount",
      header: "Refund",
      cell: ({ row }) => <span className="font-semibold text-sm">{formatNaira(row.original.refundAmount)}</span>,
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
    {
      accessorKey: "createdAt",
      header: "Date",
      cell: ({ row }) => <span className="text-sm whitespace-nowrap">{formatDate(row.original.createdAt)}</span>,
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <button
            title="View Details"
            className="p-1 text-blue-600 hover:bg-blue-50 rounded"
            onClick={() => { setViewReturn(row.original._raw); setViewOpen(true); }}
          >
            <Eye size={17} />
          </button>
          {(row.original.status === "pending" || row.original.status === "vendor_review") && (
            <>
              <Button
                size="sm"
                className="bg-green-600 hover:bg-green-700 text-white h-7 px-2 text-xs flex items-center gap-1"
                onClick={() => openDecision(row.original._raw, "approve")}
              >
                <CheckCircle size={11} /> Approve
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="text-red-600 border-red-200 hover:bg-red-50 h-7 px-2 text-xs flex items-center gap-1"
                onClick={() => openDecision(row.original._raw, "reject")}
              >
                <XCircle size={11} /> Reject
              </Button>
            </>
          )}
        </div>
      ),
    },
  ];

  if (isLoading) return <Loader />;
  if (error) return (
    <div className="p-6">
      <p className="text-red-500 mb-4">{error}</p>
      <Button onClick={fetchReturns} variant="outline">Retry</Button>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-6 lg:p-8">
      {/* Header */}
      <div className="p-6 mb-6 rounded-xl bg-white border border-gray-100 flex flex-wrap items-center gap-4">
        <RefreshCcw size={22} className="text-blue-500" />
        <h2 className="text-xl font-bold">Returns</h2>
        <span className="px-2 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-700">
          {returns.length}
        </span>
        {countByStatus("pending") > 0 && (
          <span
            className="px-2 py-1 text-xs font-medium rounded-full bg-amber-100 text-amber-700 cursor-pointer hover:bg-amber-200 transition-colors"
            onClick={() => setTab(1)}
          >
            {countByStatus("pending")} pending
          </span>
        )}
      </div>

      {/* Tabs + Search */}
      <div className="mb-6 rounded-xl bg-white border border-gray-100 overflow-hidden">
        <div className="flex overflow-x-auto border-b border-gray-100 px-4">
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
              className={`whitespace-nowrap px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                tab === i
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="p-4 relative">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              placeholder="Search by customer, vendor, reason or ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <div className="p-12 rounded-xl bg-white border border-gray-100 text-center">
          <RefreshCcw size={40} className="text-gray-400 mx-auto mb-4" />
          <p className="text-gray-500">No returns found.</p>
        </div>
      ) : (
        <div className="rounded-xl border border-gray-100 bg-white overflow-hidden">
          <DataTable columns={columns} data={rows} searchKey="reason" />
        </div>
      )}

      {/* Decision Dialog */}
      <Dialog open={decisionOpen} onOpenChange={setDecisionOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {pendingDecision === "approve" ? "Approve Return Request" : "Reject Return Request"}
            </DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p className="text-sm text-gray-500 mb-4">
              {pendingDecision === "approve"
                ? "This will approve the return and initiate the refund process."
                : "This will reject the return request. Please provide a reason for the customer."}
            </p>
            <div className="space-y-2">
              <label className="text-sm font-medium">
                {pendingDecision === "approve" ? "Admin Note (optional)" : "Rejection Reason (required)"}
              </label>
              <textarea
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                className="w-full p-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 min-h-[100px] text-sm"
                placeholder={pendingDecision === "approve" ? "Add a note..." : "Reason for rejection..."}
              />
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setDecisionOpen(false)}>
              Cancel
            </Button>
            <Button
              className={pendingDecision === "approve" ? "bg-green-600 hover:bg-green-700 text-white" : "bg-red-600 hover:bg-red-700 text-white"}
              onClick={handleConfirmDecision}
              disabled={isSubmitting || (pendingDecision === "reject" && !adminNote.trim())}
            >
              {isSubmitting ? "Processing..." : pendingDecision === "approve" ? "Approve" : "Reject"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* View Dialog */}
      <Dialog open={viewOpen} onOpenChange={setViewOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Return Details</DialogTitle>
          </DialogHeader>
          {viewReturn && (
            <div className="flex flex-col gap-4 py-4 max-h-[70vh] overflow-y-auto pr-2">
              {[
                { label: "Return ID", value: viewReturn._id },
                { label: "Order #", value: viewReturn.orderId?.orderNumber || viewReturn.orderId?.slice?.(-6) },
                { label: "Customer", value: viewReturn.customerId?.name },
                { label: "Vendor", value: viewReturn.vendorId?.name },
                { label: "Items Count", value: viewReturn.items?.length },
                { label: "Reason", value: viewReturn.reason },
                { label: "Refund Amount", value: formatNaira(viewReturn.refundAmount) },
                { label: "Status", value: viewReturn.status },
                { label: "Admin Note", value: viewReturn.adminNote || "None" },
                { label: "Date", value: formatDate(viewReturn.createdAt) },
              ].map(({ label, value }) => (
                <div key={label}>
                  <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold">{label}</p>
                  <p className="text-sm font-medium mt-1">{value || "N/A"}</p>
                </div>
              ))}
            </div>
          )}
          <div className="flex justify-end mt-2">
            <Button variant="outline" onClick={() => setViewOpen(false)}>Close</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AllReturnsTable;
