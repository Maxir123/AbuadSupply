import React, { useEffect, useState } from "react";
import {
  Box, Paper, Typography, Button, TextField, Tooltip,
  IconButton, Dialog, DialogTitle, DialogContent, DialogActions,
  Chip, InputAdornment, CircularProgress, Tabs, Tab,
  useMediaQuery, useTheme, Card, CardContent,
} from "@mui/material";
import { DataGrid } from "@mui/x-data-grid";
import { AiOutlineSearch, AiOutlineEye } from "react-icons/ai";
import { HiOutlineReceiptRefund } from "react-icons/hi";
import { FaCheckCircle, FaTimesCircle } from "react-icons/fa";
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

const formatNaira = (amount) =>
  new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", minimumFractionDigits: 0 }).format(amount || 0);

// ─── Status badge ─────────────────────────────────────────────
const STATUS_CONFIG = {
  pending:        { label: "Pending",         color: "warning" },
  vendor_review:  { label: "Vendor Review",   color: "info"    },
  approved:       { label: "Approved",        color: "success" },
  rejected:       { label: "Rejected",        color: "error"   },
  completed:      { label: "Completed",       color: "success" },
  cancelled:      { label: "Cancelled",       color: "default" },
};

const StatusBadge = ({ status }) => {
  const cfg = STATUS_CONFIG[status] || { label: status || "Unknown", color: "default" };
  return <Chip label={cfg.label} size="small" color={cfg.color} variant="outlined" />;
};

