import React, { useEffect, useState, useCallback } from "react";
import { Crown, Check, X, Ban, Trash2, Pencil, Loader2 } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import DashboardHeader from "@/components/admin/layout/DashboardHeader";
import DashboardSideBar from "@/components/admin/layout/DashboardSidebar";
import withAdminAuth from "@/lib/withAdminAuth";
import axios from "axios";
import { toast } from "react-toastify";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Label } from "@/components/ui/label";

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
  const [tab, setTab] = useState("plans");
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
        axiosInstance.get("/api/admin/subscription-plans"),
        axiosInstance.get("/api/admin/vendor-subscriptions?limit=100"),
        axiosInstance.get("/api/admin/subscription-analytics"),
        axiosInstance.get("/api/admin/subscription-stats"),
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
      await axiosInstance.put(`/api/admin/subscription-plans/${editPlan._id}`, editPlan);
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
      await axiosInstance.put(`/api/admin/vendor-subscriptions/${selectedSub._id}`, {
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
      await axiosInstance.post(`/api/admin/vendor-subscriptions/${id}/force-downgrade`);
      toast.success("Vendor downgraded to FREE");
      fetchAll();
    } catch (err) {
      toast.error(err?.response?.data?.error || "Failed");
    }
  };

  const handleSuspend = async (id) => {
    if (!confirm("Suspend this vendor's subscription?")) return;
    try {
      await axiosInstance.post(`/api/admin/vendor-subscriptions/${id}/suspend`);
      toast.success("Subscription suspended");
      fetchAll();
    } catch (err) {
      toast.error(err?.response?.data?.error || "Failed");
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
      </div>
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
          <h1 className="text-2xl font-bold mb-6 flex items-center">
            <Crown className="mr-2 h-6 w-6" /> Subscription Management
          </h1>

          {/* Stats Cards */}
          {stats && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4 mb-6">
              <Card className="text-center">
                <CardContent className="p-4">
                  <div className="text-2xl font-bold text-blue-600">{stats.vendorsOnPaidPlans}</div>
                  <div className="text-xs text-gray-500 uppercase tracking-wider mt-1">Paid Subscriptions</div>
                </CardContent>
              </Card>
              <Card className="text-center">
                <CardContent className="p-4">
                  <div className="text-2xl font-bold text-green-600">{stats.vendorsOnFree}</div>
                  <div className="text-xs text-gray-500 uppercase tracking-wider mt-1">Free Plan</div>
                </CardContent>
              </Card>
              <Card className="text-center">
                <CardContent className="p-4">
                  <div className="text-2xl font-bold text-amber-500">{stats.totalGracePeriod}</div>
                  <div className="text-xs text-gray-500 uppercase tracking-wider mt-1">Grace Period</div>
                </CardContent>
              </Card>
              <Card className="text-center">
                <CardContent className="p-4">
                  <div className="text-2xl font-bold text-red-500">{stats.totalExpired}</div>
                  <div className="text-xs text-gray-500 uppercase tracking-wider mt-1">Expired</div>
                </CardContent>
              </Card>
              <Card className="text-center">
                <CardContent className="p-4">
                  <div className="text-2xl font-bold">{formatNaira(stats.revenueThisMonth)}</div>
                  <div className="text-xs text-gray-500 uppercase tracking-wider mt-1">Revenue (Month)</div>
                </CardContent>
              </Card>
            </div>
          )}

          <Tabs value={tab} onValueChange={setTab} className="mb-6">
            <TabsList className="mb-4">
              <TabsTrigger value="plans">Plans</TabsTrigger>
              <TabsTrigger value="subscriptions">Vendor Subscriptions</TabsTrigger>
              <TabsTrigger value="analytics">Revenue Analytics</TabsTrigger>
            </TabsList>

            {/* ─── TAB: Plans ─── */}
            <TabsContent value="plans">
              <Card>
                <CardHeader className="py-4">
                  <CardTitle className="text-lg">Subscription Plans</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Monthly</TableHead>
                        <TableHead>Yearly</TableHead>
                        <TableHead>Multiplier</TableHead>
                        <TableHead>Product Limit</TableHead>
                        <TableHead>Sponsored Boost</TableHead>
                        <TableHead>Vendors</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {plans.map((plan) => {
                        const vendorCount = subscriptions.filter((s) => s.planSlug === plan.slug).length;
                        return (
                          <TableRow key={plan._id}>
                            <TableCell className="font-semibold uppercase">{plan.name}</TableCell>
                            <TableCell>{plan.monthlyPrice === 0 ? "Free" : formatNaira(plan.monthlyPrice)}</TableCell>
                            <TableCell>{plan.yearlyPrice === 0 ? "Free" : formatNaira(plan.yearlyPrice)}</TableCell>
                            <TableCell><Badge variant="secondary">{plan.rankingMultiplier}x</Badge></TableCell>
                            <TableCell>{plan.productLimit === -1 ? "∞" : plan.productLimit}</TableCell>
                            <TableCell>{plan.sponsoredBoost}</TableCell>
                            <TableCell>{vendorCount}</TableCell>
                            <TableCell>
                              <Badge 
                                variant={plan.isActive ? "default" : "secondary"}
                                className={plan.isActive ? "bg-green-500 hover:bg-green-600" : ""}
                              >
                                {plan.isActive ? "Active" : "Inactive"}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => { setEditPlan(plan); setOpenPlanDialog(true); }}
                              >
                                <Pencil className="w-4 h-4 mr-2" /> Edit
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>

            {/* ─── TAB: Vendor Subscriptions ─── */}
            <TabsContent value="subscriptions">
              <Card>
                <CardHeader className="py-4">
                  <CardTitle className="text-lg">Vendor Subscriptions</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Vendor</TableHead>
                        <TableHead>Plan</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Billing</TableHead>
                        <TableHead>Auto-Renew</TableHead>
                        <TableHead>Expires</TableHead>
                        <TableHead>Products</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {subscriptions.map((sub) => (
                        <TableRow key={sub._id}>
                          <TableCell>
                            <div className="font-semibold text-sm">{sub.vendor?.name || "—"}</div>
                            <div className="text-xs text-gray-500">{sub.vendor?.email}</div>
                          </TableCell>
                          <TableCell>
                            <Badge 
                              variant={sub.planSlug === "free" ? "secondary" : "default"}
                              className={`uppercase ${sub.planSlug === "premium" ? "bg-amber-500 hover:bg-amber-600" : ""}`}
                            >
                              {sub.planSlug}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge 
                              variant={
                                sub.status === "active" ? "default" : 
                                sub.status === "expired" ? "destructive" : "secondary"
                              }
                              className={`capitalize ${
                                sub.status === "active" ? "bg-green-500 hover:bg-green-600" : 
                                sub.status === "grace_period" ? "bg-amber-500 hover:bg-amber-600 text-white" : ""
                              }`}
                            >
                              {sub.status?.replace(/_/g, " ")}
                            </Badge>
                          </TableCell>
                          <TableCell className="capitalize">{sub.billingCycle}</TableCell>
                          <TableCell>
                            <Badge 
                              variant={sub.autoRenew ? "default" : "secondary"}
                              className={sub.autoRenew ? "bg-green-500 hover:bg-green-600" : ""}
                            >
                              {sub.autoRenew ? "On" : "Off"}
                            </Badge>
                          </TableCell>
                          <TableCell>{formatDate(sub.expiresAt)}</TableCell>
                          <TableCell>
                            {sub.productLimits?.maxProducts === -1
                              ? `${sub.usage?.currentProducts || "?"} / ∞`
                              : `${sub.usage?.currentProducts || "?"} / ${sub.productLimits?.maxProducts || "?"}`}
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setSelectedSub({ ...sub });
                                  setOpenSubDialog(true);
                                }}
                              >
                                Edit
                              </Button>
                              {sub.planSlug !== "free" && (
                                <>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="text-amber-600 border-amber-200 hover:bg-amber-50"
                                    onClick={() => handleForceDowngrade(sub._id)}
                                  >
                                    Downgrade
                                  </Button>
                                  <Button
                                    variant="destructive"
                                    size="sm"
                                    onClick={() => handleSuspend(sub._id)}
                                  >
                                    Suspend
                                  </Button>
                                </>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>

            {/* ─── TAB: Revenue Analytics ─── */}
            <TabsContent value="analytics">
              {analytics && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <Card className="md:col-span-2">
                    <CardHeader>
                      <CardTitle>Monthly Revenue</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="h-[300px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={analytics.monthlyRevenue || []}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="month" />
                            <YAxis tickFormatter={(v) => `₦${(v / 1000).toFixed(0)}k`} />
                            <Tooltip formatter={(val) => formatNaira(val)} />
                            <Line type="monotone" dataKey="total" stroke="#3b82f6" strokeWidth={2} />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>

                  <div className="flex flex-col gap-6">
                    <Card>
                      <CardHeader>
                        <CardTitle>Revenue by Plan</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-4">
                          {analytics.revenueByPlan?.map((r) => (
                            <div key={r._id} className="flex justify-between items-center">
                              <Badge variant="outline" className="uppercase">{r._id || "UNKNOWN"}</Badge>
                              <span className="font-semibold text-sm">{formatNaira(r.total)}</span>
                            </div>
                          ))}
                          <div className="pt-4 border-t flex justify-between items-center font-bold">
                            <span>Total</span>
                            <span>{formatNaira(analytics.totalRevenue)}</span>
                          </div>
                          <div className="text-xs text-gray-500 mt-2">
                            {analytics.totalTransactions} transactions
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle>Vendor Distribution</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-4">
                          {analytics.planDistribution?.map((d) => (
                            <div key={d._id}>
                              <div className="flex justify-between mb-1 text-xs font-medium">
                                <span className="uppercase">{d._id}</span>
                                <span>{d.count}</span>
                              </div>
                              <Progress 
                                value={(d.count / Math.max(...analytics.planDistribution.map((x) => x.count), 1)) * 100} 
                                className="h-2" 
                              />
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  <Card className="md:col-span-3">
                    <CardHeader>
                      <CardTitle>Recent Payments</CardTitle>
                    </CardHeader>
                    <CardContent className="p-0">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Date</TableHead>
                            <TableHead>Vendor</TableHead>
                            <TableHead>Plan</TableHead>
                            <TableHead>Amount</TableHead>
                            <TableHead>Cycle</TableHead>
                            <TableHead>Reference</TableHead>
                            <TableHead>Invoice</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {analytics.recentPayments?.map((p) => (
                            <TableRow key={p._id}>
                              <TableCell>{formatDate(p.paidAt || p.createdAt)}</TableCell>
                              <TableCell>
                                <div className="font-semibold text-sm">{p.vendor?.name || "—"}</div>
                                <div className="text-xs text-gray-500">{p.vendor?.email}</div>
                              </TableCell>
                              <TableCell>
                                <Badge variant="outline" className="uppercase">{p.planSlug}</Badge>
                              </TableCell>
                              <TableCell>{formatNaira(p.amount)}</TableCell>
                              <TableCell className="capitalize">{p.billingCycle}</TableCell>
                              <TableCell className="font-mono text-xs">
                                {p.paystackReference?.slice(0, 12)}...
                              </TableCell>
                              <TableCell className="font-mono text-xs">
                                {p.invoiceNumber || "—"}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </CardContent>
                  </Card>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Edit Plan Dialog */}
      <Dialog open={openPlanDialog} onOpenChange={setOpenPlanDialog}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Edit Plan: {editPlan?.name}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="monthlyPrice">Monthly Price (₦)</Label>
              <Input
                id="monthlyPrice"
                type="number"
                value={editPlan?.monthlyPrice || 0}
                onChange={(e) => setEditPlan({ ...editPlan, monthlyPrice: Number(e.target.value) })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="yearlyPrice">Yearly Price (₦)</Label>
              <Input
                id="yearlyPrice"
                type="number"
                value={editPlan?.yearlyPrice || 0}
                onChange={(e) => setEditPlan({ ...editPlan, yearlyPrice: Number(e.target.value) })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="rankingMultiplier">Ranking Multiplier</Label>
              <Input
                id="rankingMultiplier"
                type="number"
                step="0.1"
                value={editPlan?.rankingMultiplier || 1.0}
                onChange={(e) => setEditPlan({ ...editPlan, rankingMultiplier: Number(e.target.value) })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="productLimit">Product Limit</Label>
              <Input
                id="productLimit"
                type="number"
                value={editPlan?.productLimit || 0}
                onChange={(e) => setEditPlan({ ...editPlan, productLimit: Number(e.target.value) })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sponsoredBoost">Sponsored Boost</Label>
              <Input
                id="sponsoredBoost"
                type="number"
                value={editPlan?.sponsoredBoost || 0}
                onChange={(e) => setEditPlan({ ...editPlan, sponsoredBoost: Number(e.target.value) })}
              />
            </div>
            <div className="space-y-2">
              <Label>Active Status</Label>
              <Select 
                value={editPlan?.isActive ? "true" : "false"}
                onValueChange={(val) => setEditPlan({ ...editPlan, isActive: val === "true" })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="true">Active</SelectItem>
                  <SelectItem value="false">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2 space-y-2">
              <Label htmlFor="vendorBadge">Badge</Label>
              <Input
                id="vendorBadge"
                value={editPlan?.vendorBadge || ""}
                onChange={(e) => setEditPlan({ ...editPlan, vendorBadge: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenPlanDialog(false)}>Cancel</Button>
            <Button onClick={handleEditPlan} disabled={saving}>
              {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Subscription Dialog */}
      <Dialog open={openSubDialog} onOpenChange={setOpenSubDialog}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Edit Subscription</DialogTitle>
          </DialogHeader>
          {selectedSub && (
            <div className="grid grid-cols-2 gap-4 py-4">
              <div className="col-span-2">
                <div className="font-semibold text-sm">Vendor: {selectedSub.vendor?.name} ({selectedSub.vendor?.email})</div>
              </div>
              <div className="space-y-2">
                <Label>Plan</Label>
                <Select
                  value={selectedSub.planSlug}
                  onValueChange={(val) => setSelectedSub({ ...selectedSub, planSlug: val })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select Plan" />
                  </SelectTrigger>
                  <SelectContent>
                    {["free", "starter", "growth", "business", "premium"].map((s) => (
                      <SelectItem key={s} value={s}>{s.toUpperCase()}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <Select
                  value={selectedSub.status}
                  onValueChange={(val) => setSelectedSub({ ...selectedSub, status: val })}
                >
                  <SelectTrigger className="capitalize">
                    <SelectValue placeholder="Select Status" />
                  </SelectTrigger>
                  <SelectContent>
                    {["active", "inactive", "expired", "cancelled", "suspended", "grace_period"].map((s) => (
                      <SelectItem key={s} value={s} className="capitalize">{s.replace(/_/g, " ")}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Billing Cycle</Label>
                <Select
                  value={selectedSub.billingCycle}
                  onValueChange={(val) => setSelectedSub({ ...selectedSub, billingCycle: val })}
                >
                  <SelectTrigger className="capitalize">
                    <SelectValue placeholder="Select Cycle" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="yearly">Yearly</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Auto-Renew</Label>
                <Select
                  value={selectedSub.autoRenew ? "true" : "false"}
                  onValueChange={(val) => setSelectedSub({ ...selectedSub, autoRenew: val === "true" })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Auto-Renew" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="true">On</SelectItem>
                    <SelectItem value="false">Off</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenSubDialog(false)}>Cancel</Button>
            <Button onClick={handleUpdateSub} disabled={saving}>
              {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : "Update"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default withAdminAuth(SubscriptionsPage);
