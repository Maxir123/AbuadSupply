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

import axiosInstance from "@/utils/axiosInstance";
import { formatNaira, koboToNaira, nairaToKobo } from "@/utils/format";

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

  const openPlanEditor = (plan) => {
    setEditPlan({
      ...plan,
      monthlyPrice: koboToNaira(plan.monthlyPrice || 0),
      yearlyPrice: koboToNaira(plan.yearlyPrice || 0),
    });
    setOpenPlanDialog(true);
  };

  const handleEditPlan = async () => {
    if (!editPlan?._id) return;
    setSaving(true);
    try {
      await axiosInstance.put(`/api/admin/subscription-plans/${editPlan._id}`, {
        ...editPlan,
        monthlyPrice: nairaToKobo(editPlan.monthlyPrice || 0),
        yearlyPrice: nairaToKobo(editPlan.yearlyPrice || 0),
      });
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
        <Loader2 className="w-6 h-6 md:w-8 md:h-8 animate-spin text-blue-500" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      <DashboardHeader />
      <div className="flex flex-1 min-h-0 overflow-hidden">

        <div className="hidden 800px:block">
          <DashboardSideBar active={13} />
        </div>
        <div className="flex-1 overflow-y-auto p-2 md:p-4 lg:p-6">
          <h1 className="text-base md:text-2xl font-bold mb-3 md:mb-6 flex items-center">
            <Crown className="mr-1.5 md:mr-2 h-4 w-4 md:h-6 md:w-6" /> Subscription Management
          </h1>

          {/* Stats Cards – responsive grid */}
          {stats && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 md:gap-4 mb-4 md:mb-6">
              <Card className="text-center">
                <CardContent className="p-2 md:p-4">
                  <div className="text-base md:text-2xl font-bold text-blue-600">{stats.vendorsOnPaidPlans}</div>
                  <div className="text-[8px] md:text-xs text-gray-500 uppercase tracking-wider mt-0.5 md:mt-1">Paid Subscriptions</div>
                </CardContent>
              </Card>
              <Card className="text-center">
                <CardContent className="p-2 md:p-4">
                  <div className="text-base md:text-2xl font-bold text-green-600">{stats.vendorsOnFree}</div>
                  <div className="text-[8px] md:text-xs text-gray-500 uppercase tracking-wider mt-0.5 md:mt-1">Free Plan</div>
                </CardContent>
              </Card>
              <Card className="text-center">
                <CardContent className="p-2 md:p-4">
                  <div className="text-base md:text-2xl font-bold text-amber-500">{stats.totalGracePeriod}</div>
                  <div className="text-[8px] md:text-xs text-gray-500 uppercase tracking-wider mt-0.5 md:mt-1">Grace Period</div>
                </CardContent>
              </Card>
              <Card className="text-center">
                <CardContent className="p-2 md:p-4">
                  <div className="text-base md:text-2xl font-bold text-red-500">{stats.totalExpired}</div>
                  <div className="text-[8px] md:text-xs text-gray-500 uppercase tracking-wider mt-0.5 md:mt-1">Expired</div>
                </CardContent>
              </Card>
              <Card className="text-center">
                <CardContent className="p-2 md:p-4">
                  <div className="text-sm md:text-2xl font-bold">{formatNaira(stats.revenueThisMonth)}</div>
                  <div className="text-[8px] md:text-xs text-gray-500 uppercase tracking-wider mt-0.5 md:mt-1">Revenue (Month)</div>
                </CardContent>
              </Card>
            </div>
          )}

          <Tabs value={tab} onValueChange={setTab} className="mb-4 md:mb-6">
            <TabsList className="mb-3 md:mb-4 h-auto p-0.5 md:p-1">
              <TabsTrigger value="plans" className="text-[10px] md:text-sm px-2 md:px-4 py-1 md:py-2">Plans</TabsTrigger>
              <TabsTrigger value="subscriptions" className="text-[10px] md:text-sm px-2 md:px-4 py-1 md:py-2">Vendor Subscriptions</TabsTrigger>
              <TabsTrigger value="analytics" className="text-[10px] md:text-sm px-2 md:px-4 py-1 md:py-2">Revenue Analytics</TabsTrigger>
            </TabsList>

            {/* ─── TAB: Plans ─── */}
            <TabsContent value="plans">
              <Card>
                <CardHeader className="py-2 md:py-4">
                  <CardTitle className="text-sm md:text-lg">Subscription Plans</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  {/* Mobile card view (hidden on md+) */}
                  <div className="block md:hidden divide-y divide-gray-100">
                    {plans.map((plan) => {
                      const vendorCount = subscriptions.filter((s) => s.planSlug === plan.slug).length;
                      return (
                        <div key={plan._id} className="p-3 space-y-1.5">
                          <div className="flex justify-between items-start">
                            <div className="font-semibold text-sm uppercase">{plan.name}</div>
                            <Badge 
                              variant={plan.isActive ? "default" : "secondary"}
                              className={`text-[10px] ${plan.isActive ? "bg-green-500 hover:bg-green-600" : ""}`}
                            >
                              {plan.isActive ? "Active" : "Inactive"}
                            </Badge>
                          </div>
                          <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-xs text-gray-600">
                            <span>Monthly: {plan.monthlyPrice === 0 ? "Free" : formatNaira(plan.monthlyPrice)}</span>
                            <span>Yearly: {plan.yearlyPrice === 0 ? "Free" : formatNaira(plan.yearlyPrice)}</span>
                            <span>Multiplier: <Badge variant="secondary">{plan.rankingMultiplier}x</Badge></span>
                            <span>Product Limit: {plan.productLimit === -1 ? "∞" : plan.productLimit}</span>
                            <span className="col-span-2">Sponsored Boost: {plan.sponsoredBoost}</span>
                            <span className="col-span-2">Vendors: {vendorCount}</span>
                          </div>
                          <div className="flex justify-end pt-1">
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-6 text-[10px] px-2"
                              onClick={() => openPlanEditor(plan)}
                            >
                              <Pencil className="w-3 h-3 mr-1" /> Edit
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Desktop table (hidden on mobile) */}
                  <div className="hidden md:block overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="text-xs">Name</TableHead>
                          <TableHead className="text-xs">Monthly</TableHead>
                          <TableHead className="text-xs">Yearly</TableHead>
                          <TableHead className="text-xs">Multiplier</TableHead>
                          <TableHead className="text-xs">Product Limit</TableHead>
                          <TableHead className="text-xs">Sponsored Boost</TableHead>
                          <TableHead className="text-xs">Vendors</TableHead>
                          <TableHead className="text-xs">Status</TableHead>
                          <TableHead className="text-xs">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {plans.map((plan) => {
                          const vendorCount = subscriptions.filter((s) => s.planSlug === plan.slug).length;
                          return (
                            <TableRow key={plan._id}>
                              <TableCell className="font-semibold uppercase text-sm">{plan.name}</TableCell>
                              <TableCell className="text-sm">{plan.monthlyPrice === 0 ? "Free" : formatNaira(plan.monthlyPrice)}</TableCell>
                              <TableCell className="text-sm">{plan.yearlyPrice === 0 ? "Free" : formatNaira(plan.yearlyPrice)}</TableCell>
                              <TableCell><Badge variant="secondary">{plan.rankingMultiplier}x</Badge></TableCell>
                              <TableCell className="text-sm">{plan.productLimit === -1 ? "∞" : plan.productLimit}</TableCell>
                              <TableCell className="text-sm">{plan.sponsoredBoost}</TableCell>
                              <TableCell className="text-sm">{vendorCount}</TableCell>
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
                                  onClick={() => openPlanEditor(plan)}
                                >
                                  <Pencil className="w-4 h-4 mr-2" /> Edit
                                </Button>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* ─── TAB: Vendor Subscriptions ─── */}
            <TabsContent value="subscriptions">
              <Card>
                <CardHeader className="py-2 md:py-4">
                  <CardTitle className="text-sm md:text-lg">Vendor Subscriptions</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  {/* Mobile card view (hidden on md+) */}
                  <div className="block md:hidden divide-y divide-gray-100">
                    {subscriptions.map((sub) => (
                      <div key={sub._id} className="p-3 space-y-1.5">
                        <div className="flex justify-between items-start">
                          <div>
                            <div className="font-semibold text-sm">{sub.vendor?.name || "—"}</div>
                            <div className="text-[10px] text-gray-500">{sub.vendor?.email}</div>
                          </div>
                          <Badge 
                            variant={sub.planSlug === "free" ? "secondary" : "default"}
                            className={`uppercase text-[10px] ${sub.planSlug === "premium" ? "bg-amber-500 hover:bg-amber-600" : ""}`}
                          >
                            {sub.planSlug}
                          </Badge>
                        </div>
                        <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-xs text-gray-600">
                          <span>Status: <Badge 
                            variant={
                              sub.status === "active" ? "default" : 
                              sub.status === "expired" ? "destructive" : "secondary"
                            }
                            className={`capitalize text-[10px] ${
                              sub.status === "active" ? "bg-green-500 hover:bg-green-600" : 
                              sub.status === "grace_period" ? "bg-amber-500 hover:bg-amber-600 text-white" : ""
                            }`}
                          >
                            {sub.status?.replace(/_/g, " ")}
                          </Badge></span>
                          <span>Billing: <span className="capitalize">{sub.billingCycle}</span></span>
                          <span>Auto-Renew: <Badge variant={sub.autoRenew ? "default" : "secondary"} className={sub.autoRenew ? "bg-green-500 hover:bg-green-600" : ""}>
                            {sub.autoRenew ? "On" : "Off"}
                          </Badge></span>
                          <span>Expires: {formatDate(sub.expiresAt)}</span>
                          <span className="col-span-2">Products: {sub.productLimits?.maxProducts === -1
                              ? `${sub.usage?.currentProducts || "?"} / ∞`
                              : `${sub.usage?.currentProducts || "?"} / ${sub.productLimits?.maxProducts || "?"}`}</span>
                        </div>
                        <div className="flex flex-wrap gap-1 pt-1">
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-6 text-[10px] px-2"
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
                                className="h-6 text-[10px] px-2 text-amber-600 border-amber-200 hover:bg-amber-50"
                                onClick={() => handleForceDowngrade(sub._id)}
                              >
                                Downgrade
                              </Button>
                              <Button
                                variant="destructive"
                                size="sm"
                                className="h-6 text-[10px] px-2"
                                onClick={() => handleSuspend(sub._id)}
                              >
                                Suspend
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Desktop table (hidden on mobile) */}
                  <div className="hidden md:block overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="text-xs">Vendor</TableHead>
                          <TableHead className="text-xs">Plan</TableHead>
                          <TableHead className="text-xs">Status</TableHead>
                          <TableHead className="text-xs">Billing</TableHead>
                          <TableHead className="text-xs">Auto-Renew</TableHead>
                          <TableHead className="text-xs">Expires</TableHead>
                          <TableHead className="text-xs">Products</TableHead>
                          <TableHead className="text-xs">Actions</TableHead>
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
                            <TableCell className="capitalize text-sm">{sub.billingCycle}</TableCell>
                            <TableCell>
                              <Badge 
                                variant={sub.autoRenew ? "default" : "secondary"}
                                className={sub.autoRenew ? "bg-green-500 hover:bg-green-600" : ""}
                              >
                                {sub.autoRenew ? "On" : "Off"}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-sm">{formatDate(sub.expiresAt)}</TableCell>
                            <TableCell className="text-sm">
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
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* ─── TAB: Revenue Analytics ─── */}
            <TabsContent value="analytics">
              {analytics && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-6">
                  <Card className="md:col-span-2">
                    <CardHeader>
                      <CardTitle className="text-sm md:text-base">Monthly Revenue</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="h-[200px] md:h-[300px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={analytics.monthlyRevenue || []}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                            <YAxis tickFormatter={(v) => `₦${(v / 100000).toFixed(0)}k`} tick={{ fontSize: 10 }} />
                            <Tooltip formatter={(val) => formatNaira(val)} />
                            <Line type="monotone" dataKey="total" stroke="#3b82f6" strokeWidth={2} />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>

                  <div className="flex flex-col gap-3 md:gap-6">
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-sm md:text-base">Revenue by Plan</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-3 md:space-y-4">
                          {analytics.revenueByPlan?.map((r) => (
                            <div key={r._id} className="flex justify-between items-center">
                              <Badge variant="outline" className="uppercase text-[10px] md:text-xs">{r._id || "UNKNOWN"}</Badge>
                              <span className="font-semibold text-xs md:text-sm">{formatNaira(r.total)}</span>
                            </div>
                          ))}
                          <div className="pt-3 md:pt-4 border-t flex justify-between items-center font-bold text-sm md:text-base">
                            <span>Total</span>
                            <span>{formatNaira(analytics.totalRevenue)}</span>
                          </div>
                          <div className="text-[10px] md:text-xs text-gray-500 mt-1 md:mt-2">
                            {analytics.totalTransactions} transactions
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle className="text-sm md:text-base">Vendor Distribution</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-3 md:space-y-4">
                          {analytics.planDistribution?.map((d) => (
                            <div key={d._id}>
                              <div className="flex justify-between mb-1 text-[10px] md:text-xs font-medium">
                                <span className="uppercase">{d._id}</span>
                                <span>{d.count}</span>
                              </div>
                              <Progress 
                                value={(d.count / Math.max(...analytics.planDistribution.map((x) => x.count), 1)) * 100} 
                                className="h-1.5 md:h-2" 
                              />
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  <Card className="md:col-span-3">
                    <CardHeader>
                      <CardTitle className="text-sm md:text-base">Recent Payments</CardTitle>
                    </CardHeader>
                    <CardContent className="p-0">
                      {/* Mobile card view for payments */}
                      <div className="block md:hidden divide-y divide-gray-100">
                        {analytics.recentPayments?.map((p) => (
                          <div key={p._id} className="p-3 space-y-1">
                            <div className="flex justify-between items-start">
                              <div>
                                <div className="font-semibold text-sm">{p.vendor?.name || "—"}</div>
                                <div className="text-[10px] text-gray-500">{p.vendor?.email}</div>
                              </div>
                              <span className="font-bold text-sm">{formatNaira(p.amount)}</span>
                            </div>
                            <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[10px] text-gray-600">
                              <span>Date: {formatDate(p.paidAt || p.createdAt)}</span>
                              <span>Plan: <Badge variant="outline" className="uppercase text-[9px]">{p.planSlug}</Badge></span>
                              <span>Cycle: <span className="capitalize">{p.billingCycle}</span></span>
                              <span className="font-mono text-[9px] truncate">Ref: {p.paystackReference?.slice(0, 12)}...</span>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Desktop table */}
                      <div className="hidden md:block overflow-x-auto">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead className="text-xs">Date</TableHead>
                              <TableHead className="text-xs">Vendor</TableHead>
                              <TableHead className="text-xs">Plan</TableHead>
                              <TableHead className="text-xs">Amount</TableHead>
                              <TableHead className="text-xs">Cycle</TableHead>
                              <TableHead className="text-xs">Reference</TableHead>
                              <TableHead className="text-xs">Invoice</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {analytics.recentPayments?.map((p) => (
                              <TableRow key={p._id}>
                                <TableCell className="text-sm">{formatDate(p.paidAt || p.createdAt)}</TableCell>
                                <TableCell>
                                  <div className="font-semibold text-sm">{p.vendor?.name || "—"}</div>
                                  <div className="text-xs text-gray-500">{p.vendor?.email}</div>
                                </TableCell>
                                <TableCell>
                                  <Badge variant="outline" className="uppercase text-xs">{p.planSlug}</Badge>
                                </TableCell>
                                <TableCell className="text-sm font-bold">{formatNaira(p.amount)}</TableCell>
                                <TableCell className="capitalize text-sm">{p.billingCycle}</TableCell>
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
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Edit Plan Dialog – responsive */}
      <Dialog open={openPlanDialog} onOpenChange={setOpenPlanDialog}>
        <DialogContent className="max-w-sm md:max-w-[600px] p-3 md:p-6">
          <DialogHeader>
            <DialogTitle className="text-sm md:text-lg">Edit Plan: {editPlan?.name}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-2 md:gap-4 py-2 md:py-4">
            <div className="space-y-1 md:space-y-2">
              <Label htmlFor="monthlyPrice" className="text-xs md:text-sm">Monthly Price (₦)</Label>
              <Input
                id="monthlyPrice"
                type="number"
                value={editPlan?.monthlyPrice || 0}
                onChange={(e) => setEditPlan({ ...editPlan, monthlyPrice: Number(e.target.value) })}
                className="text-sm h-7 md:h-10"
              />
            </div>
            <div className="space-y-1 md:space-y-2">
              <Label htmlFor="yearlyPrice" className="text-xs md:text-sm">Yearly Price (₦)</Label>
              <Input
                id="yearlyPrice"
                type="number"
                value={editPlan?.yearlyPrice || 0}
                onChange={(e) => setEditPlan({ ...editPlan, yearlyPrice: Number(e.target.value) })}
                className="text-sm h-7 md:h-10"
              />
            </div>
            <div className="space-y-1 md:space-y-2">
              <Label htmlFor="rankingMultiplier" className="text-xs md:text-sm">Ranking Multiplier</Label>
              <Input
                id="rankingMultiplier"
                type="number"
                step="0.1"
                value={editPlan?.rankingMultiplier || 1.0}
                onChange={(e) => setEditPlan({ ...editPlan, rankingMultiplier: Number(e.target.value) })}
                className="text-sm h-7 md:h-10"
              />
            </div>
            <div className="space-y-1 md:space-y-2">
              <Label htmlFor="productLimit" className="text-xs md:text-sm">Product Limit</Label>
              <Input
                id="productLimit"
                type="number"
                value={editPlan?.productLimit || 0}
                onChange={(e) => setEditPlan({ ...editPlan, productLimit: Number(e.target.value) })}
                className="text-sm h-7 md:h-10"
              />
            </div>
            <div className="space-y-1 md:space-y-2">
              <Label htmlFor="sponsoredBoost" className="text-xs md:text-sm">Sponsored Boost</Label>
              <Input
                id="sponsoredBoost"
                type="number"
                value={editPlan?.sponsoredBoost || 0}
                onChange={(e) => setEditPlan({ ...editPlan, sponsoredBoost: Number(e.target.value) })}
                className="text-sm h-7 md:h-10"
              />
            </div>
            <div className="space-y-1 md:space-y-2">
              <Label className="text-xs md:text-sm">Active Status</Label>
              <Select 
                value={editPlan?.isActive ? "true" : "false"}
                onValueChange={(val) => setEditPlan({ ...editPlan, isActive: val === "true" })}
              >
                <SelectTrigger className="text-sm h-7 md:h-10">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="true">Active</SelectItem>
                  <SelectItem value="false">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2 space-y-1 md:space-y-2">
              <Label htmlFor="vendorBadge" className="text-xs md:text-sm">Badge</Label>
              <Input
                id="vendorBadge"
                value={editPlan?.vendorBadge || ""}
                onChange={(e) => setEditPlan({ ...editPlan, vendorBadge: e.target.value })}
                className="text-sm h-7 md:h-10"
              />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setOpenPlanDialog(false)} className="text-xs md:text-sm h-7 md:h-10">
              Cancel
            </Button>
            <Button onClick={handleEditPlan} disabled={saving} className="text-xs md:text-sm h-7 md:h-10">
              {saving ? <Loader2 className="w-3 h-3 md:w-4 md:h-4 mr-1.5 md:mr-2 animate-spin" /> : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Subscription Dialog – responsive */}
      <Dialog open={openSubDialog} onOpenChange={setOpenSubDialog}>
        <DialogContent className="max-w-sm md:max-w-[500px] p-3 md:p-6">
          <DialogHeader>
            <DialogTitle className="text-sm md:text-lg">Edit Subscription</DialogTitle>
          </DialogHeader>
          {selectedSub && (
            <div className="grid grid-cols-2 gap-2 md:gap-4 py-2 md:py-4">
              <div className="col-span-2">
                <div className="font-semibold text-sm md:text-base">Vendor: {selectedSub.vendor?.name} ({selectedSub.vendor?.email})</div>
              </div>
              <div className="space-y-1 md:space-y-2">
                <Label className="text-xs md:text-sm">Plan</Label>
                <Select
                  value={selectedSub.planSlug}
                  onValueChange={(val) => setSelectedSub({ ...selectedSub, planSlug: val })}
                >
                  <SelectTrigger className="text-sm h-7 md:h-10">
                    <SelectValue placeholder="Select Plan" />
                  </SelectTrigger>
                  <SelectContent>
                    {["free", "starter", "growth", "business", "premium"].map((s) => (
                      <SelectItem key={s} value={s}>{s.toUpperCase()}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1 md:space-y-2">
                <Label className="text-xs md:text-sm">Status</Label>
                <Select
                  value={selectedSub.status}
                  onValueChange={(val) => setSelectedSub({ ...selectedSub, status: val })}
                >
                  <SelectTrigger className="capitalize text-sm h-7 md:h-10">
                    <SelectValue placeholder="Select Status" />
                  </SelectTrigger>
                  <SelectContent>
                    {["active", "inactive", "expired", "cancelled", "suspended", "grace_period"].map((s) => (
                      <SelectItem key={s} value={s} className="capitalize">{s.replace(/_/g, " ")}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1 md:space-y-2">
                <Label className="text-xs md:text-sm">Billing Cycle</Label>
                <Select
                  value={selectedSub.billingCycle}
                  onValueChange={(val) => setSelectedSub({ ...selectedSub, billingCycle: val })}
                >
                  <SelectTrigger className="capitalize text-sm h-7 md:h-10">
                    <SelectValue placeholder="Select Cycle" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="yearly">Yearly</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1 md:space-y-2">
                <Label className="text-xs md:text-sm">Auto-Renew</Label>
                <Select
                  value={selectedSub.autoRenew ? "true" : "false"}
                  onValueChange={(val) => setSelectedSub({ ...selectedSub, autoRenew: val === "true" })}
                >
                  <SelectTrigger className="text-sm h-7 md:h-10">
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
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setOpenSubDialog(false)} className="text-xs md:text-sm h-7 md:h-10">
              Cancel
            </Button>
            <Button onClick={handleUpdateSub} disabled={saving} className="text-xs md:text-sm h-7 md:h-10">
              {saving ? <Loader2 className="w-3 h-3 md:w-4 md:h-4 mr-1.5 md:mr-2 animate-spin" /> : "Update"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default withAdminAuth(SubscriptionsPage);