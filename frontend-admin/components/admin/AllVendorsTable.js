import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  Box, Paper, Typography, Button, TextField, Tooltip,
  IconButton, Dialog, DialogTitle, DialogContent, DialogActions,
  Card, CardContent, Divider, Chip, InputAdornment, CircularProgress,
  useMediaQuery, useTheme, Switch, Tabs, Tab, Alert,
} from "@mui/material";
import { DataGrid } from "@mui/x-data-grid";
import {
  AiOutlineDelete, AiOutlineEdit, AiOutlineEye, AiOutlineSearch,
} from "react-icons/ai";
import {
  FaCheckCircle, FaTimesCircle, FaClock, FaCrown,
  FaIdCard, FaGraduationCap, FaShieldAlt, FaBan,
} from "react-icons/fa";
import { MdVerified, MdPayment } from "react-icons/md";
import { format } from "date-fns";
import { toast } from "react-toastify";
import Image from "next/image";

import {
  fetchAllVendors, blockVendor, unblockVendor,
  fetchVendorById, updateVendor, deleteVendor,
  approveVendor, rejectVendor,
} from "@/redux/adminSlice";
import EditProductModal from "../common/ProductEditModal";
import Loader from "./layout/Loader";

// ─── Helpers ──────────────────────────────────────────────────
const formatNaira = (amount) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 0,
  }).format(amount || 0);

const formatDate = (date) => {
  if (!date) return "N/A";
  try { return format(new Date(date), "MMM dd, yyyy"); }
  catch { return "N/A"; }
};

const daysRemaining = (expiresAt) => {
  if (!expiresAt) return null;
  const diff = new Date(expiresAt) - new Date();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
};

// ─── Small badges ─────────────────────────────────────────────
const ApprovalBadge = ({ status }) => {
  const map = {
    approved: { label: "Approved",       color: "success" },
    pending:  { label: "Pending Review", color: "warning" },
    rejected: { label: "Rejected",       color: "error"   },
  };
  const cfg = map[status] || map.pending;
  return <Chip label={cfg.label} size="small" color={cfg.color} variant="outlined" />;
};

const SubBadge = ({ status }) => {
  const map = {
    active:   { label: "Active",   color: "success" },
    inactive: { label: "Inactive", color: "default" },
    expired:  { label: "Expired",  color: "error"   },
  };
  const cfg = map[status] || map.inactive;
  return <Chip label={cfg.label} size="small" color={cfg.color} variant="outlined" />;
};

