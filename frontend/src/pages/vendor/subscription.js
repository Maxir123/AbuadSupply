import React, { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/router";
import { useSelector, useDispatch } from "react-redux";
import {
  Box, Paper, Typography, Button, Grid, Card, CardContent, Chip,
  LinearProgress, Divider, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Dialog, DialogTitle, DialogContent, DialogActions,
  CircularProgress, Alert, AlertTitle, ToggleButtonGroup, ToggleButton,
} from "@mui/material";
import { FaCrown, FaCheck, FaTimes, FaArrowUp, FaArrowDown, FaHistory, FaCreditCard } from "react-icons/fa";
import { MdVerified, MdPayment } from "react-icons/md";
import DashboardHeader from "@/components/vendor/layout/DashboardHeader";
import DashboardSideBar from "@/components/vendor/layout/DashboardSideBar";
import axiosInstance from "@/utils/axiosInstance";
import { fetchVendorProfile } from "@/redux/slices/vendorSlice";
import { toast } from "react-toastify";

const formatNaira = (amount) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 0,
  }).format(amount || 0);

const formatDate = (date) =>
  date
    ? new Date(date).toLocaleDateString("en-NG", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";

const PLAN_COLORS = {
  free: { bg: "#f1f5f9", text: "#475569", border: "#cbd5e1", accent: "#94a3b8" },
  starter: { bg: "#fefce8", text: "#854d0e", border: "#fde047", accent: "#eab308" },
  growth: { bg: "#f0f9ff", text: "#075985", border: "#7dd3fc", accent: "#0ea5e9" },
  business: { bg: "#f5f3ff", text: "#4c1d95", border: "#c4b5fd", accent: "#8b5cf6" },
  premium: { bg: "#fff7ed", text: "#7c2d12", border: "#fdba74", accent: "#f97316" },
};

const SubscriptionPage = () => {
  const router = useRouter();
  const dispatch = useDispatch();
  const { vendorInfo } = useSelector((state) => state.vendors);

  const [plans, setPlans] = useState([]);
  const [mySub, setMySub] = useState(null);
  const [currentPlan, setCurrentPlan] = useState(null);
  const [payments, setPayments] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [billingCycle, setBillingCycle] = useState("monthly");
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [openDialog, setOpenDialog] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // URL params after Paystack callback
  useEffect(() => {
    const { status, plan: planSlug, message } = router.query;
    if (status === "success") {
      toast.success(`✅ Subscription activated: ${planSlug?.toUpperCase() || ""}`);
    } else if (status === "failed") {
      toast.error(message || "Subscription activation failed");
    }
    // Clean URL
    if (status) {
      router.replace("/vendor/subscription", undefined, { shallow: true });
    }
  }, [router.query]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [plansRes, subRes, paymentsRes, historyRes] = await Promise.all([
        axiosInstance.get("/api/subscriptions/plans"),
        axiosInstance.get("/api/subscriptions/my-subscription", { withCredentials: true }),
        axiosInstance.get("/api/subscriptions/payments", { withCredentials: true }),
        axiosInstance.get("/api/subscriptions/history", { withCredentials: true }),
      ]);
      setPlans(plansRes.data.plans || []);
      setMySub(subRes.data.subscription);
      setCurrentPlan(subRes.data.plan);
      setPayments(paymentsRes.data.payments || []);
      setHistory(historyRes.data.history || []);
    } catch (err) {
      console.error("Failed to fetch subscription data:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    dispatch(fetchVendorProfile());
    fetchData();
  }, [dispatch, fetchData]);

  const handleSubscribe = async (planSlug) => {
    setPaying(true);
    setSelectedPlan(planSlug);
    try {
      const { data } = await axiosInstance.post(
        "/api/subscriptions/initiate-payment",
        { planSlug, billingCycle },
        { withCredentials: true }
      );
      if (data.paymentUrl) {
        window.location.href = data.paymentUrl;
      }
    } catch (err) {
      toast.error(err?.response?.data?.error || "Failed to initiate payment");
    } finally {
      setPaying(false);
      setSelectedPlan(null);
    }
  };

  const handleScheduleDowngrade = async (planSlug) => {
    setActionLoading(true);
    try {
      await axiosInstance.post(
        "/api/subscriptions/schedule-downgrade",
        { targetPlanSlug: planSlug },
        { withCredentials: true }
      );
      toast.success(`Downgrade to ${planSlug.toUpperCase()} scheduled at period end`);
      fetchData();
    } catch (err) {
      toast.error(err?.response?.data?.error || "Failed to schedule downgrade");
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancel = async () => {
    setActionLoading(true);
    try {
      await axiosInstance.post("/api/subscriptions/cancel", {}, { withCredentials: true });
      toast.success("Auto-renewal cancelled");
      fetchData();
    } catch (err) {
      toast.error(err?.response?.data?.error || "Failed to cancel");
    } finally {
      setActionLoading(false);
    }
  };

  // Get days remaining
  const getDaysRemaining = () => {
    if (!mySub?.expiresAt) return null;
    const diff = new Date(mySub.expiresAt) - new Date();
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  };

  const daysRemaining = getDaysRemaining();

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100vh" }}>
        <CircularProgress />
      </Box>
    );
  }

  const currentSlug = mySub?.planSlug || "free";
  const colors = PLAN_COLORS[currentSlug] || PLAN_COLORS.free;

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      <DashboardHeader />
      <div className="flex flex-1 overflow-hidden">
        <div className="hidden 800px:block">
          <DashboardSideBar active={13} />
        </div>

        <div className="flex-1 overflow-y-auto p-4 md:p-6">
          <Typography variant="h5" fontWeight="bold" mb={3}>
            Subscription Management
          </Typography>

          {/* Current Plan Card */}
          <Paper elevation={0} sx={{ p: 3, mb: 3, borderRadius: 3, border: `1px solid ${colors.border}`, bgcolor: colors.bg }}>
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} md={8}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 1 }}>
                  <FaCrown color={colors.accent} size={24} />
                  <Typography variant="h5" fontWeight="bold" color={colors.text}>
                    {currentPlan?.name || "FREE"} Plan
                  </Typography>
                  <Chip
                    label={mySub?.status === "active" ? "Active" : mySub?.status === "grace_period" ? "Grace Period" : mySub?.status || "Inactive"}
                    size="small"
                    color={mySub?.status === "active" ? "success" : mySub?.status === "grace_period" ? "warning" : "default"}
                  />
                </Box>
                {mySub?.billingCycle && <Typography variant="body2" color="text.secondary">
                  Billing: <strong>{mySub.billingCycle === "yearly" ? "Yearly" : "Monthly"}</strong>
                </Typography>}
                {mySub?.expiresAt && <Typography variant="body2" color="text.secondary">
                  Expires: <strong>{formatDate(mySub.expiresAt)}</strong>
                </Typography>}
                {mySub?.downgradeScheduled?.toPlan && <Typography variant="body2" color="warning.main" mt={0.5}>
                  ⏳ Downgrade to <strong>{mySub.downgradeScheduled.toPlan.toUpperCase()}</strong> scheduled at period end
                </Typography>}
              </Grid>
              <Grid item xs={12} md={4} sx={{ textAlign: { md: "right" } }}>
                {currentSlug !== "free" && (
                  <>
                    {daysRemaining !== null && (
                      <Box sx={{ mb: 1 }}>
                        <Typography variant="h4" fontWeight="bold" color={daysRemaining <= 7 ? "error.main" : "text.primary"}>
                          {daysRemaining}d
                        </Typography>
                        <Typography variant="caption" color="text.secondary">remaining</Typography>
                      </Box>
                    )}
                    {mySub?.autoRenew ? (
                      <Button variant="outlined" size="small" color="warning" onClick={handleCancel} disabled={actionLoading} sx={{ textTransform: "none", borderRadius: 2 }}>
                        Cancel Auto-Renew
                      </Button>
                    ) : currentSlug !== "free" && (
                      <Chip label="Auto-renew off" color="warning" size="small" />
                    )}
                  </>
                )}
              </Grid>
            </Grid>
            {daysRemaining !== null && daysRemaining <= 30 && currentSlug !== "free" && (
              <Box sx={{ mt: 2 }}>
                <LinearProgress
                  variant="determinate"
                  value={(daysRemaining / 30) * 100}
                  sx={{ height: 6, borderRadius: 3, bgcolor: "#e2e8f0", "& .MuiLinearProgress-bar": { bgcolor: daysRemaining <= 7 ? "#ef4444" : "#f59e0b" } }}
                />
              </Box>
            )}
            {mySub?.status === "grace_period" && (
              <Alert severity="warning" sx={{ mt: 2, borderRadius: 2 }}>
                <AlertTitle>Payment Failed — Grace Period</AlertTitle>
                Your subscription is in grace period until {formatDate(mySub.gracePeriodEndsAt)}. Renew now to avoid downgrade.
              </Alert>
            )}
          </Paper>

          {/* Plans Grid */}
          <Box sx={{ mb: 3 }}>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
              <Typography variant="h6" fontWeight="bold">Choose Your Plan</Typography>
              <ToggleButtonGroup
                exclusive
                value={billingCycle}
                onChange={(e, val) => val && setBillingCycle(val)}
                size="small"
              >
                <ToggleButton value="monthly">Monthly</ToggleButton>
                <ToggleButton value="yearly">Yearly <Chip label="2mo free" size="small" color="success" sx={{ ml: 0.5 }} /></ToggleButton>
              </ToggleButtonGroup>
            </Box>

            <Grid container spacing={2}>
              {plans.map((plan) => {
                const planColor = PLAN_COLORS[plan.slug] || PLAN_COLORS.free;
                const isCurrent = plan.slug === currentSlug;
                const price = billingCycle === "yearly" ? plan.yearlyPrice : plan.monthlyPrice;
                const isDowngrade = ["free", "starter", "growth", "business", "premium"].indexOf(plan.slug) <
                  ["free", "starter", "growth", "business", "premium"].indexOf(currentSlug);

                return (
                  <Grid item xs={12} sm={6} md={4} lg={2.4} key={plan._id}>
                    <Card
                      elevation={0}
                      sx={{
                        height: "100%",
                        display: "flex",
                        flexDirection: "column",
                        borderRadius: 3,
                        border: isCurrent ? `2px solid ${planColor.accent}` : `1px solid #e2e8f0`,
                        bgcolor: isCurrent ? planColor.bg : "white",
                        position: "relative",
                        transition: "all 0.2s",
                        "&:hover": { boxShadow: 3, borderColor: planColor.accent },
                      }}
                    >
                      {plan.slug === "premium" && (
                        <Box sx={{ position: "absolute", top: -10, left: "50%", transform: "translateX(-50%)", bgcolor: "#f97316", color: "white", px: 1.5, py: 0.3, borderRadius: 99, fontSize: "0.65rem", fontWeight: 700, whiteSpace: "nowrap" }}>
                          MOST POPULAR
                        </Box>
                      )}
                      <CardContent sx={{ flex: 1, display: "flex", flexDirection: "column", p: 2.5 }}>
                        <Typography variant="h6" fontWeight="bold" mb={0.5}>{plan.name}</Typography>
                        <Typography variant="h4" fontWeight="bold" color={planColor.accent}>
                          {price === 0 ? "Free" : formatNaira(price)}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" mb={2}>
                          /{billingCycle === "yearly" ? "year (save 2 months)" : "month"}
                        </Typography>

                        <Divider sx={{ mb: 1.5 }} />

                        <Box sx={{ flex: 1 }}>
                          {plan.features?.map((feat, idx) => (
                            <Box key={idx} sx={{ display: "flex", alignItems: "flex-start", gap: 1, mb: 0.8 }}>
                              <FaCheck size={10} color={planColor.accent} style={{ marginTop: 3 }} />
                              <Typography variant="caption" color="text.secondary">{feat}</Typography>
                            </Box>
                          ))}
                        </Box>

                        {!isCurrent ? (
                          <Button
                            fullWidth
                            variant={isDowngrade ? "outlined" : "contained"}
                            disabled={paying && selectedPlan === plan.slug}
                            onClick={() => {
                              if (isDowngrade) {
                                setOpenDialog(true);
                                setSelectedPlan(plan.slug);
                              } else {
                                handleSubscribe(plan.slug);
                              }
                            }}
                            sx={{ mt: 2, textTransform: "none", borderRadius: 2 }}
                          >
                            {paying && selectedPlan === plan.slug ? <CircularProgress size={20} /> : isDowngrade ? "Downgrade" : "Subscribe"}
                          </Button>
                        ) : (
                          <Chip label="Current Plan" color="primary" sx={{ mt: 2, width: "100%" }} />
                        )}
                      </CardContent>
                    </Card>
                  </Grid>
                );
              })}
            </Grid>
          </Box>

          {/* Payment History */}
          {payments.length > 0 && (
            <Paper elevation={0} sx={{ p: 3, mb: 3, borderRadius: 3, border: "1px solid #e2e8f0" }}>
              <Typography variant="h6" fontWeight="bold" mb={2} sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <MdPayment /> Payment History
              </Typography>
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Date</TableCell>
                      <TableCell>Plan</TableCell>
                      <TableCell>Amount</TableCell>
                      <TableCell>Cycle</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell>Invoice</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {payments.slice(0, 10).map((p) => (
                      <TableRow key={p._id}>
                        <TableCell>{formatDate(p.paidAt || p.createdAt)}</TableCell>
                        <TableCell sx={{ textTransform: "uppercase", fontWeight: 600 }}>{p.planSlug}</TableCell>
                        <TableCell>{formatNaira(p.amount)}</TableCell>
                        <TableCell>{p.billingCycle}</TableCell>
                        <TableCell>
                          <Chip label={p.paymentStatus} size="small" color={p.paymentStatus === "completed" ? "success" : "error"} />
                        </TableCell>
                        <TableCell>
                          <Typography variant="caption" sx={{ fontFamily: "monospace" }}>{p.invoiceNumber || "—"}</Typography>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Paper>
          )}

          {/* History Log */}
          {history.length > 0 && (
            <Paper elevation={0} sx={{ p: 3, borderRadius: 3, border: "1px solid #e2e8f0" }}>
              <Typography variant="h6" fontWeight="bold" mb={2} sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <FaHistory /> Subscription History
              </Typography>
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Date</TableCell>
                      <TableCell>Action</TableCell>
                      <TableCell>From</TableCell>
                      <TableCell>To</TableCell>
                      <TableCell>Amount</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {history.slice(0, 20).map((h) => (
                      <TableRow key={h._id}>
                        <TableCell>{formatDate(h.createdAt)}</TableCell>
                        <TableCell>
                          <Chip
                            label={h.action.replace(/_/g, " ")}
                            size="small"
                            variant="outlined"
                            color={
                              h.action.includes("upgrade") || h.action.includes("activated") || h.action.includes("renewed") || h.action.includes("created") ? "success" :
                              h.action.includes("downgrade") || h.action.includes("expired") || h.action.includes("failed") ? "warning" :
                              h.action.includes("cancelled") || h.action.includes("suspended") ? "error" : "default"
                            }
                          />
                        </TableCell>
                        <TableCell sx={{ textTransform: "uppercase" }}>{h.fromPlan?.slug || "—"}</TableCell>
                        <TableCell sx={{ textTransform: "uppercase" }}>{h.toPlan?.slug || "—"}</TableCell>
                        <TableCell>{h.amount ? formatNaira(h.amount) : "—"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Paper>
          )}
        </div>
      </div>

      {/* Downgrade Confirmation Dialog */}
      <Dialog open={openDialog} onClose={() => setOpenDialog(false)}>
        <DialogTitle>Confirm Downgrade</DialogTitle>
        <DialogContent>
          Are you sure you want to schedule a downgrade to <strong>{selectedPlan?.toUpperCase()}</strong>?
          <ul style={{ marginTop: 8, paddingLeft: 20 }}>
            <li>You will keep your current plan until the end of the billing period</li>
            <li>The downgrade will take effect on {formatDate(mySub?.expiresAt)}</li>
            <li>Some features may become unavailable after downgrade</li>
            {mySub?.productLimits?.maxProducts > 0 && (
              <li>Your product limit will be reduced</li>
            )}
          </ul>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)}>Cancel</Button>
          <Button
            variant="contained"
            color="warning"
            disabled={actionLoading}
            onClick={async () => {
              await handleScheduleDowngrade(selectedPlan);
              setOpenDialog(false);
            }}
          >
            {actionLoading ? <CircularProgress size={20} /> : "Confirm Downgrade"}
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
};

export default SubscriptionPage;
