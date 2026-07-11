import React, { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { useDispatch, useSelector } from "react-redux";
import Head from "next/head";
import {
  Box,
  Typography,
  Paper,
  Grid,
  Chip,
  Button,
  CircularProgress,
  Divider,
  Card,
  CardMedia,
  CardContent,
  Avatar,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  IconButton
} from "@mui/material";
import { 
  AiOutlineCheckCircle, 
  AiOutlineCloseCircle, 
  AiOutlineDelete, 
  AiOutlineInfoCircle,
  AiOutlineArrowLeft,
  AiOutlineDownload
} from "react-icons/ai";
import { toast } from "react-toastify";
import moment from "moment";

import withAdminAuth from "@/lib/withAdminAuth";
import DashboardHeader from "@/components/admin/layout/DashboardHeader";
import DashboardSideBar from "@/components/admin/layout/DashboardSidebar";
import { 
  fetchVendorApplicationById, 
  approveVendor, 
  rejectVendor, 
  requestVendorMoreInfo,
  deleteVendorApplication
} from "@/redux/adminSlice";

const ApplicationDetail = () => {
  const router = useRouter();
  const { id } = router.query;
  const dispatch = useDispatch();
  
  const { vendorApplications, isLoading } = useSelector((state) => state.admin);
  const [application, setApplication] = useState(null);

  // Modal states
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [infoModalOpen, setInfoModalOpen] = useState(false);
  const [infoNotes, setInfoNotes] = useState("");
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);

  // Full screen image view
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);

  useEffect(() => {
    if (id) {
      // First check if it's already in state
      const existing = vendorApplications.find((app) => app._id === id || app.id === id);
      if (existing) {
        setApplication(existing);
      } else {
        // Fetch it
        dispatch(fetchVendorApplicationById(id)).then((res) => {
          if (res.payload) {
            setApplication(res.payload);
          } else {
            toast.error("Failed to load application details.");
          }
        });
      }
    }
  }, [id, dispatch, vendorApplications]);

  const handleApprove = async () => {
    const res = await dispatch(approveVendor(application._id));
    if (res.type === "admin/approveVendor/fulfilled") {
      toast.success("Application approved successfully.");
    } else {
      toast.error(res.payload || "Failed to approve application.");
    }
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) {
      toast.error("Please provide a reason for rejection.");
      return;
    }
    const res = await dispatch(rejectVendor({ id: application._id, reason: rejectReason }));
    if (res.type === "admin/rejectVendor/fulfilled") {
      toast.success("Application rejected.");
      setRejectModalOpen(false);
    } else {
      toast.error(res.payload || "Failed to reject application.");
    }
  };

  const handleRequestInfo = async () => {
    if (!infoNotes.trim()) {
      toast.error("Please specify what information is needed.");
      return;
    }
    const res = await dispatch(requestVendorMoreInfo({ id: application._id, notes: infoNotes }));
    if (res.type === "admin/requestMoreInfo/fulfilled") {
      toast.success("Requested more info from vendor.");
      setInfoModalOpen(false);
    } else {
      toast.error(res.payload || "Failed to request info.");
    }
  };

  const handleDelete = async () => {
    const res = await dispatch(deleteVendorApplication(application._id));
    if (res.type === "admin/deleteVendorApplication/fulfilled") {
      toast.success("Application deleted.");
      router.push("/vendor-applications");
    } else {
      toast.error(res.payload || "Failed to delete application.");
    }
  };

  const openImage = (url) => {
    setSelectedImage(url);
    setImageModalOpen(true);
  };

  if (!application) {
    return (
      <div className="flex flex-col h-screen">
        <Head><title>Application Details - AbuadSupply Admin</title></Head>
        <DashboardHeader />
        <div className="flex flex-1 overflow-hidden bg-gray-100">
        <div className="hidden 800px:block">
          <DashboardSideBar active={3} />
        </div>
        <div className="flex-1 overflow-y-auto">
            <Box sx={{ display: "flex", justifyContent: "center", mt: 10 }}>
              <CircularProgress />
            </Box>
          </div>
        </div>
      </div>
    );
  }

  const statusColors = {
    pending_payment: "warning",
    payment_received: "info",
    pending_verification: "primary",
    needs_more_info: "secondary",
    approved: "success",
    rejected: "error"
  };

  const DocumentCard = ({ title, doc }) => {
    if (!doc || !doc.url) return null;
    return (
      <Card sx={{ mb: 2, border: "1px solid #e0e0e0", boxShadow: "none" }}>
        <CardContent sx={{ pb: "8px !important", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Typography variant="subtitle2" fontWeight="bold">{title}</Typography>
          <IconButton size="small" onClick={() => window.open(doc.url, "_blank")}><AiOutlineDownload /></IconButton>
        </CardContent>
        {doc.url.match(/\.(jpeg|jpg|gif|png)$/i) ? (
          <CardMedia
            component="img"
            height="150"
            image={doc.url}
            alt={title}
            onClick={() => openImage(doc.url)}
            sx={{ cursor: "pointer", objectFit: "cover" }}
          />
        ) : (
          <Box sx={{ p: 2, textAlign: "center", bgcolor: "#f5f5f5" }}>
            <Button variant="outlined" size="small" onClick={() => window.open(doc.url, "_blank")}>
              View Document
            </Button>
          </Box>
        )}
      </Card>
    );
  };

  return (
    <div className="flex flex-col h-screen">
      <Head>
        <title>Application: {application.businessName || application.fullName || application.user?.name || application.name}</title>
      </Head>
      <DashboardHeader />
      <div className="flex flex-1 overflow-hidden bg-gray-100">
        <div className="hidden 800px:block">
          <DashboardSideBar active={3} />
        </div>
        <div className="flex-1 overflow-y-auto">
          <Box sx={{ maxWidth: 1200, mx: "auto", p: { xs: 2, md: 4 } }}>
          
          {/* Header */}
          <Box sx={{ display: "flex", alignItems: "center", mb: 3 }}>
            <IconButton onClick={() => router.back()} sx={{ mr: 2 }}>
              <AiOutlineArrowLeft />
            </IconButton>
            <Typography variant="h4" fontWeight="bold">Application Details</Typography>
          </Box>

          {/* Quick Actions & Status */}
          <Paper sx={{ p: 3, mb: 4, borderRadius: 3, display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 2 }}>
            <Box>
              <Typography variant="h5" fontWeight="bold" sx={{ mb: 1 }}>
                {application.businessName || application.fullName || application.user?.name || application.name || 'Application'}
              </Typography>
              <Box sx={{ display: "flex", gap: 1 }}>
                <Chip 
                  label={(application.vendorType || "Unknown").toUpperCase()} 
                  color={application.vendorType === "student" ? "primary" : "secondary"} 
                  size="small" 
                  variant="outlined" 
                />
                <Chip 
                  label={application.status ? application.status.replace("_", " ").toUpperCase() : "UNKNOWN"} 
                  color={statusColors[application.status] || "default"} 
                  size="small" 
                />
              </Box>
            </Box>
            
            <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
              <Button 
                variant="contained" 
                color="success" 
                startIcon={<AiOutlineCheckCircle />}
                onClick={handleApprove}
                disabled={isLoading || application.status === "approved"}
              >
                Approve
              </Button>
              <Button 
                variant="contained" 
                color="error" 
                startIcon={<AiOutlineCloseCircle />}
                onClick={() => setRejectModalOpen(true)}
                disabled={isLoading || application.status === "rejected"}
              >
                Reject
              </Button>
              <Button 
                variant="outlined" 
                color="secondary" 
                startIcon={<AiOutlineInfoCircle />}
                onClick={() => setInfoModalOpen(true)}
                disabled={isLoading}
              >
                Request Info
              </Button>
              <Button 
                variant="text" 
                color="error" 
                startIcon={<AiOutlineDelete />}
                onClick={() => setDeleteModalOpen(true)}
                disabled={isLoading}
              >
                Delete
              </Button>
            </Box>
          </Paper>

          <Grid container spacing={4}>
            
            {/* Left Column: Data Fields */}
            <Grid item xs={12} md={7}>
              
              <Paper sx={{ p: 3, mb: 4, borderRadius: 3 }}>
                <Typography variant="h6" fontWeight="bold" sx={{ mb: 2 }}>Basic Information</Typography>
                <Divider sx={{ mb: 2 }} />
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="caption" color="textSecondary">Full Name</Typography>
                    <Typography variant="body1">{application.fullName || application.businessName || application.user?.name || application.name || "N/A"}</Typography>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="caption" color="textSecondary">Phone Number</Typography>
                    <Typography variant="body1">{application.phoneNumber || application.user?.phoneNumber || "N/A"}</Typography>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="caption" color="textSecondary">Email</Typography>
                    <Typography variant="body1">{application.email || application.user?.email || application.userEmail || "N/A"}</Typography>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="caption" color="textSecondary">Vendor Type</Typography>
                    <Typography variant="body1" sx={{ textTransform: "capitalize" }}>{application.vendorType || "N/A"}</Typography>
                  </Grid>
                </Grid>
              </Paper>

              {application.vendorType === "student" && (
                <Paper sx={{ p: 3, mb: 4, borderRadius: 3 }}>
                  <Typography variant="h6" fontWeight="bold" sx={{ mb: 2 }}>Student Details</Typography>
                  <Divider sx={{ mb: 2 }} />
                  <Grid container spacing={2}>
                    <Grid item xs={12} sm={6}>
                      <Typography variant="caption" color="textSecondary">Matric Number</Typography>
                      <Typography variant="body1">{application.matricNumber || "N/A"}</Typography>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <Typography variant="caption" color="textSecondary">Level</Typography>
                      <Typography variant="body1">{application.level || "N/A"}</Typography>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <Typography variant="caption" color="textSecondary">Department</Typography>
                      <Typography variant="body1">{application.department || "N/A"}</Typography>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <Typography variant="caption" color="textSecondary">Faculty</Typography>
                      <Typography variant="body1">{application.faculty || "N/A"}</Typography>
                    </Grid>
                  </Grid>
                </Paper>
              )}

              {application.vendorType === "external" && (
                <Paper sx={{ p: 3, mb: 4, borderRadius: 3 }}>
                  <Typography variant="h6" fontWeight="bold" sx={{ mb: 2 }}>Business Details</Typography>
                  <Divider sx={{ mb: 2 }} />
                  <Grid container spacing={2}>
                    <Grid item xs={12} sm={6}>
                      <Typography variant="caption" color="textSecondary">Business Name</Typography>
                      <Typography variant="body1">{application.businessName || "N/A"}</Typography>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <Typography variant="caption" color="textSecondary">Business Type</Typography>
                      <Typography variant="body1">{application.businessType || "N/A"}</Typography>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <Typography variant="caption" color="textSecondary">CAC Number</Typography>
                      <Typography variant="body1">{application.cacNumber || "N/A"}</Typography>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <Typography variant="caption" color="textSecondary">Social Media URL</Typography>
                      <Typography variant="body1">
                        {application.socialMediaUrl ? (
                          <a href={application.socialMediaUrl} target="_blank" rel="noreferrer">{application.socialMediaUrl}</a>
                        ) : "N/A"}
                      </Typography>
                    </Grid>
                  </Grid>
                </Paper>
              )}

              <Paper sx={{ p: 3, mb: 4, borderRadius: 3 }}>
                <Typography variant="h6" fontWeight="bold" sx={{ mb: 2 }}>Financial & Payment</Typography>
                <Divider sx={{ mb: 2 }} />
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="caption" color="textSecondary">Registration Fee</Typography>
                    <Typography variant="body1" fontWeight="bold">
                      {application.registrationFee?.currency || "NGN"} {(application.registrationFee?.amount || 0).toLocaleString()}
                    </Typography>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="caption" color="textSecondary">Payment Status</Typography>
                    <Typography variant="body1" sx={{ textTransform: "capitalize" }}>
                      {application.registrationFee?.status || "pending"}
                    </Typography>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="caption" color="textSecondary">Paystack Reference</Typography>
                    <Typography variant="body1">{application.registrationFee?.paystackReference || "N/A"}</Typography>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="caption" color="textSecondary">Paid At</Typography>
                    <Typography variant="body1">
                      {application.registrationFee?.paidAt ? moment(application.registrationFee.paidAt).format("lll") : "N/A"}
                    </Typography>
                  </Grid>
                </Grid>
              </Paper>

              <Paper sx={{ p: 3, mb: 4, borderRadius: 3 }}>
                <Typography variant="h6" fontWeight="bold" sx={{ mb: 2 }}>Timeline & Notes</Typography>
                <Divider sx={{ mb: 2 }} />
                <Grid container spacing={2} sx={{ mb: 3 }}>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="caption" color="textSecondary">Submitted At</Typography>
                    <Typography variant="body1">{application.submittedAt ? moment(application.submittedAt).format("lll") : moment(application.createdAt).format("lll")}</Typography>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="caption" color="textSecondary">Last Reviewed</Typography>
                    <Typography variant="body1">{application.reviewedAt ? moment(application.reviewedAt).format("lll") : "Not reviewed yet"}</Typography>
                  </Grid>
                </Grid>
                
                {application.verificationNotes && (
                  <Box sx={{ mb: 2, p: 2, bgcolor: "#fff3e0", borderRadius: 2 }}>
                    <Typography variant="caption" color="warning.dark" fontWeight="bold">Verification Notes (More info requested)</Typography>
                    <Typography variant="body2">{application.verificationNotes}</Typography>
                  </Box>
                )}

                {application.rejectionReason && (
                  <Box sx={{ mb: 2, p: 2, bgcolor: "#ffebee", borderRadius: 2 }}>
                    <Typography variant="caption" color="error.dark" fontWeight="bold">Rejection Reason</Typography>
                    <Typography variant="body2">{application.rejectionReason}</Typography>
                  </Box>
                )}

                {application.adminNotes && (
                  <Box sx={{ mb: 2, p: 2, bgcolor: "#f5f5f5", borderRadius: 2 }}>
                    <Typography variant="caption" color="textSecondary" fontWeight="bold">Internal Admin Notes</Typography>
                    <Typography variant="body2">{application.adminNotes}</Typography>
                  </Box>
                )}

                <Typography variant="subtitle2" fontWeight="bold" sx={{ mt: 3, mb: 1 }}>Status History</Typography>
                {application.statusHistory && application.statusHistory.length > 0 ? (
                  <Box sx={{ pl: 2, borderLeft: "2px solid #eeeeee" }}>
                    {application.statusHistory.map((hist, idx) => (
                      <Box key={idx} sx={{ mb: 2, position: "relative" }}>
                        <Box sx={{ position: "absolute", left: -21, top: 4, width: 10, height: 10, borderRadius: "50%", bgcolor: "primary.main" }} />
                        <Typography variant="body2" fontWeight="bold">{hist?.status ? hist.status.replace("_", " ").toUpperCase() : "UNKNOWN"}</Typography>
                        <Typography variant="caption" color="textSecondary">{moment(hist.changedAt).format("lll")}</Typography>
                        {hist.note && <Typography variant="body2" sx={{ mt: 0.5, fontStyle: "italic", color: "text.secondary" }}>&quot;{hist.note}&quot;</Typography>}
                      </Box>
                    ))}
                  </Box>
                ) : (
                  <Typography variant="body2" color="textSecondary">No history available.</Typography>
                )}
              </Paper>

            </Grid>

            {/* Right Column: Documents */}
            <Grid item xs={12} md={5}>
              <Paper sx={{ p: 3, mb: 4, borderRadius: 3, bgcolor: "#fafafa" }}>
                <Typography variant="h6" fontWeight="bold" sx={{ mb: 2 }}>Uploaded Documents</Typography>
                <Divider sx={{ mb: 2 }} />
                
                {application.vendorType === "student" && (
                  <>
                    <DocumentCard title="Student ID Card" doc={application.studentIdCard} />
                    <DocumentCard title="Selfie Holding ID" doc={application.selfieHoldingId} />
                    {!application.studentIdCard?.url && !application.selfieHoldingId?.url && (
                      <Typography variant="body2" color="textSecondary">No documents uploaded.</Typography>
                    )}
                  </>
                )}

                {application.vendorType === "external" && (
                  <>
                    <DocumentCard title="Government ID" doc={application.governmentId} />
                    <DocumentCard title="Utility Bill" doc={application.utilityBill} />
                    <DocumentCard title="CAC Certificate" doc={application.cacCertificate} />
                    {!application.governmentId?.url && !application.utilityBill?.url && !application.cacCertificate?.url && (
                      <Typography variant="body2" color="textSecondary">No documents uploaded.</Typography>
                    )}
                  </>
                )}
              </Paper>
            </Grid>
          </Grid>
        </Box>

        {/* Full Image Modal */}
        <Dialog open={imageModalOpen} onClose={() => setImageModalOpen(false)} maxWidth="md" fullWidth>
          <Box sx={{ position: "relative", bgcolor: "#000", p: 1, display: "flex", justifyContent: "center" }}>
            <img src={selectedImage} alt="Full Screen" style={{ maxWidth: "100%", maxHeight: "80vh", objectFit: "contain" }} />
            <IconButton onClick={() => setImageModalOpen(false)} sx={{ position: "absolute", top: 10, right: 10, color: "#fff", bgcolor: "rgba(0,0,0,0.5)" }}>
              <AiOutlineCloseCircle />
            </IconButton>
          </Box>
        </Dialog>

        {/* Reject Dialog */}
        <Dialog open={rejectModalOpen} onClose={() => setRejectModalOpen(false)} fullWidth maxWidth="sm">
          <DialogTitle>Reject Application</DialogTitle>
          <DialogContent>
            <Typography variant="body2" sx={{ mb: 2 }}>Please provide a reason for rejecting this vendor.</Typography>
            <TextField
              fullWidth
              multiline
              rows={4}
              label="Rejection Reason"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              variant="outlined"
            />
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 3 }}>
            <Button onClick={() => setRejectModalOpen(false)} color="inherit">Cancel</Button>
            <Button onClick={handleReject} variant="contained" color="error" disabled={isLoading}>
              Confirm Reject
            </Button>
          </DialogActions>
        </Dialog>

        {/* Request Info Dialog */}
        <Dialog open={infoModalOpen} onClose={() => setInfoModalOpen(false)} fullWidth maxWidth="sm">
          <DialogTitle>Request More Information</DialogTitle>
          <DialogContent>
            <Typography variant="body2" sx={{ mb: 2 }}>What information is missing or needs clarification?</Typography>
            <TextField
              fullWidth
              multiline
              rows={4}
              label="Information Requested"
              value={infoNotes}
              onChange={(e) => setInfoNotes(e.target.value)}
              variant="outlined"
            />
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 3 }}>
            <Button onClick={() => setInfoModalOpen(false)} color="inherit">Cancel</Button>
            <Button onClick={handleRequestInfo} variant="contained" color="secondary" disabled={isLoading}>
              Send Request
            </Button>
          </DialogActions>
        </Dialog>

        {/* Delete Dialog */}
        <Dialog open={deleteModalOpen} onClose={() => setDeleteModalOpen(false)} fullWidth maxWidth="xs">
          <DialogTitle sx={{ fontWeight: "bold", color: "error.main" }}>Delete Application?</DialogTitle>
          <DialogContent>
            <Typography variant="body1">
              Are you sure you want to permanently delete this application? This action cannot be undone.
            </Typography>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 3 }}>
            <Button onClick={() => setDeleteModalOpen(false)} color="inherit">Cancel</Button>
            <Button onClick={handleDelete} variant="contained" color="error" disabled={isLoading}>
              Delete Permanently
            </Button>
          </DialogActions>
        </Dialog>

      </div></div></div>
  );
};

export default withAdminAuth(ApplicationDetail);
