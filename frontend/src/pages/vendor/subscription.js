import React, { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/router";
import { useSelector, useDispatch } from "react-redux";
import { Crown, Check, X, ArrowUp, ArrowDown, History, CreditCard, BadgeCheck, Loader2, Sparkles, Zap } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";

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
  free: { bg: "bg-slate-50", text: "text-slate-600", border: "border-slate-200", accent: "text-slate-400", hex: "#94a3b8", ring: "ring-slate-200" },
  starter: { bg: "bg-yellow-50", text: "text-yellow-800", border: "border-yellow-300", accent: "text-yellow-500", hex: "#eab308", ring: "ring-yellow-300" },
  growth: { bg: "bg-sky-50", text: "text-sky-800", border: "border-sky-300", accent: "text-sky-500", hex: "#0ea5e9", ring: "ring-sky-300" },
  business: { bg: "bg-violet-50", text: "text-violet-800", border: "border-violet-300", accent: "text-violet-500", hex: "#8b5cf6", ring: "ring-violet-300" },
  premium: { bg: "bg-orange-50", text: "text-orange-800", border: "border-orange-300", accent: "text-orange-500", hex: "#f97316", ring: "ring-orange-300" },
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

  useEffect(() => {
    const { status, plan: planSlug, message } = router.query;
    if (status === "success") {
      toast.success(`✅ Subscription activated: ${planSlug?.toUpperCase() || ""}`, { toastId: "sub-success" });
    } else if (status === "failed") {
      toast.error(message || "Subscription activation failed", { toastId: "sub-error" });
    }
    if (status) {
      router.replace("/vendor/subscription", undefined, { shallow: true });
    }
  }, [router]);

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

  const getDaysRemaining = () => {
    if (!mySub?.expiresAt) return null;
    const diff = new Date(mySub.expiresAt) - new Date();
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  };

  const daysRemaining = getDaysRemaining();

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen bg-gray-50">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  const currentSlug = mySub?.planSlug || "free";
  const colors = PLAN_COLORS[currentSlug] || PLAN_COLORS.free;

  return (
    <div className="flex flex-col h-dvh bg-gray-50">
      <DashboardHeader active={15} />
      <div className="flex flex-1 min-h-0 overflow-hidden">
        <div className="hidden md:flex flex-shrink-0 h-full border-r border-gray-200 bg-white z-10">          <DashboardSideBar active={15} />
        </div>

        <div className="flex-1 min-h-0 overscroll-contain overflow-y-auto p-3 sm:p-4 md:p-6 lg:p-8 pb-24 md:pb-8" style={{ WebkitOverflowScrolling: 'touch' }}>
          <div className="max-w-6xl mx-auto">
            {/* ── Header ── */}
            <div className="mb-6">
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900 flex items-center gap-2">
                <Crown className="w-6 h-6 text-amber-500" />
                Subscription Management
              </h1>
              <p className="text-sm text-gray-500 mt-1">Manage your plan and billing preferences</p>
            </div>

            {/* ── Current Plan Card ── */}
            <div className={`relative overflow-hidden rounded-xl border-2 ${colors.border} ${colors.bg} p-4 sm:p-6 mb-6`}>
              <div className="absolute top-0 right-0 w-32 h-32 opacity-10">
                <Crown className="w-full h-full" style={{ color: colors.hex }} />
              </div>
              <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center ${colors.bg} border-2 ${colors.border}`}>
                    <Crown className="w-6 h-6" style={{ color: colors.hex }} />
                  </div>
                  <div>
                    <div className="flex items-center gap-3 flex-wrap">
                      <h2 className="text-xl sm:text-2xl font-bold" style={{ color: colors.hex }}>
                        {currentPlan?.name || "FREE"} Plan
                      </h2>
                      <Badge
                        variant={mySub?.status === "active" ? "default" : mySub?.status === "grace_period" ? "destructive" : "secondary"}
                        className={mySub?.status === "active" ? "bg-green-100 text-green-800 hover:bg-green-100 border-green-200" : mySub?.status === "grace_period" ? "bg-amber-100 text-amber-800 hover:bg-amber-100 border-amber-200" : ""}
                      >
                        {mySub?.status === "active" ? "Active" : mySub?.status === "grace_period" ? "Grace Period" : mySub?.status || "Inactive"}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 mt-1 text-sm text-gray-600">
                      {mySub?.billingCycle && (
                        <span>Billing: <span className="font-semibold capitalize">{mySub.billingCycle}</span></span>
                      )}
                      {mySub?.expiresAt && (
                        <span>Expires: <span className="font-semibold">{formatDate(mySub.expiresAt)}</span></span>
                      )}
                      {mySub?.downgradeScheduled?.toPlan && (
                        <span className="text-amber-600 flex items-center gap-1">
                          <ArrowDown className="w-5 md:w-4 md:w-3 h-5 md:h-4 md:h-3" /> Downgrade to <span className="font-bold uppercase">{mySub.downgradeScheduled.toPlan}</span> at period end
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:items-end gap-2">
                  {currentSlug !== "free" && daysRemaining !== null && (
                    <div className="text-center sm:text-right">
                      <span className={`text-2xl font-bold ${daysRemaining <= 7 ? "text-red-500" : "text-gray-900"}`}>
                        {daysRemaining}d
                      </span>
                      <span className="text-sm text-gray-500 ml-1">remaining</span>
                    </div>
                  )}
                  {currentSlug !== "free" && (
                    <div>
                      {mySub?.autoRenew ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleCancel}
                          disabled={actionLoading}
                          className="text-amber-600 border-amber-200 hover:bg-amber-50 hover:text-amber-700"
                        >
                          Cancel Auto-Renew
                        </Button>
                      ) : (
                        <Badge variant="outline" className="text-amber-600 border-amber-200">Auto-renew off</Badge>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Progress bar */}
              {daysRemaining !== null && daysRemaining <= 30 && currentSlug !== "free" && (
                <div className="mt-4">
                  <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${daysRemaining <= 7 ? "bg-red-500" : "bg-amber-500"}`}
                      style={{ width: `${Math.min(100, Math.max(0, (daysRemaining / 30) * 100))}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Grace period alert */}
              {mySub?.status === "grace_period" && (
                <Alert className="mt-4 border-amber-200 bg-amber-50 text-amber-800">
                  <AlertTitle className="font-semibold text-amber-800">Grace Period</AlertTitle>
                  <AlertDescription>
                    Renew by {formatDate(mySub.gracePeriodEndsAt)} to avoid downgrade.
                  </AlertDescription>
                </Alert>
              )}
            </div>

            {/* ── Plans Grid ── */}
            <div className="mb-8">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
                <h2 className="text-lg font-bold text-gray-900">Choose Your Plan</h2>
                <div className="flex bg-slate-100 p-0.5 rounded-lg">
                  <button
                    onClick={() => setBillingCycle("monthly")}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${
                      billingCycle === "monthly"
                        ? "bg-white text-gray-900 shadow-sm"
                        : "text-gray-500 hover:text-gray-700"
                    }`}
                  >
                    Monthly
                  </button>
                  <button
                    onClick={() => setBillingCycle("yearly")}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-all flex items-center gap-1.5 ${
                      billingCycle === "yearly"
                        ? "bg-white text-gray-900 shadow-sm"
                        : "text-gray-500 hover:text-gray-700"
                    }`}
                  >
                    Yearly
                    <Badge className="bg-green-100 text-green-700 hover:bg-green-100 text-[9px] px-2 md:px-1.5 py-0">2mo free</Badge>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-4">
                {plans.map((plan) => {
                  const planColor = PLAN_COLORS[plan.slug] || PLAN_COLORS.free;
                  const isCurrent = plan.slug === currentSlug;
                  const price = billingCycle === "yearly" ? plan.yearlyPrice : plan.monthlyPrice;
                  const isDowngrade = ["free", "starter", "growth", "business", "premium"].indexOf(plan.slug) <
                    ["free", "starter", "growth", "business", "premium"].indexOf(currentSlug);

                  return (
                    <Card
                      key={plan._id}
                      className={`relative transition-all duration-200 hover:shadow-lg ${
                        isCurrent
                          ? `border-2 ${planColor.border} ${planColor.bg} ring-2 ${planColor.ring}`
                          : "border border-slate-200 bg-white hover:border-slate-300"
                      }`}
                      style={{ borderColor: isCurrent ? planColor.hex : undefined }}
                    >
                      {plan.slug === "premium" && (
                        <div className="absolute -top-2 left-1/2 -translate-x-1/2 bg-gradient-to-r from-orange-500 to-amber-500 text-white px-3 py-0.5 rounded-full text-[10px] font-bold tracking-wider whitespace-nowrap z-10 shadow-md">
                          🔥 Popular
                        </div>
                      )}
                      {isCurrent && (
                        <div className="absolute top-2 right-2">
                          <Badge className="bg-green-100 text-green-700 border-green-200 text-[9px] px-2 md:px-1.5 py-0">Current</Badge>
                        </div>
                      )}
                      <CardContent className="p-4 flex flex-col h-full">
                        <h3 className="text-sm font-bold text-gray-900">{plan.name}</h3>
                        <div className="mt-1">
                          <span className={`text-xl font-bold ${planColor.accent}`} style={{ color: planColor.hex }}>
                            {price === 0 ? "Free" : formatNaira(price)}
                          </span>
                          {price > 0 && (
                            <span className="text-sm md:text-xs text-gray-400 ml-1">/{billingCycle === "yearly" ? "yr" : "mo"}</span>
                          )}
                        </div>
                        <Separator className="my-3" />
                        <div className="flex-1 space-y-1.5 mb-4">
                          {plan.features?.map(feat => feat.toLowerCase().includes('product limit') ? 'Priority Product Approval' : feat).slice(0, 4).map((feat, idx) => (
                            <div key={idx} className="flex items-start gap-1.5">
                              <Check className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${planColor.accent}`} style={{ color: planColor.hex }} />
                              <span className="text-sm md:text-xs text-gray-600 leading-tight">{feat}</span>
                            </div>
                          ))}
                          {plan.features?.length > 4 && (
                            <div className="text-[10px] text-gray-400 ml-5">+{plan.features.length - 4} more</div>
                          )}
                        </div>
                        {!isCurrent ? (
                          <Button
                            variant={isDowngrade ? "outline" : "default"}
                            size="sm"
                            className={`w-full text-xs h-8 ${!isDowngrade ? "bg-blue-600 hover:bg-blue-700 text-white" : ""}`}
                            disabled={paying && selectedPlan === plan.slug}
                            onClick={() => {
                              if (isDowngrade) {
                                setOpenDialog(true);
                                setSelectedPlan(plan.slug);
                              } else {
                                handleSubscribe(plan.slug);
                              }}
                            }
                          >
                            {paying && selectedPlan === plan.slug ? (
                              <Loader2 className="w-5 md:w-4 md:w-3.5 h-5 md:h-4 md:h-3.5 animate-spin" />
                            ) : isDowngrade ? (
                              "Downgrade"
                            ) : (
                              "Subscribe"
                            )}
                          </Button>
                        ) : (
                          <Button variant="ghost" size="sm" className="w-full text-sm md:text-xs h-8 bg-green-50 text-green-700 hover:bg-green-100 cursor-default">
                            ✓ Active Plan
                          </Button>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>

            {/* ── Payment History ── */}
            {payments.length > 0 && (
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden mb-6">
                <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2">
                  <CreditCard className="w-5 md:w-4 h-5 md:h-4 text-gray-500" />
                  <h3 className="font-semibold text-gray-900 text-sm">Payment History</h3>
                  <Badge variant="secondary" className="text-[10px] px-2 md:px-1.5 py-0">{payments.length}</Badge>
                </div>
                <div className="overflow-x-auto overscroll-x-contain p-1">
                  <Table>
                    <TableHeader>
                      <TableRow className="text-[10px]">
                        <TableHead className="py-1.5 md:py-1.5 px-3 font-medium">Date</TableHead>
                        <TableHead className="py-1.5 md:py-1.5 px-3 font-medium">Plan</TableHead>
                        <TableHead className="py-1.5 md:py-1.5 px-3 font-medium">Amount</TableHead>
                        <TableHead className="py-1.5 md:py-1.5 px-3 font-medium">Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {payments.slice(0, 8).map((p) => (
                        <TableRow key={p._id} className="text-sm md:text-xs">
                          <TableCell className="py-1.5 md:py-1.5 px-3 text-gray-600">{formatDate(p.paidAt || p.createdAt)}</TableCell>
                          <TableCell className="py-1.5 md:py-1.5 px-3 font-semibold uppercase">{p.planSlug}</TableCell>
                          <TableCell className="py-1.5 md:py-1.5 px-3 font-medium">{formatNaira(p.amount)}</TableCell>
                          <TableCell className="py-1.5 md:py-1.5 px-3">
                            <Badge className={`text-[8px] px-1.5 py-0 ${p.paymentStatus === "completed" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                              {p.paymentStatus}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}

            {/* ── Subscription History ── */}
            {history.length > 0 && (
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2">
                  <History className="w-5 md:w-4 h-5 md:h-4 text-gray-500" />
                  <h3 className="font-semibold text-gray-900 text-sm">Subscription History</h3>
                </div>
                <div className="overflow-x-auto overscroll-x-contain p-1">
                  <Table>
                    <TableHeader>
                      <TableRow className="text-[10px]">
                        <TableHead className="py-1.5 md:py-1.5 px-3 font-medium">Date</TableHead>
                        <TableHead className="py-1.5 md:py-1.5 px-3 font-medium">Action</TableHead>
                        <TableHead className="py-1.5 md:py-1.5 px-3 font-medium">From</TableHead>
                        <TableHead className="py-1.5 md:py-1.5 px-3 font-medium">To</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {history.slice(0, 12).map((h) => {
                        const isSuccess = h.action.includes("upgrade") || h.action.includes("activated") || h.action.includes("renewed") || h.action.includes("created");
                        const isWarning = h.action.includes("downgrade") || h.action.includes("expired") || h.action.includes("failed");
                        const isError = h.action.includes("cancelled") || h.action.includes("suspended");
                        return (
                          <TableRow key={h._id} className="text-sm md:text-xs">
                            <TableCell className="py-1.5 md:py-1.5 px-3 text-gray-600">{formatDate(h.createdAt)}</TableCell>
                            <TableCell className="py-1.5 md:py-1.5 px-3">
                              <Badge
                                className={`text-[8px] px-1.5 py-0 ${
                                  isSuccess ? "bg-green-50 text-green-700 border-green-200" :
                                  isWarning ? "bg-amber-50 text-amber-700 border-amber-200" :
                                  isError ? "bg-red-50 text-red-700 border-red-200" :
                                  "bg-slate-50 text-slate-700 border-slate-200"
                                } border`}
                              >
                                {h.action.replace(/_/g, " ")}
                              </Badge>
                            </TableCell>
                            <TableCell className="py-1.5 md:py-1.5 px-3 uppercase font-medium text-gray-700">{h.fromPlan?.slug || "—"}</TableCell>
                            <TableCell className="py-1.5 md:py-1.5 px-3 uppercase font-medium text-gray-700">{h.toPlan?.slug || "—"}</TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Downgrade Dialog ── */}
      <Dialog open={openDialog} onOpenChange={setOpenDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">Confirm Downgrade</DialogTitle>
          </DialogHeader>
          <div className="py-3 space-y-3">
            <p className="text-sm text-gray-700">
              Are you sure you want to schedule a downgrade to <strong className="uppercase text-amber-600">{selectedPlan}</strong>?
            </p>
            <ul className="space-y-1.5 text-sm text-gray-600 bg-amber-50 rounded-lg p-3 border border-amber-100">
              <li className="flex items-start gap-2">
                <span className="text-amber-500">•</span>
                <span>You will keep your current plan until the end of the billing period</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-amber-500">•</span>
                <span>Downgrade will take effect on <strong>{formatDate(mySub?.expiresAt)}</strong></span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-amber-500">•</span>
                <span>Some features may become unavailable</span>
              </li>
            </ul>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setOpenDialog(false)}>Cancel</Button>
            <Button
              variant="destructive"
              disabled={actionLoading}
              onClick={async () => {
                await handleScheduleDowngrade(selectedPlan);
                setOpenDialog(false);
              }}
              className="bg-amber-600 hover:bg-amber-700"
            >
              {actionLoading ? <Loader2 className="w-5 md:w-4 h-5 md:h-4 animate-spin mr-1" /> : null}
              Confirm Downgrade
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SubscriptionPage;