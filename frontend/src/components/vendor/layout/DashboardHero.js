import React, { useEffect, useState, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  Clock, IdCard, Star, StarHalf, RefreshCw, CreditCard,
  BadgeCheck, Bell, AlertCircle, XCircle, TrendingUp,
  PackageOpen, ShoppingBag, DollarSign, Wallet
} from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import Link from "next/link";
import axiosInstance from "@/utils/axiosInstance";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

const formatNaira = (amount) =>
  new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", minimumFractionDigits: 0 }).format(amount || 0);

const formatDate = (date) =>
  date ? new Date(date).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" }) : "N/A";

const StatusBadge = ({ label, variant = "default", icon }) => (
  <Badge
    variant={variant}
    className="flex items-center gap-1 px-2 sm:px-3 py-0.5 sm:py-1 rounded-full text-[9px] sm:text-xs md:text-sm font-bold w-fit"
  >
    {icon} {label}
  </Badge>
);

const DashboardHero = () => {
  const dispatch = useDispatch();
  const { vendorInfo } = useSelector((state) => state.vendors);
  const [analytics, setAnalytics] = useState(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(true);
  const [period, setPeriod] = useState("day");
  const [startDate, setStartDate] = useState(() => {
    const d = new Date(); 
    d.setDate(d.getDate() - 30); 
    return d.toLocaleDateString('en-CA'); // YYYY-MM-DD local
  });
  const [endDate, setEndDate] = useState(() => {
    return new Date().toLocaleDateString('en-CA');
  });

  console.log("DashboardHero mounted");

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



  if (vendorInfo?.isBlocked) {
    return (
      <div className="p-2 sm:p-3 md:p-4 bg-gray-50/50 min-h-screen">
        <Card className="border-red-200 bg-red-50 text-red-900 shadow-sm max-w-lg mx-auto mt-4 sm:mt-6 md:mt-10">
          <CardHeader className="flex flex-row items-center gap-2 sm:gap-3 py-2 sm:py-3 md:py-4 px-3 sm:px-4 md:px-6">
            <XCircle className="text-red-600 h-5 w-5 sm:h-6 sm:w-6 md:h-7 md:w-7" />
            <CardTitle className="text-sm sm:text-base md:text-lg font-bold">Account Suspended</CardTitle>
          </CardHeader>
          <CardContent className="py-2 sm:py-3 md:py-4 px-3 sm:px-4 md:px-6 text-sm md:text-xs sm:text-sm">Please contact support for more information.</CardContent>
        </Card>
      </div>
    );
  }

  if (isPending && !vendorInfo?.registrationFeePaid) {
    return (
      <div className="p-2 sm:p-3 md:p-4 bg-gray-50/50 min-h-screen flex items-center justify-center">
        <Card className="max-w-sm sm:max-w-md w-full shadow-lg border-gray-200 text-center">
          <CardContent className="pt-4 sm:pt-6 md:pt-8 pb-3 sm:pb-4 md:pb-6 flex flex-col items-center">
            <div className="text-4xl sm:text-5xl md:text-6xl mb-2 sm:mb-3 md:mb-4">💳</div>
            <CardTitle className="text-base sm:text-lg md:text-xl font-bold mb-1">Complete Registration</CardTitle>
            <p className="text-sm md:text-xs sm:text-sm text-gray-500 mb-3 sm:mb-4 max-w-xs">Pay <strong>₦25,000</strong> to proceed.</p>
            <Link href={`/vendor/pay-registration?vendorId=${vendorInfo?._id}`} className="w-full">
              <Button size="default" className="w-full text-sm sm:text-base">Pay ₦25,000</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isPending && vendorInfo?.registrationFeePaid) {
    return (
      <div className="p-2 sm:p-3 md:p-4 bg-gray-50/50 min-h-screen flex items-center justify-center">
        <Card className="max-w-sm sm:max-w-md w-full shadow-lg border-gray-200 text-center">
          <CardContent className="pt-4 sm:pt-6 md:pt-8 pb-3 sm:pb-4 md:pb-6 flex flex-col items-center">
            <div className="text-4xl sm:text-5xl md:text-6xl mb-2 sm:mb-3 md:mb-4">🕐</div>
            <CardTitle className="text-base sm:text-lg md:text-xl font-bold mb-1">Under Review</CardTitle>
            <p className="text-sm md:text-xs sm:text-sm text-gray-500 mb-3 sm:mb-4">Fee paid. Admin reviewing your ID.</p>
            <div className="flex justify-center gap-2 sm:gap-3">
              <StatusBadge className="text-emerald-600 border-emerald-200 bg-emerald-50 sm:w-4 sm:h-4" label="Fee Paid ✓" variant="outline" icon={<BadgeCheck size={10} />} />
              <StatusBadge className="text-amber-600 border-amber-200 bg-amber-50 sm:w-4 sm:h-4" label="Awaiting Review" variant="outline" icon={<Clock size={10} />} />
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isRejected) {
    return (
      <div className="p-2 sm:p-3 md:p-4 bg-gray-50/50 min-h-screen flex items-center justify-center">
        <Card className="max-w-sm sm:max-w-md w-full shadow-lg border-red-200 text-center">
          <CardContent className="pt-4 sm:pt-6 md:pt-8 pb-3 sm:pb-4 md:pb-6 flex flex-col items-center">
            <div className="text-4xl sm:text-5xl md:text-6xl mb-2 sm:mb-3 md:mb-4">❌</div>
            <CardTitle className="text-base sm:text-lg md:text-xl font-bold mb-1 text-red-600">Rejected</CardTitle>
            {vendorInfo?.rejectionReason && (
              <div className="bg-red-50 text-red-800 border border-red-200 rounded-lg p-2 sm:p-3 md:p-4 w-full mb-3 sm:mb-4 text-left text-sm md:text-xs sm:text-sm">
                <p className="font-bold mb-0.5">Reason:</p>
                <p>{vendorInfo.rejectionReason}</p>
              </div>
            )}
            <p className="text-sm md:text-xs sm:text-sm text-gray-500 mb-3 sm:mb-4">Contact support if this is an error.</p>
            <Button variant="outline" className="border-red-600 text-red-600 hover:bg-red-50 w-full text-sm md:text-xs sm:text-sm h-8 sm:h-9 md:h-10">Contact Support</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-1.5 sm:p-3 md:p-4 lg:p-6 bg-gray-50/30 min-h-screen space-y-1.5 sm:space-y-3 md:space-y-4 lg:space-y-6">
      {/* ── Welcome header ── */}
      <Card className="shadow-sm border-gray-200">
        <CardContent className="p-2 sm:p-3 md:p-4 lg:p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-1.5 sm:gap-2 md:gap-3">
          <div>
            <h1 className="text-sm md:text-xs sm:text-sm md:text-lg lg:text-2xl font-bold tracking-tight">
              Hi, {vendorInfo?.name || vendorInfo?.email?.split("@")[0] || "Vendor"}! 👋
            </h1>
            <div className="flex items-center gap-1.5 sm:gap-2 mt-0.5 sm:mt-1">
              <p className="text-[8px] sm:text-xs md:text-sm text-gray-500">Store summary</p>
              <StatusBadge className="text-emerald-600 border-emerald-200 bg-emerald-50 text-[8px] sm:text-xs md:text-sm px-2 md:px-1.5 sm:px-2 md:px-3 py-0 sm:py-0.5 sm:w-3 sm:h-3 md:w-4 md:h-4" label="Active" variant="outline" icon={<BadgeCheck size={8} />}
              />
            </div>
          </div>
          <Link href="/vendor/products">
            <Button
              disabled={!canSell}
              size="sm"
              className="h-6 sm:h-8 md:h-10 text-[8px] sm:text-xs md:text-sm px-2 sm:px-3 md:px-4"
            >
              Manage Products
            </Button>
          </Link>
        </CardContent>
      </Card>

      {/* ── Analytics Card ── */}
      <Card className="shadow-sm border-gray-200">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-1.5 sm:gap-2 md:gap-3 p-2 sm:p-3 md:p-4 border-b border-gray-100">
          <span className="text-[9px] sm:text-xs md:text-sm font-semibold text-gray-700">Analytics</span>
          <div className="flex flex-wrap items-center gap-1 sm:gap-2 w-full sm:w-auto">
            <Input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="h-5 sm:h-7 md:h-9 text-[8px] sm:text-xs md:text-sm px-2 md:px-1 sm:px-2 md:px-3 py-0 w-20 sm:w-28 md:w-36"
            />
            <Input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="h-5 sm:h-7 md:h-9 text-[8px] sm:text-xs md:text-sm px-2 md:px-1 sm:px-2 md:px-3 py-0 w-20 sm:w-28 md:w-36"
            />
            <div className="flex bg-gray-100 p-0.5 sm:p-1 rounded-md">
              {["day","week","month","year"].map(p => (
                <button
                  key={p}
                  onClick={() => setPeriod(p)}
                  className={`px-1.5 sm:px-2 md:px-3 py-0.5 sm:py-1 text-[8px] sm:text-xs md:text-sm capitalize rounded transition ${
                    period===p ? 'bg-white text-gray-900 shadow-sm font-medium' : 'text-gray-500'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
            <Button
              onClick={fetchAnalytics}
              disabled={loadingAnalytics}
              variant="outline"
              size="sm"
              className="h-5 sm:h-7 md:h-9 text-[8px] sm:text-xs md:text-sm px-2 md:px-1.5 sm:px-2 md:px-3"
            >
              <RefreshCw size={10} className="sm:w-3 sm:h-3 md:w-4 md:h-4 mr-0.5 sm:mr-1" />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
          </div>
        </div>

        <CardContent className="p-1.5 sm:p-3 md:p-4 lg:p-5">
          {loadingAnalytics ? (
            <div className="py-8 sm:py-12 md:py-16 flex justify-center">
              <RefreshCw className="animate-spin text-blue-600 w-5 md:w-4 h-5 md:h-4 sm:w-6 sm:h-6 md:w-8 md:h-8" />
            </div>
          ) : (
            <>
              {/* KPI Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1 sm:gap-2 md:gap-3 mb-2 sm:mb-3 md:mb-4">
                {[
                  { label: "Gross Sales", value: formatNaira(analytics?.salesSummary?.totalRevenue || 0), icon: <DollarSign className="h-5 md:h-4 md:h-3 w-5 md:w-4 md:w-3 sm:h-4 sm:w-4 md:h-5 md:w-5 text-blue-600" /> },
                  { 
                    label: "Net Earnings", 
                    value: formatNaira((vendorInfo?.wallet?.totalRevenue || 0) - (vendorInfo?.wallet?.pendingBalance || 0)), 

                    icon: <Wallet className="h-5 md:h-4 md:h-3 w-5 md:w-4 md:w-3 sm:h-4 sm:w-4 md:h-5 md:w-5 text-green-600" />,
                    subtitle: `After ${
                      vendorInfo?.subscriptionDetails?.plan === 'premium' ? '1%' 
                      : vendorInfo?.subscriptionDetails?.plan === 'business' ? '2%'
                      : vendorInfo?.subscriptionDetails?.plan === 'growth' ? '3%'
                      : vendorInfo?.subscriptionDetails?.plan === 'starter' ? '4%'
                      : '5%'
                    } Platform Commission`
                  },
                  { label: "Orders", value: analytics?.salesSummary?.totalOrders || 0, icon: <ShoppingBag className="h-5 md:h-4 md:h-3 w-5 md:w-4 md:w-3 sm:h-4 sm:w-4 md:h-5 md:w-5 text-emerald-600" /> },
                  { label: "Items Sold", value: analytics?.salesSummary?.totalQuantitySold || 0, icon: <PackageOpen className="h-5 md:h-4 md:h-3 w-5 md:w-4 md:w-3 sm:h-4 sm:w-4 md:h-5 md:w-5 text-amber-500" /> },
                  { label: "Avg Order", value: formatNaira(analytics?.salesSummary?.averageOrderValue || 0), icon: <TrendingUp className="h-5 md:h-4 md:h-3 w-5 md:w-4 md:w-3 sm:h-4 sm:w-4 md:h-5 md:w-5 text-indigo-500" /> },
                  { label: "Reviews", value: `${analytics?.reviewStats?.totalReviews||0} (${(analytics?.reviewStats?.avgRating||0).toFixed(1)}★)`, icon: <Star className="h-5 md:h-4 md:h-3 w-5 md:w-4 md:w-3 sm:h-4 sm:w-4 md:h-5 md:w-5 text-yellow-500" fill="currentColor" /> },
                ].map((k,i) => (
                  <div key={i} className="bg-white border border-gray-100 rounded-lg p-1 sm:p-2 md:p-3 flex flex-col">
                    <div className="flex items-center justify-between">
                      <span className="text-[7px] sm:text-[10px] md:text-xs text-gray-400 uppercase">{k.label}</span>
                      {k.icon}
                    </div>
                    <span className="text-[10px] sm:text-sm md:text-base lg:text-lg font-bold truncate">{k.value}</span>
                    {k.subtitle && <span className="text-[7px] sm:text-[9px] md:text-[10px] text-gray-500 mt-0.5 leading-tight">{k.subtitle}</span>}
                  </div>
                ))}
              </div>

              {/* Charts */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 sm:gap-2 md:gap-3">
                {[
                  { dataKey: "revenue", color: "#3b82f6", label: "Revenue" },
                  { dataKey: "orders", color: "#f59e0b", label: "Orders" },
                  { dataKey: "quantity", color: "#10b981", label: "Units" },
                ].map((chart) => (
                  <div key={chart.label} className="border border-gray-100 rounded-lg p-1 sm:p-2 md:p-3 bg-gray-50/30">
                    <span className="text-[7px] sm:text-[10px] md:text-xs font-semibold text-gray-500 block mb-0.5 sm:mb-1">{chart.label}</span>
                    <div className="h-12 sm:h-16 md:h-20 lg:h-24 w-full">
                      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                        <LineChart data={analytics?.trends || []}>
                          <CartesianGrid strokeDasharray="2 2" vertical={false} stroke="#e5e7eb" />
                          <XAxis
                            dataKey="date"
                            tick={{ fontSize: 6, fill: '#9ca3af' }}
                            axisLine={false}
                            tickLine={false}
                            className="text-[6px] sm:text-[8px] md:text-[10px]"
                          />
                          <YAxis
                            tick={{ fontSize: 6, fill: '#9ca3af' }}
                            axisLine={false}
                            tickLine={false}
                            className="text-[6px] sm:text-[8px] md:text-[10px]"
                            width={18}
                          />
                          <Tooltip
                            formatter={(v) => chart.label==="Revenue"?formatNaira(v):v}
                            contentStyle={{
                              borderRadius: '4px',
                              border: '1px solid #f3f4f6',
                              fontSize: '8px',
                              padding: '4px'
                            }}
                          />
                          <Line
                            type="monotone"
                            dataKey={chart.dataKey}
                            stroke={chart.color}
                            strokeWidth={2}
                            dot={false}
                            activeDot={{ r: 4, fill: chart.color, stroke: '#fff', strokeWidth: 1 }}
                          />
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
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-1.5 sm:gap-2 md:gap-3 lg:gap-4">
        {/* Account Details */}
        <Card className="lg:col-span-2 shadow-sm border-gray-200">
          <div className="p-2 sm:p-3 md:p-4 border-b border-gray-100">
            <span className="text-[9px] sm:text-xs md:text-sm font-semibold">Account</span>
          </div>
          <CardContent className="p-2 sm:p-3 md:p-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1 sm:gap-2 md:gap-3">
              {[
                { label: "Name", value: vendorInfo?.name, icon: "👤" },
                { label: "Email", value: vendorInfo?.email, icon: "📧" },
                { label: "Phone", value: vendorInfo?.phoneNumber, icon: "📞" },
                ...(vendorInfo?.businessName ? [{ label: "Store", value: vendorInfo?.businessName, icon: "🏪" }] : []),
                ...(vendorInfo?.state ? [{ label: "Location", value: [vendorInfo?.city, vendorInfo?.state].filter(Boolean).join(", "), icon: "📍" }] : []),
                { label: "Joined", value: formatDate(vendorInfo?.createdAt), icon: "📅" },
              ].map(({ label, value, icon }) => (
                <div key={label} className="p-1 sm:p-2 md:p-3 bg-gray-50/80 rounded border border-gray-100 flex flex-col">
                  <span className="text-[6px] sm:text-[8px] md:text-[10px] text-gray-400 uppercase flex items-center gap-0.5 sm:gap-1">
                    <span>{icon}</span> {label}
                  </span>
                  <span className="text-[8px] sm:text-xs md:text-sm font-medium text-gray-900 truncate" title={value || "—"}>
                    {value || "—"}
                  </span>
                </div>
              ))}
            </div>
            {vendorInfo?.vendorBankInfo?.bankName && (
              <div className="mt-2 sm:mt-3 md:mt-4 border-t pt-2 sm:pt-3 md:pt-4">
                <span className="text-[8px] sm:text-xs md:text-sm font-semibold flex items-center gap-1 sm:gap-2">
                  <CreditCard className="w-5 md:w-4 md:w-3 h-5 md:h-4 md:h-3 sm:w-4 sm:h-4 md:w-5 md:h-5 text-blue-500" /> Bank
                </span>
                <div className="grid grid-cols-3 gap-1 sm:gap-2 md:gap-3 mt-0.5 sm:mt-1">
                  <div className="p-1 sm:p-2 md:p-3 bg-blue-50/50 rounded border border-blue-100">
                    <span className="text-[6px] sm:text-[8px] md:text-[10px] text-blue-600 uppercase">Name</span>
                    <span className="text-[8px] sm:text-xs md:text-sm font-medium block truncate">{vendorInfo.vendorBankInfo.accountHolderName}</span>
                  </div>
                  <div className="p-1 sm:p-2 md:p-3 bg-blue-50/50 rounded border border-blue-100">
                    <span className="text-[6px] sm:text-[8px] md:text-[10px] text-blue-600 uppercase">Bank</span>
                    <span className="text-[8px] sm:text-xs md:text-sm font-medium block truncate">{vendorInfo.vendorBankInfo.bankName}</span>
                  </div>
                  <div className="p-1 sm:p-2 md:p-3 bg-blue-50/50 rounded border border-blue-100">
                    <span className="text-[6px] sm:text-[8px] md:text-[10px] text-blue-600 uppercase">Acct#</span>
                    <span className="text-[8px] sm:text-xs md:text-sm font-medium block">•••• {vendorInfo.vendorBankInfo.bankAccountNumber?.slice(-4)}</span>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Notifications */}
        <Card className="shadow-sm border-gray-200">
          <div className="p-2 sm:p-3 md:p-4 border-b border-gray-100 flex justify-between items-center">
            <span className="text-[9px] sm:text-xs md:text-sm font-semibold">Alerts</span>
            <div className="relative">
              <Bell size={14} className="sm:w-4 sm:h-4 md:w-5 md:h-5 text-gray-500" />
              {(analytics?.notifications?.unreadCount||0) > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[7px] sm:text-[8px] md:text-[10px] font-bold px-2 md:px-1 rounded-full min-w-[14px] sm:min-w-[16px] md:min-w-[18px] h-[14px] sm:h-[16px] md:h-[18px] flex items-center justify-center">
                  {analytics.notifications.unreadCount}
                </span>
              )}
            </div>
          </div>
          <CardContent className="p-1.5 sm:p-2 md:p-3">
            {!analytics || analytics?.notifications?.recent?.length === 0 ? (
              <div className="py-4 sm:py-6 md:py-8 text-center">
                <Bell size={16} className="sm:w-5 sm:h-5 md:w-6 md:h-6 text-gray-300 mx-auto mb-0.5 sm:mb-1" />
                <p className="text-[7px] sm:text-xs md:text-sm text-gray-400">No new alerts</p>
              </div>
            ) : (
              <div className="space-y-1 sm:space-y-1.5 md:space-y-2">
                {analytics.notifications.recent.slice(0, 4).map((n) => (
                  <div key={n._id} className={`p-1.5 sm:p-2 md:p-3 rounded border ${n.isRead ? "bg-white border-gray-100" : "bg-blue-50/40 border-blue-100"}`}>
                    <p className={`text-[7px] sm:text-xs md:text-sm leading-tight ${n.isRead ? 'text-gray-600' : 'text-gray-800 font-medium'}`}>{n.message}</p>
                    <p className="text-[6px] sm:text-[8px] md:text-[10px] text-gray-400">{new Date(n.createdAt).toLocaleDateString()}</p>
                  </div>
                ))}
              </div>
            )}
            <div className="mt-1 sm:mt-1.5 md:mt-2 pt-1 sm:pt-1.5 md:pt-2 border-t border-gray-100">
              <Link href="/vendor/inbox">
                <Button variant="ghost" size="sm" className="w-full h-5 sm:h-6 md:h-8 text-[7px] sm:text-xs md:text-sm text-blue-600">
                  View all
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default DashboardHero;