// ─── Mobile card ──────────────────────────────────────────────
const MobileVendorCard = ({ vendor, onEdit, onDelete, onView, onStatusToggle, onApprove, onReject }) => {
  const approvalStatus = vendor.status || vendor.isApproved || "pending";

  return (
    <Card sx={{ mb: 2, borderRadius: 2, boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}>
      <CardContent sx={{ p: 2 }}>
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", mb: 1 }}>
          <Typography variant="subtitle1" fontWeight="bold">{vendor.name}</Typography>
          <ApprovalBadge status={approvalStatus} />
        </Box>
        <Typography variant="body2" color="text.secondary">Email: {vendor.email}</Typography>
        <Typography variant="body2" color="text.secondary">Phone: {vendor.phoneNumber}</Typography>
        <Typography variant="body2" color="text.secondary">Matric: {vendor.matricNumber || "N/A"}</Typography>
        <Typography variant="body2" color="text.secondary">Fee Paid: {vendor.registrationFeePaid ? "✅ Yes" : "❌ No"}</Typography>
        <Typography variant="body2" color="text.secondary">
          Joined: {formatDate(vendor.createdAt)}
        </Typography>

        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mt: 1.5 }}>
          <Chip
            label={vendor.isBlocked ? "Blocked" : "Active"}
            size="small"
            color={vendor.isBlocked ? "error" : "success"}
            variant="outlined"
          />
          <Switch
            checked={!vendor.isBlocked}
            onChange={() => onStatusToggle(vendor.id, vendor.isBlocked)}
            color="primary"
            size="small"
          />
        </Box>

        {/* Approve / Reject — only for pending vendors who paid */}
        {approvalStatus === "pending" && vendor.registrationFeePaid && (
          <Box sx={{ display: "flex", gap: 1, mt: 2 }}>
            <Button
              size="small"
              variant="contained"
              color="success"
              fullWidth
              onClick={() => onApprove(vendor.id)}
              startIcon={<FaCheckCircle size={12} />}
            >
              Approve
            </Button>
            <Button
              size="small"
              variant="outlined"
              color="error"
              fullWidth
              onClick={() => onReject(vendor.id)}
              startIcon={<FaTimesCircle size={12} />}
            >
              Reject
            </Button>
          </Box>
        )}

        <Box sx={{ display: "flex", gap: 1, justifyContent: "flex-end", mt: 1.5 }}>
          <Tooltip title="Edit">
            <IconButton size="small" color="primary" onClick={() => onEdit(vendor)}>
              <AiOutlineEdit size={18} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Delete">
            <IconButton size="small" color="error" onClick={() => onDelete(vendor.id)}>
              <AiOutlineDelete size={18} />
            </IconButton>
          </Tooltip>
          <Tooltip title="View">
            <IconButton size="small" color="info" onClick={() => onView(vendor.id)}>
              <AiOutlineEye size={18} />
            </IconButton>
          </Tooltip>
        </Box>
      </CardContent>
    </Card>
  );
};

