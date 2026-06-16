import React, { useEffect, useState, useCallback } from "react";
import {
  Box, Paper, Typography, Button, Grid, Card, CardContent, Chip,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  CircularProgress, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Select, MenuItem, FormControl, InputLabel, Tabs, Tab,
  Alert, LinearProgress,
} from "@mui/material";
import { FaCrown, FaCheck, FaTimes, FaBan, FaTrash, FaEdit } from "react-icons/fa";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import DashboardHeader from "@/components/admin/layout/DashboardHeader";
import DashboardSideBar from "@/components/admin/layout/DashboardSidebar";
import withAdminAuth from "@/lib/withAdminAuth";
import axios from "axios";
import { toast } from "react-toastify";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const axiosInstance = axios.create({
  baseURL: API,
  withCredentials: true,
});

const formatNaira = (amount) =>
  new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", minimumFractionDigits: 0 }).format(amount || 0);

const formatDate = (date) =>
  date ? new Date(date).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" }) : "—";

const SubscriptionsPage = () => {
  const [tab, setTab] = useState(0);
  const [loading, setLoading] = useState(true);
  const [plans, setPlans] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [stats, setStats] = useState(null);
  const [editPlan, setEditPlan] = useState(null);
  const [openPlanDialog, setOpenPlanDialog] = useState(false);
  const [openSubDialog, setOpenSubDialog] = useState(false);
  const [selectedSub, setSelectedSub] = useState(null);
  const [saving, setSaving] = useState(false);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [plansRes, subsRes, analyticsRes, statsRes] = await Promise.all([
        axiosInstance.get("/api/admin/subscriptions/plans"),
        axiosInstance.get("/api/admin/subscriptions/vendor-subscriptions?limit=100"),
        axiosInstance.get("/api/admin/subscriptions/revenue-analytics"),
        axiosInstance.get("/api/admin/subscriptions/dashboard-stats"),
      ]);
      setPlans(plansRes.data.plans);
      setSubscriptions(subsRes.data.subscriptions);
      setAnalytics(analyticsRes.data.analytics);
      setStats(statsRes.data.stats);
    } catch (err) {
      console.error("Failed to load subscription data:", err);
      toast.error("Failed to load subscription data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const handleEditPlan = async () => {
    if (!editPlan?._id) return;
    setSaving(true);
    try {
      const { data } = await axiosInstance.put(`/api/admin/subscriptions/plans/${editPlan._id}`, editPlan);
      toast.success("Plan updated");
      setOpenPlanDialog(false);
      fetchAll();
    } catch (err) {
      toast.error(err?.response?.data?.error || "Failed to update plan");
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateSub = async () => {
    if (!selectedSub?._id) return;
    setSaving(true);
    try {
      await axiosInstance.put(`/api/admin/subscriptions/vendor-subscriptions/${selectedSub._id}`, {
        planSlug: selectedSub.planSlug,
        status: selectedSub.status,
        billingCycle: selectedSub.billingCycle,
        autoRenew: selectedSub.autoRenew,
      });
      toast.success("Subscription updated");
      setOpenSubDialog(false);
      fetchAll();
    } catch (err) {
      toast.error(err?.response?.data?.error || "Failed to update subscription");
    } finally {
      setSaving(false);
    }
  };

  const handleForceDowngrade = async (id) => {
    if (!confirm("Force downgrade this vendor to FREE? This will deactivate sponsored products.")) return;
    try {
      await axiosInstance.post(`/api/admin/subscriptions/vendor-subscriptions/${id}/force-downgrade`);
      toast.success("Vendor downgraded to FREE");
      fetchAll();
    } catch (err) {
      toast.error(err?.response?.data?.error || "Failed");
    }
  };

  const handleSuspend = async (id) => {
    if (!confirm("Suspend this vendor's subscription?")) return;
    try {
      await axiosInstance.post(`/api/admin/subscriptions/vendor-subscriptions/${id}/suspend`);
      toast.success("Subscription suspended");
      fetchAll();
    } catch (err) {
      toast.error(err?.response?.data?.error || "Failed");
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100vh" }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      <DashboardHeader />
      <div className="flex flex-1 overflow-hidden">
        <div className="hidden 800px:block">
          <DashboardSideBar active={15} />
        </div>
        <div className="flex-1 overflow-y-auto p-4 md:p-6">
          <Typography variant="h5" fontWeight="bold" mb={3}>
            <FaCrown style={{ marginRight: 8 }} /> Subscription Management
          </Typography>

          {/* Stats Cards */}
          {stats && (
            <Grid container spacing={2} sx={{ mb: 3 }}>
              <Grid item xs={6} sm={4} md={2.4}>
                <Card elevation={0} sx={{ border: "1px solid #e2e8f0", borderRadius: 3, p: 2, textAlign: "center" }}>
                  <Typography variant="h4" fontWeight="bold" color="primary.main">{stats.vendorsOnPaidPlans}</Typography>
                  <Typography variant="caption" color="text.secondary">Paid Subscriptions</Typography>
                </Card>
              </Grid>
              <Grid item xs={6} sm={4} md={2.4}>
                <Card elevation={0} sx={{ border: "1px solid #e2e8f0", borderRadius: 3, p: 2, textAlign: "center" }}>
                  <Typography variant="h4" fontWeight="bold" color="success.main">{stats.vendorsOnFree}</Typography>
                  <Typography variant="caption" color="text.secondary">Free Plan</Typography>
                </Card>
              </Grid>
              <Grid item xs={6} sm={4} md={2.4}>
                <Card elevation={0} sx={{ border: "1px solid #e2e8f0", borderRadius: 3, p: 2, textAlign: "center" }}>
                  <Typography variant="h4" fontWeight="bold" color="warning.main">{stats.totalGracePeriod}</Typography>
                  <Typography variant="caption" color="text.secondary">Grace Period</Typography>
                </Card>
              </Grid>
              <Grid item xs={6} sm={4} md={2.4}>
                <Card elevation={0} sx={{ border: "1px solid #e2e8f0", borderRadius: 3, p: 2, textAlign: "center" }}>
                  <Typography variant="h4" fontWeight="bold" color="error.main">{stats.totalExpired}</Typography>
                  <Typography variant="caption" color="text.secondary">Expired</Typography>
                </Card>
              </Grid>
              <Grid item xs={6} sm={4} md={2.4}>
                <Card elevation={0} sx={{ border: "1px solid #e2e8f0", borderRadius: 3, p: 2, textAlign: "center" }}>
                  <Typography variant="h4" fontWeight="bold">{formatNaira(stats.revenueThisMonth)}</Typography>
                  <Typography variant="caption" color="text.secondary">Revenue (Month)</Typography>
                </Card>
              </Grid>
            </Grid>
          )}

          <Tabs value={tab} onChange={(e, v) => setTab(v)} sx={{ mb: 3 }}>
            <Tab label="Plans" />
            <Tab label="Vendor Subscriptions" />
            <Tab label="Revenue Analytics" />
          </Tabs>

          {/* ─── TAB 0: Plans ─── */}
          {tab === 0 && (
            <Paper elevation={0} sx={{ borderRadius: 3, border: "1px solid #e2e8f0", overflow: "hidden" }}>
              <Box sx={{ p: 2, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <Typography variant="h6" fontWeight="bold">Subscription Plans</Typography>
              </Box>
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Name</TableCell>
                      <TableCell>Monthly</TableCell>
                      <TableCell>Yearly</TableCell>
                      <TableCell>Multiplier</TableCell>
                      <TableCell>Product Limit</TableCell>
                      <TableCell>Sponsored Boost</TableCell>
                      <TableCell>Vendors</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell>Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {plans.map((plan) => {
                      const vendorCount = subscriptions.filter((s) => s.planSlug === plan.slug).length;
                      return (
                        <TableRow key={plan._id} hover>
                          <TableCell sx={{ fontWeight: 600, textTransform: "uppercase" }}>{plan.name}</TableCell>
                          <TableCell>{plan.monthlyPrice === 0 ? "Free" : formatNaira(plan.monthlyPrice)}</TableCell>
                          <TableCell>{plan.yearlyPrice === 0 ? "Free" : formatNaira(plan.yearlyPrice)}</TableCell>
                          <TableCell><Chip label={`${plan.rankingMultiplier}x`} size="small" color="primary" /></TableCell>
                          <TableCell>{plan.productLimit === -1 ? "∞" : plan.productLimit}</TableCell>
                          <TableCell>{plan.sponsoredBoost}</TableCell>
                          <TableCell>{vendorCount}</TableCell>
                          <TableCell>
                            <Chip label={plan.isActive ? "Active" : "Inactive"} size="small" color={plan.isActive ? "success" : "default"} />
                          </TableCell>
                          <TableCell>
                            <Button
                              size="small"
                              startIcon={<FaEdit />}
                              onClick={() => { setEditPlan(plan); setOpenPlanDialog(true); }}
                              sx={{ textTransform: "none", mr: 1 }}
                            >
                              Edit
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            </Paper>
          )}

          {/* ─── TAB 1: Vendor Subscriptions ─── */}
          {tab === 1 && (
            <Paper elevation={0} sx={{ borderRadius: 3, border: "1px solid #e2e8f0", overflow: "hidden" }}>
              <Box sx={{ p: 2 }}>
                <Typography variant="h6" fontWeight="bold">Vendor Subscriptions</Typography>
              </Box>
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Vendor</TableCell>
                      <TableCell>Plan</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell>Billing</TableCell>
                      <TableCell>Auto-Renew</TableCell>
                      <TableCell>Expires</TableCell>
                      <TableCell>Products</TableCell>
                      <TableCell>Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {subscriptions.map((sub) => (
                      <TableRow key={sub._id} hover>
                        <TableCell>
                          <Typography variant="body2" fontWeight={600}>{sub.vendor?.name || "—"}</Typography>
                          <Typography variant="caption" color="text.secondary">{sub.vendor?.email}</Typography>
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={sub.planSlug?.toUpperCase()}
                            size="small"
                            color={sub.planSlug === "free" ? "default" : sub.planSlug === "premium" ? "warning" : "primary"}
                          />
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={sub.status?.replace(/_/g, " ")}
                            size="small"
                            color={sub.status === "active" ? "success" : sub.status === "grace_period" ? "warning" : sub.status === "expired" ? "error" : "default"}
                          />
                        </TableCell>
                        <TableCell>{sub.billingCycle}</TableCell>
                        <TableCell>
                          <Chip label={sub.autoRenew ? "On" : "Off"} size="small" color={sub.autoRenew ? "success" : "default"} />
                        </TableCell>
                        <TableCell>{formatDate(sub.expiresAt)}</TableCell>
                        <TableCell>
                          {sub.productLimits?.maxProducts === -1
                            ? `${sub.usage?.currentProducts || "?"} / ∞`
                            : `${sub.usage?.currentProducts || "?"} / ${sub.productLimits?.maxProducts || "?"}`}
                        </TableCell>
                        <TableCell>
                          <Button
                            size="small"
                            onClick={() => {
                              setSelectedSub({ ...sub });
                              setOpenSubDialog(true);
                            }}
                            sx={{ textTransform: "none", minWidth: "auto", mr: 0.5 }}
                          >
                            Edit
                          </Button>
                          {sub.planSlug !== "free" && (
                            <>
                              <Button
                                size="small"
                                color="warning"
                                onClick={() => handleForceDowngrade(sub._id)}
                                sx={{ textTransform: "none", minWidth: "auto", mr: 0.5 }}
                              >
                                Downgrade
                              </Button>
                              <Button
                                size="small"
                                color="error"
                                onClick={() => handleSuspend(sub._id)}
                                sx={{ textTransform: "none", minWidth: "auto" }}
                              >
                                Suspend
                              </Button>
                            </>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Paper>
          )}

          {/* ─── TAB 2: Revenue Analytics ─── */}
          {tab === 2 && analytics && (
            <Grid container spacing={3}>
              <Grid item xs={12} md={8}>
                <Paper elevation={0} sx={{ p: 3, borderRadius: 3, border: "1px solid #e2e8f0" }}>
                  <Typography variant="h6" fontWeight="bold" mb={2}>Monthly Revenue</Typography>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={analytics.monthlyRevenue || []}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis tickFormatter={(v) => `₦${(v / 1000).toFixed(0)}k`} />
                      <Tooltip formatter={(val) => formatNaira(val)} />
                      <Line type="monotone" dataKey="total" stroke="#3b82f6" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </Paper>
              </Grid>
              <Grid item xs={12} md={4}>
                <Paper elevation={0} sx={{ p: 3, borderRadius: 3, border: "1px solid #e2e8f0" }}>
                  <Typography variant="h6" fontWeight="bold" mb={2}>Revenue by Plan</Typography>
                  {analytics.revenueByPlan?.map((r) => (
                    <Box key={r._id} sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1.5 }}>
                      <Chip label={r._id?.toUpperCase() || "UNKNOWN"} size="small" />
                      <Typography variant="body2" fontWeight={600}>{formatNaira(r.total)}</Typography>
                    </Box>
                  ))}
                  <Box sx={{ mt: 2, pt: 2, borderTop: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between" }}>
                    <Typography variant="body2" fontWeight="bold">Total</Typography>
                    <Typography variant="body2" fontWeight="bold">{formatNaira(analytics.totalRevenue)}</Typography>
                  </Box>
                  <Typography variant="caption" color="text.secondary" display="block" mt={1}>
                    {analytics.totalTransactions} transactions
                  </Typography>
                </Paper>

                <Paper elevation={0} sx={{ p: 3, mt: 3, borderRadius: 3, border: "1px solid #e2e8f0" }}>
                  <Typography variant="h6" fontWeight="bold" mb={2}>Vendor Distribution</Typography>
                  {analytics.planDistribution?.map((d) => (
                    <Box key={d._id} sx={{ mb: 1.5 }}>
                      <Box sx={{ display: "flex", justifyContent: "space-between", mb: 0.3 }}>
                        <Typography variant="caption" sx={{ textTransform: "uppercase" }}>{d._id}</Typography>
                        <Typography variant="caption" fontWeight={600}>{d.count}</Typography>
                      </Box>
                      <LinearProgress
                        variant="determinate"
                        value={(d.count / Math.max(...analytics.planDistribution.map((x) => x.count), 1)) * 100}
                        sx={{ height: 6, borderRadius: 3 }}
                      />
                    </Box>
                  ))}
                </Paper>
              </Grid>

              <Grid item xs={12}>
                <Paper elevation={0} sx={{ p: 3, borderRadius: 3, border: "1px solid #e2e8f0" }}>
                  <Typography variant="h6" fontWeight="bold" mb={2}>Recent Payments</Typography>
                  <TableContainer>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Date</TableCell>
                          <TableCell>Vendor</TableCell>
                          <TableCell>Plan</TableCell>
                          <TableCell>Amount</TableCell>
                          <TableCell>Cycle</TableCell>
                          <TableCell>Reference</TableCell>
                          <TableCell>Invoice</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {analytics.recentPayments?.map((p) => (
                          <TableRow key={p._id} hover>
                            <TableCell>{formatDate(p.paidAt || p.createdAt)}</TableCell>
                            <TableCell>
                              <Typography variant="body2" fontWeight={600}>{p.vendor?.name || "—"}</Typography>
                              <Typography variant="caption" color="text.secondary">{p.vendor?.email}</Typography>
                            </TableCell>
                            <TableCell>
                              <Chip label={p.planSlug?.toUpperCase()} size="small" />
                            </TableCell>
                            <TableCell>{formatNaira(p.amount)}</TableCell>
                            <TableCell>{p.billingCycle}</TableCell>
                            <TableCell>
                              <Typography variant="caption" sx={{ fontFamily: "monospace" }}>{p.paystackReference?.slice(0, 12)}...</Typography>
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
              </Grid>
            </Grid>
          )}
        </div>
      </div>

      {/* Edit Plan Dialog */}
      <Dialog open={openPlanDialog} onClose={() => setOpenPlanDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Edit Plan: {editPlan?.name}</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={6}>
              <TextField fullWidth label="Monthly Price (₦)" type="number"
                value={editPlan?.monthlyPrice || 0}
                onChange={(e) => setEditPlan({ ...editPlan, monthlyPrice: Number(e.target.value) })}
              />
            </Grid>
            <Grid item xs={6}>
              <TextField fullWidth label="Yearly Price (₦)" type="number"
                value={editPlan?.yearlyPrice || 0}
                onChange={(e) => setEditPlan({ ...editPlan, yearlyPrice: Number(e.target.value) })}
              />
            </Grid>
            <Grid item xs={4}>
              <TextField fullWidth label="Ranking Multiplier" type="number" inputProps={{ step: 0.1 }}
                value={editPlan?.rankingMultiplier || 1.0}
                onChange={(e) => setEditPlan({ ...editPlan, rankingMultiplier: Number(e.target.value) })}
              />
            </Grid>
            <Grid item xs={4}>
              <TextField fullWidth label="Product Limit" type="number"
                value={editPlan?.productLimit || 0}
                onChange={(e) => setEditPlan({ ...editPlan, productLimit: Number(e.target.value) })}
              />
            </Grid>
            <Grid item xs={4}>
              <TextField fullWidth label="Sponsored Boost" type="number"
                value={editPlan?.sponsoredBoost || 0}
                onChange={(e) => setEditPlan({ ...editPlan, sponsoredBoost: Number(e.target.value) })}
              />
            </Grid>
            <Grid item xs={6}>
              <FormControl fullWidth>
                <InputLabel>Active</InputLabel>
                <Select value={editPlan?.isActive ? "true" : "false"}
                  onChange={(e) => setEditPlan({ ...editPlan, isActive: e.target.value === "true" })}
                >
                  <MenuItem value="true">Active</MenuItem>
                  <MenuItem value="false">Inactive</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={6}>
              <TextField fullWidth label="Badge" value={editPlan?.vendorBadge || ""}
                onChange={(e) => setEditPlan({ ...editPlan, vendorBadge: e.target.value })}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenPlanDialog(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleEditPlan} disabled={saving}>
            {saving ? <CircularProgress size={20} /> : "Save Changes"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit Subscription Dialog */}
      <Dialog open={openSubDialog} onClose={() => setOpenSubDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Edit Subscription</DialogTitle>
        <DialogContent>
          {selectedSub && (
            <Grid container spacing={2} sx={{ mt: 1 }}>
              <Grid item xs={12}>
                <Typography variant="body2" fontWeight={600}>Vendor: {selectedSub.vendor?.name} ({selectedSub.vendor?.email})</Typography>
              </Grid>
              <Grid item xs={6}>
                <FormControl fullWidth>
                  <InputLabel>Plan</InputLabel>
                  <Select value={selectedSub.planSlug}
                    onChange={(e) => setSelectedSub({ ...selectedSub, planSlug: e.target.value })}
                  >
                    {["free", "starter", "growth", "business", "premium"].map((s) => (
                      <MenuItem key={s} value={s}>{s.toUpperCase()}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={6}>
                <FormControl fullWidth>
                  <InputLabel>Status</InputLabel>
                  <Select value={selectedSub.status}
                    onChange={(e) => setSelectedSub({ ...selectedSub, status: e.target.value })}
                  >
                    {["active", "inactive", "expired", "cancelled", "suspended", "grace_period"].map((s) => (
                      <MenuItem key={s} value={s}>{s.replace(/_/g, " ")}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={6}>
                <FormControl fullWidth>
                  <InputLabel>Billing Cycle</InputLabel>
                  <Select value={selectedSub.billingCycle}
                    onChange={(e) => setSelectedSub({ ...selectedSub, billingCycle: e.target.value })}
                  >
                    <MenuItem value="monthly">Monthly</MenuItem>
                    <MenuItem value="yearly">Yearly</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={6}>
                <FormControl fullWidth>
                  <InputLabel>Auto-Renew</InputLabel>
                  <Select value={selectedSub.autoRenew ? "true" : "false"}
                    onChange={(e) => setSelectedSub({ ...selectedSub, autoRenew: e.target.value === "true" })}
                  >
                    <MenuItem value="true">On</MenuItem>
                    <MenuItem value="false">Off</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
            </Grid>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenSubDialog(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleUpdateSub} disabled={saving}>
            {saving ? <CircularProgress size={20} /> : "Update"}
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
};

export default withAdminAuth(SubscriptionsPage);
