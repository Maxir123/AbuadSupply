import React, { useEffect, useState } from "react";
import { format } from "date-fns";
import { toast } from "react-toastify";
import { Search, Eye, Flag, Loader2 } from "lucide-react";

import axiosInstance from "@/utils/axiosInstance";
import Loader from "./layout/Loader";

import { DataTable } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

// ─── Helpers ──────────────────────────────────────────────────
const formatDate = (date) => {
  if (!date) return "N/A";
  try { return format(new Date(date), "MMM dd, yyyy"); }
  catch { return "N/A"; }
};

// ─── Status badge ─────────────────────────────────────────────
const STATUS_CONFIG = {
  pending:    { label: "Pending",    className: "bg-amber-100 text-amber-800 border-amber-200" },
  reviewed:   { label: "Reviewed",  className: "bg-blue-100 text-blue-800 border-blue-200" },
  actioned:   { label: "Actioned",  className: "bg-green-100 text-green-800 border-green-200" },
  dismissed:  { label: "Dismissed", className: "bg-gray-100 text-gray-800 border-gray-200" },
};

const StatusBadge = ({ status }) => {
  const cfg = STATUS_CONFIG[status] || { label: status || "Unknown", className: "bg-gray-100 text-gray-800 border-gray-200" };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${cfg.className}`}>
      {cfg.label}
    </span>
  );
};

// ─── Main component ───────────────────────────────────────────
const AllReportsTable = () => {
  const [reports, setReports] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Confirm dialog state
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);
  const [pendingStatus, setPendingStatus] = useState("");
  const [adminNote, setAdminNote] = useState("");

  // View dialog state
  const [viewOpen, setViewOpen] = useState(false);
  const [viewReport, setViewReport] = useState(null);

  // ── Fetch ──────────────────────────────────────────────────
  const fetchReports = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const { data } = await axiosInstance.get("/api/admin/reports");
      setReports(data.reports || data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load reports.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchReports(); }, []);

  // ── Filter ─────────────────────────────────────────────────
  const filtered = reports.filter((r) => {
    const statusOk = tab === "all" || r.status === tab;
    const q = searchQuery.toLowerCase();
    const searchOk = !q ||
      (r.reporter?.name || r.reporterName || "").toLowerCase().includes(q) ||
      (r.reason || "").toLowerCase().includes(q) ||
      (r.targetId?.name || r.targetName || "").toLowerCase().includes(q);
    return statusOk && searchOk;
  });

  const countByStatus = (s) => reports.filter((r) => r.status === s).length;

  // ── Action handlers ────────────────────────────────────────
  const openConfirm = (report, status) => {
    setSelectedReport(report);
    setPendingStatus(status);
    setAdminNote("");
    setConfirmOpen(true);
  };

  const handleConfirmAction = async () => {
    if (!selectedReport) return;
    setIsSubmitting(true);
    try {
      await axiosInstance.put(`/api/admin/reports/${selectedReport._id}`, {
        status: pendingStatus,
        adminNote,
      });
      toast.success(`Report marked as ${pendingStatus}.`);
      setConfirmOpen(false);
      fetchReports();
    } catch (err) {
      toast.error(err.response?.data?.message || "Action failed.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Rows ───────────────────────────────────────────────────
  const rows = filtered.map((r) => ({
    id: r._id,
    reporter: r.reporter?.name || r.reporterName || "Unknown",
    targetName: r.targetId?.name || r.targetName || "N/A",
    targetType: r.targetType || "N/A",
    reason: r.reason || "N/A",
    status: r.status || "pending",
    createdAt: r.createdAt,
    _raw: r,
  }));

  // ── Columns ────────────────────────────────────────────────
  const columns = [
    {
      accessorKey: "id",
      header: "ID",
      cell: ({ row }) => (
        <span className="text-xs text-gray-500">...{row.original.id.slice(-6)}</span>
      ),
    },
    { accessorKey: "reporter", header: "Reporter" },
    { accessorKey: "targetName", header: "Target" },
    { accessorKey: "targetType", header: "Type" },
    { accessorKey: "reason", header: "Reason" },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
    {
      accessorKey: "createdAt",
      header: "Date",
      cell: ({ row }) => formatDate(row.original.createdAt),
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const r = row.original._raw;
        return (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-blue-600 hover:text-blue-800 hover:bg-blue-50"
              title="View Details"
              onClick={() => { setViewReport(r); setViewOpen(true); }}
            >
              <Eye className="h-4 w-4" />
            </Button>
            {r.status === "pending" && (
              <>
                <Button size="sm" className="h-7 text-xs bg-blue-600 hover:bg-blue-700 text-white" onClick={() => openConfirm(r, "reviewed")}>
                  Reviewed
                </Button>
                <Button size="sm" variant="destructive" className="h-7 text-xs" onClick={() => openConfirm(r, "actioned")}>
                  Action
                </Button>
                <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => openConfirm(r, "dismissed")}>
                  Dismiss
                </Button>
              </>
            )}
          </div>
        );
      },
    },
  ];

  if (isLoading) return <Loader />;
  if (error) return (
    <div className="p-6">
      <p className="text-red-500 mb-4">{error}</p>
      <Button onClick={fetchReports} variant="outline">Retry</Button>
    </div>
  );

  return (
    <div className="p-4 sm:p-6 md:p-8 bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="p-6 mb-6 bg-white rounded-xl border border-gray-100 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <Flag className="h-6 w-6 text-red-500" />
          <h2 className="text-xl font-bold">Reports</h2>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
            {reports.length}
          </span>
          {countByStatus("pending") > 0 && (
            <span 
              className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800 cursor-pointer hover:bg-amber-200 transition-colors"
              onClick={() => setTab("pending")}
            >
              {countByStatus("pending")} pending review
            </span>
          )}
        </div>
      </div>

      {/* Tabs + Search */}
      <div className="mb-6 bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="border-b border-gray-100 px-4 pt-2 flex flex-wrap gap-4">
          {["all", "pending", "reviewed", "actioned", "dismissed"].map(t => (
            <button 
              key={t}
              onClick={() => setTab(t)}
              className={`px-2 py-3 text-sm font-medium border-b-2 outline-none transition-colors ${tab === t ? "border-blue-600 text-blue-600" : "border-transparent text-gray-500 hover:text-gray-700"}`}
            >
              {t === "all" ? `All (${reports.length})` : `${t.charAt(0).toUpperCase() + t.slice(1)} (${countByStatus(t)})`}
            </button>
          ))}
        </div>
        <div className="p-4">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
            <Input
              type="search"
              placeholder="Search by reporter, target, or reason..."
              className="pl-9"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <div className="p-12 bg-white rounded-xl border border-gray-100 text-center shadow-sm">
          <Flag className="h-10 w-10 text-gray-400 mx-auto" />
          <p className="text-gray-500 mt-4">No reports found.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <DataTable columns={columns} data={rows} searchKey="reason" />
        </div>
      )}

      {/* Confirmation Dialog */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-bold">
              {pendingStatus === "reviewed" && "Mark as Reviewed"}
              {pendingStatus === "actioned" && "Action this Report"}
              {pendingStatus === "dismissed" && "Dismiss this Report"}
            </DialogTitle>
          </DialogHeader>
          <div className="my-4">
            <p className="text-sm text-gray-500 mb-4">
              {pendingStatus === "dismissed"
                ? "This report will be marked as dismissed. Add an optional note."
                : "Please add a note explaining the action taken."}
            </p>
            <textarea
              className="w-full min-h-[80px] p-3 text-sm border border-gray-300 rounded-md outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Admin Note (optional)"
              value={adminNote}
              onChange={(e) => setAdminNote(e.target.value)}
              rows={3}
            />
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>Cancel</Button>
            <Button 
              variant={pendingStatus === "dismissed" ? "secondary" : pendingStatus === "actioned" ? "destructive" : "default"}
              onClick={handleConfirmAction}
              disabled={isSubmitting}
            >
              {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Confirm
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* View Details Dialog */}
      <Dialog open={viewOpen} onOpenChange={setViewOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-bold">Report Details</DialogTitle>
          </DialogHeader>
          {viewReport && (
            <div className="flex flex-col gap-4 my-2">
              {[
                { label: "Reporter", value: viewReport.reporter?.name || viewReport.reporterName },
                { label: "Target", value: viewReport.targetId?.name || viewReport.targetName },
                { label: "Target Type", value: viewReport.targetType },
                { label: "Reason", value: viewReport.reason },
                { label: "Status", value: viewReport.status },
                { label: "Admin Note", value: viewReport.adminNote || "None" },
                { label: "Date", value: formatDate(viewReport.createdAt) },
              ].map(({ label, value }) => (
                <div key={label}>
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{label}</p>
                  <p className="text-sm font-medium mt-1">{value || "N/A"}</p>
                </div>
              ))}
            </div>
          )}
          <div className="flex justify-end mt-4">
            <Button variant="outline" onClick={() => setViewOpen(false)}>Close</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AllReportsTable;