// ─── Main component ───────────────────────────────────────────
const AllVendorsTable = () => {
  const theme   = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const dispatch = useDispatch();

  const { isLoading, error, adminInfo, vendors, singleVendor } =
    useSelector((state) => state.admin);

  // UI state
  const [tab,               setTab]               = useState(0);  // 0=All,1=Pending,2=Approved,3=Rejected
  const [searchQuery,       setSearchQuery]        = useState("");
  const [filteredVendors,   setFilteredVendors]    = useState([]);
  const [openViewModal,     setOpenViewModal]      = useState(false);
  const [openEditModal,     setOpenEditModal]      = useState(false);
  const [openDeleteDialog,  setOpenDeleteDialog]   = useState(false);
  const [openRejectDialog,  setOpenRejectDialog]   = useState(false);
  const [rejectReason,      setRejectReason]       = useState("");
  const [selectedVendorId,  setSelectedVendorId]   = useState(null);
  const [updatedVendor,     setUpdatedVendor]      = useState({ name: "", email: "", phoneNumber: "" });
  const [isSubmitting,      setIsSubmitting]       = useState(false);

  // Fetch on mount
  useEffect(() => {
    if (adminInfo) dispatch(fetchAllVendors());
  }, [dispatch, adminInfo]);

  // Filter by tab + search
  useEffect(() => {
    let list = [...(vendors || [])];

    // Tab filter
    const tabMap = { 1: "pending", 2: "approved", 3: "rejected" };
    if (tabMap[tab]) {
      list = list.filter((v) => {
        const s = v.status || v.isApproved || "pending";
        return s === tabMap[tab];
      });
    }

    // Search filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (v) =>
          (v.name?.toLowerCase() || "").includes(q) ||
          (v.email?.toLowerCase() || "").includes(q) ||
          (v._id?.toLowerCase() || "").includes(q) ||
          (v.matricNumber?.toLowerCase() || "").includes(q)
      );
    }

    setFilteredVendors(list);
  }, [vendors, tab, searchQuery]);

  // ── Tab counts ────────────────────────────────────────────
  const countByStatus = (s) =>
    (vendors || []).filter((v) => (v.status || v.isApproved || "pending") === s).length;

  const pendingCount  = countByStatus("pending");
  const approvedCount = countByStatus("approved");
  const rejectedCount = countByStatus("rejected");

  // ── Handlers ──────────────────────────────────────────────
  const handleVendorEdit = (vendor) => {
    setSelectedVendorId(vendor.id);
    setUpdatedVendor({ name: vendor.name, email: vendor.email, phoneNumber: vendor.phoneNumber });
    setOpenEditModal(true);
  };

  const handleUpdateVendor = async () => {
    setIsSubmitting(true);
    const result = await dispatch(updateVendor({ id: selectedVendorId, updatedVendor }));
    if (result.type === "admin/updateVendor/fulfilled") {
      toast.success("Vendor updated!");
      dispatch(fetchAllVendors());
      setOpenEditModal(false);
    } else {
      toast.error("Failed to update vendor.");
    }
    setIsSubmitting(false);
  };

  const handleDeleteVendor = async () => {
    setIsSubmitting(true);
    const result = await dispatch(deleteVendor(selectedVendorId));
    if (result.type === "admin/deleteVendor/fulfilled") {
      toast.success("Vendor deleted!");
      dispatch(fetchAllVendors());
    } else {
      toast.error("Failed to delete vendor.");
    }
    setOpenDeleteDialog(false);
    setIsSubmitting(false);
  };

  const handleStatusToggle = async (id, isBlocked) => {
    setIsSubmitting(true);
    const action = isBlocked ? unblockVendor : blockVendor;
    const result = await dispatch(action(id));
    const label  = isBlocked ? "unblocked" : "blocked";
    if (result.type?.endsWith("/fulfilled")) {
      toast.success(`Vendor ${label}!`);
      dispatch(fetchAllVendors());
    } else {
      toast.error(`Failed to ${label} vendor.`);
    }
    setIsSubmitting(false);
  };

  const handleViewVendor = async (vendorId) => {
    setIsSubmitting(true);
    const result = await dispatch(fetchVendorById(vendorId));
    if (result.type === "admin/fetchVendorById/fulfilled") {
      setOpenViewModal(true);
    } else {
      toast.error("Failed to fetch vendor details.");
    }
    setIsSubmitting(false);
  };

  // Approve
  const handleApprove = async (id) => {
    setIsSubmitting(true);
    const result = await dispatch(approveVendor(id));
    if (result.type?.endsWith("/fulfilled")) {
      toast.success("Vendor approved and notified!");
      dispatch(fetchAllVendors());
    } else {
      toast.error("Failed to approve vendor.");
    }
    setIsSubmitting(false);
  };

  // Open reject dialog
  const openRejectPrompt = (id) => {
    setSelectedVendorId(id);
    setRejectReason("");
    setOpenRejectDialog(true);
  };

  // Confirm reject
  const handleReject = async () => {
    if (!rejectReason.trim()) {
      toast.error("Please provide a rejection reason.");
      return;
    }
    setIsSubmitting(true);
    const result = await dispatch(rejectVendor({ id: selectedVendorId, reason: rejectReason }));
    if (result.type?.endsWith("/fulfilled")) {
      toast.success("Vendor rejected and notified.");
      dispatch(fetchAllVendors());
      setOpenRejectDialog(false);
    } else {
      toast.error("Failed to reject vendor.");
    }
    setIsSubmitting(false);
  };

  // ── DataGrid rows ─────────────────────────────────────────
  const rows = filteredVendors.map((v) => ({
    id:               v._id,
    createdAt:        v.createdAt,
    name:             v.name,
    email:            v.email,
    phoneNumber:      v.phoneNumber,
    matricNumber:     v.matricNumber,
    isBlocked:        v.isBlocked,
    approvalStatus:   v.status || v.isApproved || "pending",
    registrationFeePaid: v.registrationFeePaid,
    subStatus:        v.subscription?.status || "inactive",
    subPlan:          v.subscription?.plan,
    subExpiresAt:     v.subscription?.expiresAt,
  }));

  // ── DataGrid columns ──────────────────────────────────────
  const columns = [
    {
      field: "id",
      headerName: "ID",
      minWidth: 100,
      flex: 0.7,
      renderCell: ({ value }) => (
        <Typography variant="caption" color="text.secondary">
          ...{value.slice(-6)}
        </Typography>
      ),
    },
    {
      field: "createdAt",
      headerName: "Joined",
      minWidth: 120,
      flex: 0.8,
      renderCell: ({ value }) => formatDate(value),
    },
    { field: "name",        headerName: "Name",   minWidth: 160, flex: 1.2 },
    { field: "email",       headerName: "Email",  minWidth: 200, flex: 1.5 },
    { field: "matricNumber",headerName: "Matric", minWidth: 140, flex: 1 },
    {
      field: "registrationFeePaid",
      headerName: "Fee Paid",
      minWidth: 100,
      flex: 0.7,
      renderCell: ({ value }) =>
        value ? (
          <Chip label="Paid" size="small" color="success" variant="outlined" icon={<MdPayment size={12} />} />
        ) : (
          <Chip label="Unpaid" size="small" color="warning" variant="outlined" />
        ),
    },
    {
      field: "approvalStatus",
      headerName: "Application",
      minWidth: 140,
      flex: 1,
      renderCell: ({ value }) => <ApprovalBadge status={value} />,
    },
    {
      field: "subStatus",
      headerName: "Subscription",
      minWidth: 120,
      flex: 0.8,
      renderCell: ({ row }) => {
        const days = daysRemaining(row.subExpiresAt);
        return (
          <Box>
            <SubBadge status={row.subStatus} />
            {row.subStatus === "active" && days !== null && days <= 7 && (
              <Typography variant="caption" color="error" display="block">
                {days}d left
              </Typography>
            )}
          </Box>
        );
      },
    },
    {
      field: "blockToggle",
      headerName: "Block",
      minWidth: 80,
      flex: 0.6,
      sortable: false,
      renderCell: ({ row }) => (
        <Switch
          checked={!row.isBlocked}
          onChange={() => handleStatusToggle(row.id, row.isBlocked)}
          color="primary"
          size="small"
        />
      ),
    },
    {
      field: "approval",
      headerName: "Approval",
      minWidth: 160,
      flex: 1.2,
      sortable: false,
      renderCell: ({ row }) => {
        if (row.approvalStatus === "pending" && row.registrationFeePaid) {
          return (
            <Box sx={{ display: "flex", gap: 0.5 }}>
              <Button
                size="small"
                variant="contained"
                color="success"
                onClick={() => handleApprove(row.id)}
                disabled={isSubmitting}
                sx={{ textTransform: "none", fontSize: "0.7rem", px: 1, minWidth: 0 }}
              >
                Approve
              </Button>
              <Button
                size="small"
                variant="outlined"
                color="error"
                onClick={() => openRejectPrompt(row.id)}
                disabled={isSubmitting}
                sx={{ textTransform: "none", fontSize: "0.7rem", px: 1, minWidth: 0 }}
              >
                Reject
              </Button>
            </Box>
          );
        }
        if (row.approvalStatus === "pending" && !row.registrationFeePaid) {
          return (
            <Typography variant="caption" color="text.disabled">
              Fee not paid yet
            </Typography>
          );
        }
        return <ApprovalBadge status={row.approvalStatus} />;
      },
    },
    {
      field: "actions",
      headerName: "Actions",
      minWidth: 110,
      flex: 0.8,
      sortable: false,
      renderCell: ({ row }) => (
        <Box sx={{ display: "flex", gap: 0.5 }}>
          <Tooltip title="Edit">
            <IconButton size="small" color="primary" onClick={() => handleVendorEdit(row)}>
              <AiOutlineEdit size={17} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Delete">
            <IconButton
              size="small"
              color="error"
              onClick={() => { setSelectedVendorId(row.id); setOpenDeleteDialog(true); }}
            >
              <AiOutlineDelete size={17} />
            </IconButton>
          </Tooltip>
          <Tooltip title="View">
            <IconButton size="small" color="info" onClick={() => handleViewVendor(row.id)}>
              <AiOutlineEye size={17} />
            </IconButton>
          </Tooltip>
        </Box>
      ),
    },
  ];

  if (isLoading) return <Loader />;
  if (error)     return <Box sx={{ p: 3 }}><Typography color="error">{String(error)}</Typography></Box>;

  return (
    <Box sx={{ p: { xs: 2, sm: 3, md: 4 }, bgcolor: "#f5f5f5", minHeight: "100vh" }}>

      {/* ── Header ── */}
      <Paper elevation={0} sx={{ p: 3, mb: 3, borderRadius: 3, bgcolor: "white", border: "1px solid #f1f5f9" }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
          <Typography variant="h5" fontWeight="bold">Vendors</Typography>
          <Chip label={vendors?.length || 0} size="small" color="primary" />
          {pendingCount > 0 && (
            <Chip
              label={`${pendingCount} awaiting approval`}
              size="small"
              color="warning"
              icon={<FaClock size={11} />}
              onClick={() => setTab(1)}
              sx={{ cursor: "pointer" }}
            />
          )}
        </Box>
      </Paper>

      {/* ── Tabs ── */}
      <Paper elevation={0} sx={{ mb: 3, borderRadius: 3, bgcolor: "white", border: "1px solid #f1f5f9", overflow: "hidden" }}>
        <Tabs
          value={tab}
          onChange={(_, v) => setTab(v)}
          textColor="primary"
          indicatorColor="primary"
          sx={{ px: 2, borderBottom: "1px solid #f1f5f9" }}
        >
          <Tab label={`All (${vendors?.length || 0})`}    />
          <Tab label={`Pending (${pendingCount})`}  sx={{ color: pendingCount > 0 ? "warning.main" : "inherit" }} />
          <Tab label={`Approved (${approvedCount})`} />
          <Tab label={`Rejected (${rejectedCount})`} />
        </Tabs>

        {/* Pending banner */}
        {tab === 1 && pendingCount > 0 && (
          <Alert severity="warning" sx={{ m: 2, borderRadius: 2 }}>
            <strong>{pendingCount} vendor{pendingCount !== 1 ? "s" : ""}</strong> paid the registration fee and
            {pendingCount !== 1 ? " are" : " is"} waiting for your review. Check their student ID cards below.
          </Alert>
        )}

        {/* Search */}
        <Box sx={{ p: 2 }}>
          <TextField
            fullWidth
            variant="outlined"
            size="small"
            placeholder="Search by name, email, matric number or ID..."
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

      {/* ── Table / Cards ── */}
      {isMobile ? (
        <Box>
          {filteredVendors.length === 0 ? (
            <Typography color="text.secondary" textAlign="center" py={4}>
              No vendors found.
            </Typography>
          ) : (
            filteredVendors.map((vendor) => (
              <MobileVendorCard
                key={vendor._id}
                vendor={{ id: vendor._id, ...vendor }}
                onEdit={handleVendorEdit}
                onDelete={(id) => { setSelectedVendorId(id); setOpenDeleteDialog(true); }}
                onView={handleViewVendor}
                onStatusToggle={handleStatusToggle}
                onApprove={handleApprove}
                onReject={openRejectPrompt}
              />
            ))
          )}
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
              "& .MuiDataGrid-columnHeaders": {
                backgroundColor: "#fafafa",
                borderBottom: "1px solid #e5e7eb",
                fontSize: "0.82rem",
                fontWeight: 700,
              },
              "& .MuiDataGrid-cell": {
                borderBottom: "1px solid #f3f4f6",
                py: 1,
                alignItems: "center",
              },
              "& .MuiDataGrid-row:hover": { backgroundColor: "#f9fafb" },
            }}
          />
        </Paper>
      )}

      {/* ── Edit Modal ── */}
      <EditProductModal
        open={openEditModal}
        onClose={() => setOpenEditModal(false)}
        data={updatedVendor}
        onInputChange={(e) => {
          const { name, value } = e.target;
          setUpdatedVendor((prev) => ({ ...prev, [name]: value }));
        }}
        onSave={handleUpdateVendor}
        isVendorEdit
      />

      {/* ── View Modal ── */}
      <Dialog
        open={openViewModal}
        onClose={() => setOpenViewModal(false)}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ fontWeight: "bold" }}>
          {singleVendor ? `${singleVendor.name} — Vendor Details` : "Vendor Details"}
        </DialogTitle>
        <DialogContent dividers>
          {!singleVendor ? (
            <Box sx={{ display: "flex", justifyContent: "center", p: 4 }}>
              <CircularProgress />
            </Box>
          ) : (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>

              {/* ── Identity ── */}
              <Card variant="outlined" sx={{ borderRadius: 2 }}>
                <CardContent>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 2 }}>
                    {singleVendor.avatar?.url ? (
                      <Image
                        src={singleVendor.avatar.url}
                        alt="avatar"
                        width={64}
                        height={64}
                        style={{ borderRadius: "50%", objectFit: "cover", border: "2px solid #e2e8f0" }}
                      />
                    ) : (
                      <Box sx={{
                        width: 64, height: 64, borderRadius: "50%",
                        bgcolor: "primary.light", display: "flex",
                        alignItems: "center", justifyContent: "center",
                        fontSize: 24, fontWeight: 700, color: "white",
                      }}>
                        {singleVendor.name?.[0]?.toUpperCase()}
                      </Box>
                    )}
                    <Box>
                      <Typography variant="h6" fontWeight="bold">{singleVendor.name}</Typography>
                      <Typography variant="body2" color="text.secondary">{singleVendor.email}</Typography>
                    </Box>
                  </Box>
                  <Divider sx={{ mb: 2 }} />
                  <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1.5 }}>
                    {[
                      { label: "Phone",      value: singleVendor.phoneNumber },
                      { label: "Matric No.", value: singleVendor.matricNumber },
                      { label: "Department", value: singleVendor.department },
                      { label: "Joined",     value: formatDate(singleVendor.createdAt) },
                    ].map(({ label, value }) => (
                      <Box key={label}>
                        <Typography variant="caption" color="text.secondary" sx={{ textTransform: "uppercase", letterSpacing: 0.5 }}>
                          {label}
                        </Typography>
                        <Typography variant="body2" fontWeight={600}>{value || "N/A"}</Typography>
                      </Box>
                    ))}
                  </Box>
                </CardContent>
              </Card>

              {/* ── Student ID card ── */}
              <Card variant="outlined" sx={{ borderRadius: 2 }}>
                <CardContent>
                  <Typography variant="subtitle2" fontWeight="bold" sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1.5 }}>
                    <FaIdCard color="#3b82f6" /> Student ID Card
                  </Typography>
                  {singleVendor.studentIdCard?.url ? (
                    <a href={singleVendor.studentIdCard.url} target="_blank" rel="noopener noreferrer">
                      <Box
                        component="img"
                        src={singleVendor.studentIdCard.url}
                        alt="Student ID"
                        sx={{
                          width: "100%", maxWidth: 320, height: 160,
                          objectFit: "cover", borderRadius: 2,
                          border: "1px solid #e2e8f0", boxShadow: 1,
                          "&:hover": { boxShadow: 4 },
                          display: "block",
                        }}
                      />
                      <Typography variant="caption" color="primary.main" display="block" mt={0.5}>
                        Click to view full image ↗
                      </Typography>
                    </a>
                  ) : (
                    <Box sx={{
                      width: 320, height: 140, borderRadius: 2,
                      border: "2px dashed #e2e8f0",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      color: "text.disabled",
                    }}>
                      No ID uploaded
                    </Box>
                  )}
                </CardContent>
              </Card>

              {/* ── Application status ── */}
              <Card variant="outlined" sx={{ borderRadius: 2 }}>
                <CardContent>
                  <Typography variant="subtitle2" fontWeight="bold" sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1.5 }}>
                    <FaShieldAlt color="#3b82f6" /> Application & Payment
                  </Typography>
                  <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1.5 }}>
                    <Box>
                      <Typography variant="caption" color="text.secondary">Application</Typography>
                      <Box mt={0.5}>
                        <ApprovalBadge status={singleVendor.status || singleVendor.isApproved || "pending"} />
                      </Box>
                    </Box>
                    <Box>
                      <Typography variant="caption" color="text.secondary">Registration Fee</Typography>
                      <Box mt={0.5}>
                        <Chip
                          label={singleVendor.registrationFeePaid ? `Paid — ${formatNaira(25000)}` : "Not Paid"}
                          size="small"
                          color={singleVendor.registrationFeePaid ? "success" : "warning"}
                          variant="outlined"
                        />
                      </Box>
                    </Box>
                    <Box>
                      <Typography variant="caption" color="text.secondary">Account Blocked</Typography>
                      <Box mt={0.5}>
                        <Chip
                          label={singleVendor.isBlocked ? "Blocked" : "Active"}
                          size="small"
                          color={singleVendor.isBlocked ? "error" : "success"}
                          variant="outlined"
                        />
                      </Box>
                    </Box>
                    {singleVendor.paystackReference && (
                      <Box>
                        <Typography variant="caption" color="text.secondary">Paystack Ref</Typography>
                        <Typography variant="caption" fontFamily="monospace" display="block">
                          {singleVendor.paystackReference}
                        </Typography>
                      </Box>
                    )}
                    {singleVendor.rejectionReason && (
                      <Box sx={{ gridColumn: "1 / -1" }}>
                        <Alert severity="error" sx={{ borderRadius: 2 }}>
                          <strong>Rejection reason:</strong> {singleVendor.rejectionReason}
                        </Alert>
                      </Box>
                    )}
                  </Box>
                </CardContent>
              </Card>

              {/* ── Subscription ── */}
              <Card variant="outlined" sx={{ borderRadius: 2 }}>
                <CardContent>
                  <Typography variant="subtitle2" fontWeight="bold" sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1.5 }}>
                    <FaCrown color="#f59e0b" /> Subscription
                  </Typography>
                  {singleVendor.subscription?.status === "active" ? (
                    <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1.5 }}>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Status</Typography>
                        <Box mt={0.5}><SubBadge status="active" /></Box>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Plan</Typography>
                        <Typography variant="body2" fontWeight={600}>
                          {singleVendor.subscription.plan === "intro-3-months"
                            ? "Intro — ₦25,000/mo"
                            : "Standard — ₦20,000/mo"}
                        </Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Start Date</Typography>
                        <Typography variant="body2" fontWeight={600}>
                          {formatDate(singleVendor.subscription.startDate)}
                        </Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Expires On</Typography>
                        <Typography
                          variant="body2"
                          fontWeight={600}
                          color={daysRemaining(singleVendor.subscription.expiresAt) <= 7 ? "error.main" : "text.primary"}
                        >
                          {formatDate(singleVendor.subscription.expiresAt)}
                          {daysRemaining(singleVendor.subscription.expiresAt) !== null && (
                            <Typography component="span" variant="caption" color="text.secondary" ml={0.5}>
                              ({daysRemaining(singleVendor.subscription.expiresAt)}d left)
                            </Typography>
                          )}
                        </Typography>
                      </Box>
                    </Box>
                  ) : (
                    <Alert
                      severity={singleVendor.subscription?.status === "expired" ? "error" : "info"}
                      sx={{ borderRadius: 2 }}
                    >
                      {singleVendor.subscription?.status === "expired"
                        ? "Subscription expired. Vendor cannot sell until renewed."
                        : "No active subscription. Vendor must subscribe after approval."}
                    </Alert>
                  )}

                  {/* Pricing reminder */}
                  <Box sx={{ mt: 2, p: 1.5, bgcolor: "#f8fafc", borderRadius: 2, border: "1px solid #f1f5f9" }}>
                    <Typography variant="caption" color="text.secondary" display="block" mb={0.5} fontWeight={600}>
                      Pricing Tiers
                    </Typography>
                    <Typography variant="caption" color="text.secondary" display="block">
                      First 3 months: <strong>₦25,000/month</strong>
                    </Typography>
                    <Typography variant="caption" color="text.secondary" display="block">
                      After 3 months: <strong>₦20,000/month</strong>
                    </Typography>
                  </Box>
                </CardContent>
              </Card>

              {/* ── Approve / Reject actions inside modal ── */}
              {(singleVendor.status || singleVendor.isApproved || "pending") === "pending" &&
                singleVendor.registrationFeePaid && (
                  <Alert severity="warning" sx={{ borderRadius: 2 }}>
                    <Typography variant="body2" fontWeight={600} mb={1}>
                      This vendor is ready for review.
                    </Typography>
                    <Box sx={{ display: "flex", gap: 1 }}>
                      <Button
                        size="small"
                        variant="contained"
                        color="success"
                        onClick={() => {
                          handleApprove(singleVendor._id);
                          setOpenViewModal(false);
                        }}
                        startIcon={<FaCheckCircle size={13} />}
                        sx={{ textTransform: "none" }}
                      >
                        Approve Vendor
                      </Button>
                      <Button
                        size="small"
                        variant="outlined"
                        color="error"
                        onClick={() => {
                          setOpenViewModal(false);
                          openRejectPrompt(singleVendor._id);
                        }}
                        startIcon={<FaTimesCircle size={13} />}
                        sx={{ textTransform: "none" }}
                      >
                        Reject Vendor
                      </Button>
                    </Box>
                  </Alert>
                )}
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setOpenViewModal(false)} variant="contained">Close</Button>
        </DialogActions>
      </Dialog>

      {/* ── Reject reason dialog ── */}
      <Dialog
        open={openRejectDialog}
        onClose={() => setOpenRejectDialog(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ fontWeight: "bold" }}>Reject Vendor Application</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" mb={2}>
            Provide a clear reason for rejection. This will be emailed to the vendor.
          </Typography>
          <TextField
            fullWidth
            multiline
            rows={3}
            label="Rejection Reason *"
            placeholder="e.g. Student ID card is unclear or unreadable. Please re-apply with a clearer photo."
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            sx={{ "& .MuiOutlinedInput-root": { borderRadius: 2 } }}
          />
        </DialogContent>
        <DialogActions sx={{ p: 2, gap: 1 }}>
          <Button onClick={() => setOpenRejectDialog(false)} color="inherit">Cancel</Button>
          <Button
            onClick={handleReject}
            color="error"
            variant="contained"
            disabled={isSubmitting || !rejectReason.trim()}
            sx={{ textTransform: "none" }}
          >
            {isSubmitting ? <CircularProgress size={22} color="inherit" /> : "Reject & Notify Vendor"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── Delete dialog ── */}
      <Dialog
        open={openDeleteDialog}
        onClose={() => setOpenDeleteDialog(false)}
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ fontWeight: "bold" }}>Delete Vendor</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to permanently delete this vendor? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setOpenDeleteDialog(false)} color="inherit">Cancel</Button>
          <Button
            onClick={handleDeleteVendor}
            color="error"
            variant="contained"
            disabled={isSubmitting}
          >
            {isSubmitting ? <CircularProgress size={22} color="inherit" /> : "Delete"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default AllVendorsTable;