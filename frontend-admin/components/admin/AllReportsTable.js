import React, { useEffect, useState } from "react";
import {
  Box, Paper, Typography, Button, TextField, Tooltip,
  IconButton, Dialog, DialogTitle, DialogContent, DialogActions,
  Chip, InputAdornment, CircularProgress, Tabs, Tab,
  useMediaQuery, useTheme, Card, CardContent,
} from "@mui/material";
import { DataGrid } from "@mui/x-data-grid";
import { AiOutlineSearch, AiOutlineEye } from "react-icons/ai";
import { MdOutlineFlag, MdCheckCircle, MdCancel, MdGavel } from "react-icons/md";
import { format } from "date-fns";
import { toast } from "react-toastify";
import axiosInstance from "@/utils/axiosInstance";
import Loader from "./layout/Loader";

// ─── Helpers ──────────────────────────────────────────────────
const formatDate = (date) => {
  if (!date) return "N/A";
  try { return format(new Date(date), "MMM dd, yyyy"); }
  catch { return "N/A"; }
};

// ─── Status badge ─────────────────────────────────────────────
const STATUS_CONFIG = {
  pending:    { label: "Pending",    color: "warning" },
  reviewed:   { label: "Reviewed",  color: "info"    },
  actioned:   { label: "Actioned",  color: "success" },
  dismissed:  { label: "Dismissed", color: "default" },
};

const StatusBadge = ({ status }) => {
  const cfg = STATUS_CONFIG[status] || { label: status || "Unknown", color: "default" };
  return <Chip label={cfg.label} size="small" color={cfg.color} variant="outlined" />;
};

