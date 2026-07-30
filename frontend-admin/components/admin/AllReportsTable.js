import React, { useEffect, useState } from "react";
import { format } from "date-fns";
import InlineAlert from "@/components/common/InlineAlert";
import { Search, Eye, Flag, Loader2 } from "lucide-react";

import axiosInstance from "@/utils/axiosInstance";
import Loader from "./layout/Loader";

import { DataTable } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const formatDate = (date) => {
  if (!date) return "N/A";
  try { return format(new Date(date), "MMM dd, yyyy"); }
  catch { return "N/A"; }
};

const STATUS_CONFIG = {
  pending:    { label: "Pending",    className: "bg-amber-100 text-amber-800 border-amber-200" },
  reviewed:   { label: "Reviewed",  className: "bg-blue-100 text-blue-800 border-blue-200" },
  actioned:   { label: "Actioned",  className: "bg-green-100 text-green-800 border-green-200" },
  dismissed:  { label: "Dismissed", className: "bg-gray-100 text-gray-800 border-gray-200" },
};

const StatusBadge = ({ status }) => {
  const cfg = STATUS_CONFIG[status] || { label: status || "Unknown", className: "bg-gray-100 text-gray-800 border-gray-200" };
  return (
    <span className={`inline-flex items-center px-1.5 py-0 rounded text-[7px] sm:text-xs font-medium border ${cfg.className}`}>
      {cfg.label}
    </span>
  );
};

