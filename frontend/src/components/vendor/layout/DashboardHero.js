import React, { useEffect, useState, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  Clock, IdCard, Star, StarHalf, RefreshCw, CreditCard,
  BadgeCheck, Bell, AlertCircle, XCircle, TrendingUp,
  PackageOpen, ShoppingBag, DollarSign
} from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import Link from "next/link";
import axiosInstance from "@/utils/axiosInstance";
import { fetchVendorProfile } from "@/redux/slices/vendorSlice";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

const formatNaira = (amount) =>
  new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", minimumFractionDigits: 0 }).format(amount || 0);

const formatDate = (date) =>
  date ? new Date(date).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" }) : "N/A";

const StatusBadge = ({ label, variant = "default", icon }) => (
  <Badge variant={variant} className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold w-fit">
    {icon} {label}
  </Badge>
);

const DashboardHero = () => {
  const dispatch = useDispatch();
  const { vendorInfo } = useSelector((state) => state.vendors);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [analytics, setAnalytics] = useState(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(true);
  const [period, setPeriod] = useState("day");
  const [startDate, setStartDate] = useState(() => {
    const d = new Date(); d.setDate(d.getDate() - 30); return d.toISOString().split("T")[0];
  });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split("T")[0]);

  useEffect(() => {
    const loadProfile = async () => {
      try { await dispatch(fetchVendorProfile()).unwrap(); } catch (err) { console.error(err); } finally { setLoadingProfile(false); }
    };
    loadProfile();
  }, [dispatch]);

  const fetchAnalytics = useCallback(async () => {
    setLoadingAnalytics(true);
    try {
      const params = { period, startDate: new Date(startDate).toISOString(), endDate: new Date(endDate).toISOString() };
      const { data } = await axiosInstance.get("/api/vendors/sales-analytics", { params, withCredentials: true });
      if (data?.success) setAnalytics(data);
    } catch (err) { console.error(err); } finally { setLoadingAnalytics(false); }
  }, [period, startDate, endDate]);

  useEffect(() => { fetchAnalytics(); }, [fetchAnalytics]);

  const approvalStatus = vendorInfo?.status || "pending";
  const isApproved = approvalStatus === "approved";
  const isRejected = approvalStatus === "rejected";
  const isPending = approvalStatus === "pending";
  const canSell = isApproved && !vendorInfo?.isBlocked;

  if (loadingProfile) return <div className="flex justify-center items-center h-screen bg-gray-50/50"><RefreshCw className="animate-spin text-blue-600" size={20} /></div>;

  if (vendorInfo?.isBlocked) {
    return (
      <div className="p-2 sm:p-3 bg-gray-50/50 min-h-screen">
        <Card className="border-red-200 bg-red-50 text-red-900 shadow-sm max-w-lg mx-auto mt-4">
          <CardHeader className="flex flex-row items-center gap-2 py-3 px-4"><XCircle className="text-red-600 h-5 w-5" /><CardTitle className="text-sm">Account Suspended</CardTitle></CardHeader>
          <CardContent className="py-2 px-4 text-xs">Please contact support for more information.</CardContent>
        </Card>
      </div>
    );
  }

  if (isPending && !vendorInfo?.registrationFeePaid) {
    return (
      <div className="p-2 bg-gray-50/50 min-h-screen flex items-center justify-center">
        <Card className="max-w-sm w-full shadow-lg border-gray-200 text-center">
          <CardContent className="pt-6 pb-4 flex flex-col items-center">
            <div className="text-4xl mb-2">💳</div>
            <CardTitle className="text-base font-bold mb-1">Complete Registration</CardTitle>
            <p className="text-xs text-gray-500 mb-4 max-w-xs">Pay <strong>₦25,000</strong> to proceed.</p>
            <Link href={`/vendor/pay-registration?vendorId=${vendorInfo?._id}`} className="w-full">
              <Button size="sm" className="w-full text-xs">Pay ₦25,000</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isPending && vendorInfo?.registrationFeePaid) {
    return (
      <div className="p-2 bg-gray-50/50 min-h-screen flex items-center justify-center">
        <Card className="max-w-sm w-full shadow-lg border-gray-200 text-center">
          <CardContent className="pt-6 pb-4 flex flex-col items-center">
            <div className="text-4xl mb-2">🕐</div>
            <CardTitle className="text-base font-bold mb-1">Under Review</CardTitle>
            <p className="text-xs text-gray-500 mb-4">Fee paid. Admin reviewing your ID.</p>
            <div className="flex justify-center gap-2">
              <StatusBadge label="Fee Paid ✓" variant="outline" className="text-emerald-600 border-emerald-200 bg-emerald-50" icon={<BadgeCheck size={10} />} />
              <StatusBadge label="Awaiting Review" variant="outline" className="text-amber-600 border-amber-200 bg-amber-50" icon={<Clock size={10} />} />
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isRejected) {
    return (
      <div className="p-2 bg-gray-50/50 min-h-screen flex items-center justify-center">
        <Card className="max-w-sm w-full shadow-lg border-red-200 text-center">
          <CardContent className="pt-6 pb-4 flex flex-col items-center">
            <div className="text-4xl mb-2">❌</div>
            <CardTitle className="text-base font-bold mb-1 text-red-600">Rejected</CardTitle>
            {vendorInfo?.rejectionReason && (
              <div className="bg-red-50 text-red-800 border border-red-200 rounded-lg p-3 w-full mb-4 text-left text-xs">
                <p className="font-bold mb-0.5">Reason:</p>
                <p>{vendorInfo.rejectionReason}</p>
              </div>
            )}
            <p className="text-xs text-gray-500 mb-4">Contact support if this is an error.</p>
            <Button variant="outline" className="border-red-600 text-red-600 hover:bg-red-50 w-full text-xs h-7">Contact Support</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-1.5 sm:p-2 md:p-3 bg-gray-50/30 min-h-screen space-y-1.5">
      {/* ── Welcome header – ultra compact ── */}
      <Card className="shadow-sm border-gray-200">
        <CardContent className="p-2 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-1.5">
          <div>
            <h1 className="text-xs sm:text-sm font-bold tracking-tight">
              Hi, {vendorInfo?.name || vendorInfo?.email?.split("@")[0] || "Vendor"}! 👋
            </h1>
            <div className="flex items-center gap-1.5 mt-0.5">
              <p className="text-[8px] text-gray-500">Store summary</p>
              <StatusBadge label="Active" variant="outline" className="text-emerald-600 border-emerald-200 bg-emerald-50 text-[8px] px-1.5 py-0" icon={<BadgeCheck size={8} />} />
            </div>
          </div>
          <Link href="/vendor/products">
            <Button disabled={!canSell} size="sm" className="h-6 text-[8px] px-2">Manage Products</Button>
          </Link>
        </CardContent>
      </Card>

      {/* ── Analytics Card ── */}
      <Card className="shadow-sm border-gray-200">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-1.5 p-2 border-b border-gray-100">
          <span className="text-[9px] font-semibold text-gray-700">Analytics</span>
          <div className="flex flex-wrap items-center gap-1 w-full sm:w-auto">
            <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="h-5 text-[8px] px-1 py-0 w-20" />
            <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="h-5 text-[8px] px-1 py-0 w-20" />
            <div className="flex bg-gray-100 p-0.5 rounded-md">
              {["day","week","month","year"].map(p => (
                <button key={p} onClick={() => setPeriod(p)} className={`px-1.5 py-0.5 text-[8px] capitalize rounded transition ${period===p?'bg-white text-gray-900 shadow-sm font-medium':'text-gray-500'}`}>{p}</button>
              ))}
            </div>
            <Button onClick={fetchAnalytics} disabled={loadingAnalytics} variant="outline" size="sm" className="h-5 text-[8px] px-1.5">
              <RefreshCw size={10} className={`mr-0.5 ${loadingAnalytics?'animate-spin':''}`} />
            </Button>
          </div>
        </div>

        <CardContent className="p-1.5">
          {loadingAnalytics ? (
            <div className="py-8 flex justify-center"><RefreshCw className="animate-spin text-blue-600" size={16} /></div>
          ) : (
            <>
              {/* KPI Cards – micro */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-1 mb-2">
                {[
                  { label: "Revenue", value: formatNaira(analytics?.salesSummary?.totalRevenue || 0), icon: <DollarSign className="h-3 w-3 text-blue-600" /> },
                  { label: "Orders", value: analytics?.salesSummary?.totalOrders || 0, icon: <ShoppingBag className="h-3 w-3 text-emerald-600" /> },
                  { label: "Items Sold", value: analytics?.salesSummary?.totalQuantitySold || 0, icon: <PackageOpen className="h-3 w-3 text-amber-500" /> },
                  { label: "Avg Order", value: formatNaira(analytics?.salesSummary?.averageOrderValue || 0), icon: <TrendingUp className="h-3 w-3 text-indigo-500" /> },
                  { label: "Reviews", value: `${analytics?.reviewStats?.totalReviews||0} (${(analytics?.reviewStats?.avgRating||0).toFixed(1)}★)`, icon: <Star className="h-3 w-3 text-yellow-500" fill="currentColor" /> },
                ].map((k,i) => (
                  <div key={i} className="bg-white border border-gray-100 rounded-lg p-1 flex flex-col">
                    <div className="flex items-center justify-between"><span className="text-[7px] text-gray-400 uppercase">{k.label}</span>{k.icon}</div>
                    <span className="text-[10px] font-bold truncate">{k.value}</span>
                  </div>
                ))}
              </div>

              {/* Charts – compressed */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                {[
                  { dataKey: "revenue", color: "#3b82f6", label: "Revenue" },
                  { dataKey: "orders", color: "#f59e0b", label: "Orders" },
                  { dataKey: "quantity", color: "#10b981", label: "Units" },
                ].map((chart) => (
                  <div key={chart.label} className="border border-gray-100 rounded-lg p-1 bg-gray-50/30">
                    <span className="text-[7px] font-semibold text-gray-500 block mb-0.5">{chart.label}</span>
                    <div className="h-12 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={analytics?.trends || []}>
                          <CartesianGrid strokeDasharray="2 2" vertical={false} stroke="#e5e7eb" />
                          <XAxis dataKey="date" tick={{ fontSize: 6, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                          <YAxis tick={{ fontSize: 6, fill: '#9ca3af' }} axisLine={false} tickLine={false} width={18} />
                          <Tooltip formatter={(v) => chart.label==="Revenue"?formatNaira(v):v} contentStyle={{ borderRadius: '4px', border: '1px solid #f3f4f6', fontSize: '8px', padding: '4px' }} />
                          <Line type="monotone" dataKey={chart.dataKey} stroke={chart.color} strokeWidth={2} dot={false} activeDot={{ r: 4, fill: chart.color, stroke: '#fff', strokeWidth: 1 }} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* ── Account & Notifications ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-1.5">
        {/* Account Details – compact */}
        <Card className="lg:col-span-2 shadow-sm border-gray-200">
          <div className="p-2 border-b border-gray-100"><span className="text-[9px] font-semibold">Account</span></div>
          <CardContent className="p-2">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1">
              {[
                { label: "Name", value: vendorInfo?.name, icon: "👤" },
                { label: "Email", value: vendorInfo?.email, icon: "📧" },
                { label: "Phone", value: vendorInfo?.phoneNumber, icon: "📞" },
                { label: "Matric", value: vendorInfo?.matricNumber, icon: "🎓" },
                { label: "Dept", value: vendorInfo?.department, icon: "🏛️" },
                { label: "Joined", value: formatDate(vendorInfo?.createdAt), icon: "📅" },
              ].map(({ label, value, icon }) => (
                <div key={label} className="p-1 bg-gray-50/80 rounded border border-gray-100 flex flex-col">
                  <span className="text-[6px] text-gray-400 uppercase flex items-center gap-0.5"><span>{icon}</span> {label}</span>
                  <span className="text-[8px] font-medium text-gray-900 truncate" title={value || "—"}>{value || "—"}</span>
                </div>
              ))}
            </div>
            {vendorInfo?.vendorBankInfo?.bankName && (
              <div className="mt-2 border-t pt-2">
                <span className="text-[8px] font-semibold flex items-center gap-1"><CreditCard className="w-3 h-3 text-blue-500" /> Bank</span>
                <div className="grid grid-cols-3 gap-1 mt-0.5">
                  <div className="p-1 bg-blue-50/50 rounded border border-blue-100"><span className="text-[6px] text-blue-600 uppercase">Name</span><span className="text-[8px] font-medium block truncate">{vendorInfo.vendorBankInfo.accountHolderName}</span></div>
                  <div className="p-1 bg-blue-50/50 rounded border border-blue-100"><span className="text-[6px] text-blue-600 uppercase">Bank</span><span className="text-[8px] font-medium block truncate">{vendorInfo.vendorBankInfo.bankName}</span></div>
                  <div className="p-1 bg-blue-50/50 rounded border border-blue-100"><span className="text-[6px] text-blue-600 uppercase">Acct#</span><span className="text-[8px] font-medium block">•••• {vendorInfo.vendorBankInfo.bankAccountNumber?.slice(-4)}</span></div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Notifications – compact */}
        <Card className="shadow-sm border-gray-200">
          <div className="p-2 border-b border-gray-100 flex justify-between items-center">
            <span className="text-[9px] font-semibold">Alerts</span>
            <div className="relative">
              <Bell size={14} className="text-gray-500" />
              {(analytics?.notifications?.unreadCount||0) > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[7px] font-bold px-1 rounded-full min-w-[14px] h-[14px] flex items-center justify-center">
                  {analytics.notifications.unreadCount}
                </span>
              )}
            </div>
          </div>
          <CardContent className="p-1.5">
            {!analytics || analytics?.notifications?.recent?.length === 0 ? (
              <div className="py-4 text-center"><Bell size={16} className="text-gray-300 mx-auto mb-0.5" /><p className="text-[7px] text-gray-400">No new alerts</p></div>
            ) : (
              <div className="space-y-1">
                {analytics.notifications.recent.slice(0, 4).map((n) => (
                  <div key={n._id} className={`p-1.5 rounded border ${n.isRead ? "bg-white border-gray-100" : "bg-blue-50/40 border-blue-100"}`}>
                    <p className={`text-[7px] leading-tight ${n.isRead ? 'text-gray-600' : 'text-gray-800 font-medium'}`}>{n.message}</p>
                    <p className="text-[6px] text-gray-400">{new Date(n.createdAt).toLocaleDateString()}</p>
                  </div>
                ))}
              </div>
            )}
            <div className="mt-1 pt-1 border-t border-gray-100">
              <Link href="/vendor/inbox"><Button variant="ghost" size="sm" className="w-full h-5 text-[7px] text-blue-600">View all</Button></Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default DashboardHero;