// ─── Mobile card ──────────────────────────────────────────────
const MobileReportCard = ({ report, onAction }) => (
  <Card sx={{ mb: 2, borderRadius: 2, boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}>
    <CardContent sx={{ p: 2 }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", mb: 1 }}>
        <Typography variant="subtitle2" fontWeight="bold">
          {report.reporter}
        </Typography>
        <StatusBadge status={report.status} />
      </Box>
      <Typography variant="body2" color="text.secondary">Target: {report.targetName}</Typography>
      <Typography variant="body2" color="text.secondary">Type: {report.targetType}</Typography>
      <Typography variant="body2" color="text.secondary">Reason: {report.reason}</Typography>
      <Typography variant="body2" color="text.secondary">Date: {formatDate(report.createdAt)}</Typography>
      {report.status === "pending" && (
        <Box sx={{ display: "flex", gap: 1, mt: 1.5, flexWrap: "wrap" }}>
          <Button size="small" variant="contained" color="info" onClick={() => onAction(report, "reviewed")}>Mark Reviewed</Button>
          <Button size="small" variant="contained" color="error" onClick={() => onAction(report, "actioned")}>Action</Button>
          <Button size="small" variant="outlined" onClick={() => onAction(report, "dismissed")}>Dismiss</Button>
        </Box>
      )}
    </CardContent>
  </Card>
);

// ─── Main component ───────────────────────────────────────────
const AllReportsTable = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  const [reports, setReports] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState(0);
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
  const TAB_STATUSES = [null, "pending", "reviewed", "actioned", "dismissed"];

  const filtered = reports.filter((r) => {
    const statusOk = !TAB_STATUSES[tab] || r.status === TAB_STATUSES[tab];
    const q = searchQuery.toLowerCase();
    const searchOk = !q ||
      (r.reporter || "").toLowerCase().includes(q) ||
      (r.reason || "").toLowerCase().includes(q) ||
      (r.targetName || "").toLowerCase().includes(q);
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
      field: "id", headerName: "ID", minWidth: 100, flex: 0.6,
      renderCell: ({ value }) => (
        <Typography variant="caption" color="text.secondary">...{value.slice(-6)}</Typography>
      ),
    },
    { field: "reporter", headerName: "Reporter", minWidth: 140, flex: 1 },
    { field: "targetName", headerName: "Target", minWidth: 160, flex: 1.2 },
    { field: "targetType", headerName: "Type", minWidth: 100, flex: 0.7 },
    { field: "reason", headerName: "Reason", minWidth: 180, flex: 1.5 },
    {
      field: "status", headerName: "Status", minWidth: 120, flex: 0.8,
      renderCell: ({ value }) => <StatusBadge status={value} />,
    },
    {
      field: "createdAt", headerName: "Date", minWidth: 120, flex: 0.8,
      renderCell: ({ value }) => formatDate(value),
    },
    {
      field: "actions", headerName: "Actions", minWidth: 230, flex: 1.8, sortable: false,
      renderCell: ({ row }) => (
        <Box sx={{ display: "flex", gap: 0.5, flexWrap: "wrap", alignItems: "center" }}>
          <Tooltip title="View Details">
            <IconButton size="small" color="info" onClick={() => { setViewReport(row._raw); setViewOpen(true); }}>
              <AiOutlineEye size={17} />
            </IconButton>
          </Tooltip>
          {row.status === "pending" && (
            <>
              <Button size="small" variant="contained" color="info"
                sx={{ textTransform: "none", fontSize: "0.7rem", px: 1, minWidth: 0 }}
                onClick={() => openConfirm(row._raw, "reviewed")}>
                Reviewed
              </Button>
              <Button size="small" variant="contained" color="error"
                sx={{ textTransform: "none", fontSize: "0.7rem", px: 1, minWidth: 0 }}
                onClick={() => openConfirm(row._raw, "actioned")}>
                Action
              </Button>
              <Button size="small" variant="outlined"
                sx={{ textTransform: "none", fontSize: "0.7rem", px: 1, minWidth: 0 }}
                onClick={() => openConfirm(row._raw, "dismissed")}>
                Dismiss
              </Button>
            </>
          )}
        </Box>
      ),
    },
  ];

  if (isLoading) return <Loader />;
  if (error) return (
    <Box sx={{ p: 3 }}>
      <Typography color="error">{error}</Typography>
      <Button onClick={fetchReports} sx={{ mt: 2 }} variant="outlined">Retry</Button>
    </Box>
  );

  return (
    <Box sx={{ p: { xs: 2, sm: 3, md: 4 }, bgcolor: "#f5f5f5", minHeight: "100vh" }}>

      {/* Header */}
      <Paper elevation={0} sx={{ p: 3, mb: 3, borderRadius: 3, bgcolor: "white", border: "1px solid #f1f5f9" }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
          <MdOutlineFlag size={22} color="#ef4444" />
          <Typography variant="h5" fontWeight="bold">Reports</Typography>
          <Chip label={reports.length} size="small" color="primary" />
          {countByStatus("pending") > 0 && (
            <Chip
              label={`${countByStatus("pending")} pending review`}
              size="small" color="warning"
              onClick={() => setTab(1)} sx={{ cursor: "pointer" }}
            />
          )}
        </Box>
      </Paper>

      {/* Tabs + Search */}
      <Paper elevation={0} sx={{ mb: 3, borderRadius: 3, bgcolor: "white", border: "1px solid #f1f5f9", overflow: "hidden" }}>
        <Tabs
          value={tab} onChange={(_, v) => setTab(v)}
          textColor="primary" indicatorColor="primary"
          sx={{ px: 2, borderBottom: "1px solid #f1f5f9" }}
        >
          <Tab label={`All (${reports.length})`} />
          <Tab label={`Pending (${countByStatus("pending")})`} />
          <Tab label={`Reviewed (${countByStatus("reviewed")})`} />
          <Tab label={`Actioned (${countByStatus("actioned")})`} />
          <Tab label={`Dismissed (${countByStatus("dismissed")})`} />
        </Tabs>
        <Box sx={{ p: 2 }}>
          <TextField
            fullWidth variant="outlined" size="small"
            placeholder="Search by reporter, target, or reason..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <AiOutlineSearch size={18} color="#9ca3af" />
                </InputAdornment>
              ),
              sx: { borderRadius: 2 },
            }}
          />
        </Box>
      </Paper>

      {/* Table / Cards */}
      {filtered.length === 0 ? (
        <Paper elevation={0} sx={{ p: 6, borderRadius: 3, bgcolor: "white", border: "1px solid #f1f5f9", textAlign: "center" }}>
          <MdOutlineFlag size={40} color="#9ca3af" />
          <Typography color="text.secondary" mt={2}>No reports found.</Typography>
        </Paper>
      ) : isMobile ? (
        <Box>
          {filtered.map((r) => (
            <MobileReportCard
              key={r._id}
              report={{ ...r, reporter: r.reporter?.name || r.reporterName || "Unknown", targetName: r.targetId?.name || r.targetName || "N/A" }}
              onAction={openConfirm}
            />
          ))}
        </Box>
      ) : (
        <Paper elevation={0} sx={{ borderRadius: 3, border: "1px solid #f1f5f9", bgcolor: "white", overflow: "hidden" }}>
          <DataGrid
            rows={rows}
            columns={columns}
            pageSize={10}
            rowsPerPageOptions={[10, 25, 50]}
            autoHeight
            disableSelectionOnClick
            getRowHeight={() => "auto"}
            sx={{
              border: "none",
              "& .MuiDataGrid-columnHeaders": { backgroundColor: "#fafafa", borderBottom: "1px solid #e5e7eb", fontSize: "0.82rem", fontWeight: 700 },
              "& .MuiDataGrid-cell": { borderBottom: "1px solid #f3f4f6", py: 1, alignItems: "center" },
              "& .MuiDataGrid-row:hover": { backgroundColor: "#f9fafb" },
            }}
          />
        </Paper>
      )}

      {/* Confirmation Dialog */}
      <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle fontWeight="bold">
          {pendingStatus === "reviewed" && "Mark as Reviewed"}
          {pendingStatus === "actioned" && "Action this Report"}
          {pendingStatus === "dismissed" && "Dismiss this Report"}
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" mb={2}>
            {pendingStatus === "dismissed"
              ? "This report will be marked as dismissed. Add an optional note."
              : "Please add a note explaining the action taken."}
          </Typography>
          <TextField
            label="Admin Note (optional)"
            value={adminNote}
            onChange={(e) => setAdminNote(e.target.value)}
            fullWidth multiline rows={3}
            variant="outlined"
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2, gap: 1 }}>
          <Button onClick={() => setConfirmOpen(false)} variant="outlined">Cancel</Button>
          <Button onClick={handleConfirmAction} variant="contained"
            color={pendingStatus === "dismissed" ? "inherit" : pendingStatus === "actioned" ? "error" : "primary"}
            disabled={isSubmitting}>
            {isSubmitting ? <CircularProgress size={18} /> : "Confirm"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* View Details Dialog */}
      <Dialog open={viewOpen} onClose={() => setViewOpen(false)} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle fontWeight="bold">Report Details</DialogTitle>
        <DialogContent>
          {viewReport && (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
              {[
                { label: "Reporter", value: viewReport.reporter?.name || viewReport.reporterName },
                { label: "Target", value: viewReport.targetId?.name || viewReport.targetName },
                { label: "Target Type", value: viewReport.targetType },
                { label: "Reason", value: viewReport.reason },
                { label: "Status", value: viewReport.status },
                { label: "Admin Note", value: viewReport.adminNote || "None" },
                { label: "Date", value: formatDate(viewReport.createdAt) },
              ].map(({ label, value }) => (
                <Box key={label}>
                  <Typography variant="caption" color="text.secondary" sx={{ textTransform: "uppercase", letterSpacing: 0.5 }}>{label}</Typography>
                  <Typography variant="body2" fontWeight={600}>{value || "N/A"}</Typography>
                </Box>
              ))}
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setViewOpen(false)} variant="outlined">Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default AllReportsTable;