const AllReportsTable = () => {
  const [reports, setReports] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [alert, setAlert] = useState(null);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);
  const [pendingStatus, setPendingStatus] = useState("");
  const [adminNote, setAdminNote] = useState("");

  const [viewOpen, setViewOpen] = useState(false);
  const [viewReport, setViewReport] = useState(null);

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
      setAlert({ type: "success", message: `Report marked as ${pendingStatus}.` });
      setConfirmOpen(false);
      fetchReports();
    } catch (err) {
      setAlert({ type: "error", message: err.response?.data?.message || "Action failed." });
    } finally {
      setIsSubmitting(false);
    }
  };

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

  // ─── Desktop columns ──────────────────────────────────────────
  const columns = [
    {
      accessorKey: "id",
      header: "ID",
      cell: ({ row }) => (
        <span className="text-xs font-mono text-gray-400">…{row.original.id.slice(-6)}</span>
      ),
    },
    { accessorKey: "reporter", header: "Reporter", cell: ({ row }) => <span className="text-sm">{row.original.reporter}</span> },
    { accessorKey: "targetName", header: "Target", cell: ({ row }) => <span className="text-sm">{row.original.targetName}</span> },
    { accessorKey: "targetType", header: "Type", cell: ({ row }) => <span className="text-sm">{row.original.targetType}</span> },
    { accessorKey: "reason", header: "Reason", cell: ({ row }) => <span className="text-sm truncate max-w-[120px]">{row.original.reason}</span> },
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
      cell: ({ row }) => {
        const r = row.original._raw;
        return (
          <div className="flex flex-wrap items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-blue-600 hover:text-blue-800 hover:bg-blue-50"
              title="View Details"
              onClick={() => { setViewReport(r); setViewOpen(true); }}
            >
              <Eye className="h-4 w-4" />
            </Button>
            {r.status === "pending" && (
              <>
                <Button size="sm" className="h-7 text-xs px-2 bg-blue-600 hover:bg-blue-700 text-white rounded" onClick={() => openConfirm(r, "reviewed")}>
                  Review
                </Button>
                <Button size="sm" variant="destructive" className="h-7 text-xs px-2 rounded" onClick={() => openConfirm(r, "actioned")}>
                  Action
                </Button>
                <Button size="sm" variant="outline" className="h-7 text-xs px-2 rounded" onClick={() => openConfirm(r, "dismissed")}>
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
    <div className="p-2">
      <p className="text-sm text-red-500 mb-1">{error}</p>
      <Button onClick={fetchReports} variant="outline" size="sm" className="h-7 text-xs px-3">Retry</Button>
    </div>
  );

  return (
    <div className="p-1 sm:p-2 md:p-3 bg-gray-50 min-h-screen space-y-1 sm:space-y-2">
      {/* ── Header ── */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-2 bg-white rounded border border-gray-100 shadow-sm">
        <div className="flex items-center gap-2">
          <Flag className="h-4 w-4 text-red-500" />
          <h2 className="text-sm font-bold">Reports</h2>
          <Badge variant="secondary" className="text-xs">{reports.length}</Badge>
          {countByStatus("pending") > 0 && (
            <span
              className="text-xs bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full cursor-pointer hover:bg-amber-200 transition-colors"
              onClick={() => setTab("pending")}
            >
              {countByStatus("pending")} pending
            </span>
          )}
        </div>
      </div>

      <InlineAlert type={alert?.type} message={alert?.message} onClose={() => setAlert(null)} />

      {/* ── Tabs + Search ── */}
      <div className="bg-white rounded border border-gray-100 shadow-sm overflow-hidden">
        <div className="border-b border-gray-100 px-2 pt-1.5 flex flex-wrap gap-1">
          {["all", "pending", "reviewed", "actioned", "dismissed"].map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-2 py-1 text-xs font-medium border-b-2 outline-none transition-colors ${
                tab === t ? "border-blue-600 text-blue-600" : "border-transparent text-gray-500 hover:text-gray-700"
              }`}
            >
              {t === "all" ? `All (${reports.length})` : `${t.charAt(0).toUpperCase() + t.slice(1)} (${countByStatus(t)})`}
            </button>
          ))}
        </div>
        <div className="p-1.5">
          <div className="relative max-w-sm">
            <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
            <Input
              type="search"
              placeholder="Search..."
              className="pl-7 h-7 text-sm rounded border-0 focus-visible:ring-0"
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
            <Flag className="h-5 w-5 text-gray-300 mx-auto" />
            <p className="text-xs text-gray-400 mt-1">No reports found.</p>
          </div>
        ) : (
          filtered.map((report) => (
            <div key={report._id} className="bg-white rounded border border-gray-100 p-3 shadow-sm space-y-1.5">
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-semibold text-sm">{report.reporter?.name || report.reporterName || "Unknown"}</p>
                  <p className="text-xs text-gray-500">Target: {report.targetId?.name || report.targetName || "N/A"}</p>
                </div>
                <StatusBadge status={report.status} />
              </div>
              <div className="grid grid-cols-2 gap-1 text-xs text-gray-600">
                <span>Type: {report.targetType || "N/A"}</span>
                <span>Date: {formatDate(report.createdAt)}</span>
                <span className="col-span-2">Reason: <span className="font-medium">{report.reason || "N/A"}</span></span>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-1 pt-1 border-t border-gray-50">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 text-blue-600 hover:text-blue-800 hover:bg-blue-50"
                  title="View Details"
                  onClick={() => { setViewReport(report); setViewOpen(true); }}
                >
                  <Eye className="h-3.5 w-3.5" />
                </Button>
                {report.status === "pending" && (
                  <>
                    <Button size="sm" className="h-6 text-[10px] px-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded" onClick={() => openConfirm(report, "reviewed")}>
                      Review
                    </Button>
                    <Button size="sm" variant="destructive" className="h-6 text-[10px] px-1.5 rounded" onClick={() => openConfirm(report, "actioned")}>
                      Action
                    </Button>
                    <Button size="sm" variant="outline" className="h-6 text-[10px] px-1.5 rounded" onClick={() => openConfirm(report, "dismissed")}>
                      Dismiss
                    </Button>
                  </>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* ─── DESKTOP TABLE (hidden on mobile) ─── */}
      <div className="hidden md:block bg-white rounded border border-gray-100 shadow-sm overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-6 text-center">
            <Flag className="h-8 w-8 text-gray-300 mx-auto" />
            <p className="text-sm text-gray-400 mt-1">No reports found.</p>
          </div>
        ) : (
          <DataTable columns={columns} data={rows} searchKey="reason" />
        )}
      </div>

      {/* ── Confirm Dialog – responsive ── */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="max-w-sm sm:max-w-md p-3 md:p-4">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold">
              {pendingStatus === "reviewed" && "Mark as Reviewed"}
              {pendingStatus === "actioned" && "Action this Report"}
              {pendingStatus === "dismissed" && "Dismiss this Report"}
            </DialogTitle>
          </DialogHeader>
          <div className="my-2">
            <p className="text-xs text-gray-500 mb-1">
              {pendingStatus === "dismissed"
                ? "Dismiss with optional note."
                : "Add a note explaining the action."}
            </p>
            <textarea
              className="w-full min-h-[60px] p-2 text-sm border border-gray-300 rounded outline-none focus:ring-1 focus:ring-blue-500"
              placeholder="Admin Note (optional)"
              value={adminNote}
              onChange={(e) => setAdminNote(e.target.value)}
              rows={2}
            />
          </div>
          <div className="flex justify-end gap-2 mt-1">
            <Button variant="outline" size="sm" onClick={() => setConfirmOpen(false)}>Cancel</Button>
            <Button
              variant={pendingStatus === "dismissed" ? "secondary" : pendingStatus === "actioned" ? "destructive" : "default"}
              size="sm"
              onClick={handleConfirmAction}
              disabled={isSubmitting}
            >
              {isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" />}
              Confirm
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── View Dialog – responsive ── */}
      <Dialog open={viewOpen} onOpenChange={setViewOpen}>
        <DialogContent className="max-w-sm sm:max-w-md p-3 md:p-4">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold">Report Details</DialogTitle>
          </DialogHeader>
          {viewReport && (
            <div className="flex flex-col gap-1.5 my-1">
              {[
                { label: "Reporter", value: viewReport.reporter?.name || viewReport.reporterName },
                { label: "Target", value: viewReport.targetId?.name || viewReport.targetName },
                { label: "Type", value: viewReport.targetType },
                { label: "Reason", value: viewReport.reason },
                { label: "Status", value: viewReport.status },
                { label: "Admin Note", value: viewReport.adminNote || "None" },
                { label: "Date", value: formatDate(viewReport.createdAt) },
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

export default AllReportsTable;