// ─── Mobile card ──────────────────────────────────────────────
const MobileReturnCard = ({ ret, onDecision }) => (
  <Card sx={{ mb: 2, borderRadius: 2, boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}>
    <CardContent sx={{ p: 2 }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", mb: 1 }}>
        <Typography variant="caption" color="text.secondary" fontFamily="monospace">...{ret._id?.slice(-6)}</Typography>
        <StatusBadge status={ret.status} />
      </Box>
      <Typography variant="body2">Order #: {ret.orderId?.orderNumber || ret.orderId?.slice(-6) || "N/A"}</Typography>
      <Typography variant="body2" color="text.secondary">Customer: {ret.customerId?.name || "N/A"}</Typography>
      <Typography variant="body2" color="text.secondary">Vendor: {ret.vendorId?.name || "N/A"}</Typography>
      <Typography variant="body2" color="text.secondary">Reason: {ret.reason}</Typography>
      <Typography variant="body2" color="text.secondary">Refund: {formatNaira(ret.refundAmount)}</Typography>
      <Typography variant="body2" color="text.secondary">Date: {formatDate(ret.createdAt)}</Typography>
      {(ret.status === "pending" || ret.status === "vendor_review") && (
        <Box sx={{ display: "flex", gap: 1, mt: 1.5 }}>
          <Button size="small" variant="contained" color="success" onClick={() => onDecision(ret, "approve")}>
            Approve
          </Button>
          <Button size="small" variant="outlined" color="error" onClick={() => onDecision(ret, "reject")}>
            Reject
          </Button>
        </Box>
      )}
    </CardContent>
  </Card>
);

// ─── Main component ───────────────────────────────────────────
const AllReturnsTable = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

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
      field: "id", headerName: "Return ID", minWidth: 100, flex: 0.7,
      renderCell: ({ value }) => <Typography variant="caption" color="text.secondary">...{value.slice(-6)}</Typography>,
    },
    { field: "orderNumber", headerName: "Order #", minWidth: 100, flex: 0.8 },
    { field: "customer", headerName: "Customer", minWidth: 140, flex: 1 },
    { field: "vendor", headerName: "Vendor", minWidth: 140, flex: 1 },
    { field: "itemsCount", headerName: "Items", minWidth: 70, flex: 0.5 },
    { field: "reason", headerName: "Reason", minWidth: 180, flex: 1.3 },
    {
      field: "refundAmount", headerName: "Refund", minWidth: 120, flex: 0.8,
      renderCell: ({ value }) => <Typography variant="body2" fontWeight={600}>{formatNaira(value)}</Typography>,
    },
    {
      field: "status", headerName: "Status", minWidth: 130, flex: 0.9,
      renderCell: ({ value }) => <StatusBadge status={value} />,
    },
    {
      field: "createdAt", headerName: "Date", minWidth: 110, flex: 0.8,
      renderCell: ({ value }) => formatDate(value),
    },
    {
      field: "actions", headerName: "Actions", minWidth: 200, flex: 1.4, sortable: false,
      renderCell: ({ row }) => (
        <Box sx={{ display: "flex", gap: 0.5, alignItems: "center" }}>
          <Tooltip title="View Details">
            <IconButton size="small" color="info" onClick={() => { setViewReturn(row._raw); setViewOpen(true); }}>
              <AiOutlineEye size={17} />
            </IconButton>
          </Tooltip>
          {(row.status === "pending" || row.status === "vendor_review") && (
            <>
              <Button size="small" variant="contained" color="success"
                sx={{ textTransform: "none", fontSize: "0.7rem", px: 1, minWidth: 0 }}
                startIcon={<FaCheckCircle size={11} />}
                onClick={() => openDecision(row._raw, "approve")}>
                Approve
              </Button>
              <Button size="small" variant="outlined" color="error"
                sx={{ textTransform: "none", fontSize: "0.7rem", px: 1, minWidth: 0 }}
                startIcon={<FaTimesCircle size={11} />}
                onClick={() => openDecision(row._raw, "reject")}>
                Reject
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
      <Button onClick={fetchReturns} sx={{ mt: 2 }} variant="outlined">Retry</Button>
    </Box>
  );

  return (
    <Box sx={{ p: { xs: 2, sm: 3, md: 4 }, bgcolor: "#f5f5f5", minHeight: "100vh" }}>

      {/* Header */}
      <Paper elevation={0} sx={{ p: 3, mb: 3, borderRadius: 3, bgcolor: "white", border: "1px solid #f1f5f9" }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
          <HiOutlineReceiptRefund size={22} color="#3b82f6" />
          <Typography variant="h5" fontWeight="bold">Returns</Typography>
          <Chip label={returns.length} size="small" color="primary" />
          {countByStatus("pending") > 0 && (
            <Chip
              label={`${countByStatus("pending")} pending`}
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
          textColor="primary" indicatorColor="primary" variant="scrollable" scrollButtons="auto"
          sx={{ px: 2, borderBottom: "1px solid #f1f5f9" }}
        >
          <Tab label={`All (${returns.length})`} />
          <Tab label={`Pending (${countByStatus("pending")})`} />
          <Tab label={`Vendor Review (${countByStatus("vendor_review")})`} />
          <Tab label={`Approved (${countByStatus("approved")})`} />
          <Tab label={`Rejected (${countByStatus("rejected")})`} />
          <Tab label={`Completed (${countByStatus("completed")})`} />
        </Tabs>
        <Box sx={{ p: 2 }}>
          <TextField
            fullWidth variant="outlined" size="small"
            placeholder="Search by customer, vendor, reason or ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            InputProps={{
              startAdornment: <InputAdornment position="start"><AiOutlineSearch size={18} color="#9ca3af" /></InputAdornment>,
              sx: { borderRadius: 2 },
            }}
          />
        </Box>
      </Paper>

      {/* Table / Cards */}
      {filtered.length === 0 ? (
        <Paper elevation={0} sx={{ p: 6, borderRadius: 3, bgcolor: "white", border: "1px solid #f1f5f9", textAlign: "center" }}>
          <HiOutlineReceiptRefund size={40} color="#9ca3af" />
          <Typography color="text.secondary" mt={2}>No returns found.</Typography>
        </Paper>
      ) : isMobile ? (
        <Box>
          {filtered.map((r) => <MobileReturnCard key={r._id} ret={r} onDecision={openDecision} />)}
        </Box>
      ) : (
        <Paper elevation={0} sx={{ borderRadius: 3, border: "1px solid #f1f5f9", bgcolor: "white", overflow: "hidden" }}>
          <DataGrid
            rows={rows} columns={columns}
            pageSize={10} rowsPerPageOptions={[10, 25, 50]}
            autoHeight disableSelectionOnClick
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

      {/* Decision Dialog */}
      <Dialog open={decisionOpen} onClose={() => setDecisionOpen(false)} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle fontWeight="bold">
          {pendingDecision === "approve" ? "Approve Return Request" : "Reject Return Request"}
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" mb={2}>
            {pendingDecision === "approve"
              ? "This will approve the return and initiate the refund process."
              : "This will reject the return request. Please provide a reason for the customer."}
          </Typography>
          <TextField
            label={pendingDecision === "approve" ? "Admin Note (optional)" : "Rejection Reason (required)"}
            value={adminNote}
            onChange={(e) => setAdminNote(e.target.value)}
            fullWidth multiline rows={3} variant="outlined"
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2, gap: 1 }}>
          <Button onClick={() => setDecisionOpen(false)} variant="outlined">Cancel</Button>
          <Button
            onClick={handleConfirmDecision}
            variant="contained"
            color={pendingDecision === "approve" ? "success" : "error"}
            disabled={isSubmitting || (pendingDecision === "reject" && !adminNote.trim())}
          >
            {isSubmitting ? <CircularProgress size={18} /> : pendingDecision === "approve" ? "Approve" : "Reject"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* View Dialog */}
      <Dialog open={viewOpen} onClose={() => setViewOpen(false)} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle fontWeight="bold">Return Details</DialogTitle>
        <DialogContent>
          {viewReturn && (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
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

export default AllReturnsTable;
