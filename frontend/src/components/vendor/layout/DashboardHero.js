import React, { useEffect, useState, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  Clock,
  IdCard,
  Star,
  StarHalf,
  RefreshCw,
  CreditCard,
  BadgeCheck,
  Bell,
  AlertCircle,
  XCircle,
  TrendingUp,
  PackageOpen,
  ShoppingBag,
  DollarSign
} from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import Link from "next/link";
import axiosInstance from "@/utils/axiosInstance";
import { fetchVendorProfile } from "@/redux/slices/vendorSlice";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

// ================= Helpers =================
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
        month: "long",
        year: "numeric",
      })
    : "N/A";

// ================= Sub-components =================
const StatusBadge = ({ label, variant = "default", icon }) => (
  <Badge variant={variant} className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold w-fit">
    {icon} {label}
  </Badge>
);

// ================= Main Component =================
const DashboardHero = () => {
  const dispatch = useDispatch();
  const { vendorInfo } = useSelector((state) => state.vendors);
  const [loadingProfile, setLoadingProfile] = useState(true);

  // Analytics state
  const [analytics, setAnalytics] = useState(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(true);
  const [period, setPeriod] = useState("day");
  
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().split("T")[0];
  });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split("T")[0]);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        await dispatch(fetchVendorProfile()).unwrap();
      } catch (err) {
        console.error("Failed to refresh vendor profile", err);
      } finally {
        setLoadingProfile(false);
      }
    };
    loadProfile();
  }, [dispatch]);

  const fetchAnalytics = useCallback(async () => {
    setLoadingAnalytics(true);
    try {
      const params = {
        period,
        startDate: new Date(startDate).toISOString(),
        endDate: new Date(endDate).toISOString(),
      };
      const { data } = await axiosInstance.get("/api/vendors/sales-analytics", {
        params,
        withCredentials: true,
      });
      if (data?.success) {
        setAnalytics(data);
      }
    } catch (err) {
      console.error("Failed to fetch analytics", err);
    } finally {
      setLoadingAnalytics(false);
    }
  }, [period, startDate, endDate]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const approvalStatus = vendorInfo?.status || "pending";
  const isApproved = approvalStatus === "approved";
  const isRejected = approvalStatus === "rejected";
  const isPending = approvalStatus === "pending";
  const canSell = isApproved && !vendorInfo?.isBlocked;

  if (loadingProfile) {
    return (
      <div className="flex justify-center items-center h-screen bg-gray-50/50">
        <RefreshCw className="animate-spin text-blue-600" size={32} />
      </div>
    );
  }

  if (vendorInfo?.isBlocked) {
    return (
      <div className="p-4 md:p-8 bg-gray-50/50 min-h-screen">
        <Card className="border-red-200 bg-red-50 text-red-900 shadow-sm max-w-lg mx-auto mt-10">
          <CardHeader className="flex flex-row items-center gap-3">
            <XCircle className="text-red-600 h-8 w-8" />
            <div>
              <CardTitle className="text-xl">Account Suspended</CardTitle>
              <CardDescription className="text-red-700">Your vendor account has been suspended.</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <p>Please contact support for more information regarding your suspension.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isPending && !vendorInfo?.registrationFeePaid) {
    return (
      <div className="p-4 md:p-8 bg-gray-50/50 min-h-screen flex items-center justify-center">
        <Card className="max-w-md w-full shadow-lg border-gray-200 text-center">
          <CardContent className="pt-10 pb-8 flex flex-col items-center">
            <div className="text-6xl mb-6">💳</div>
            <CardTitle className="text-2xl font-bold mb-3">Complete Registration</CardTitle>
            <p className="text-gray-500 mb-8 max-w-xs text-sm">
              Your application has been submitted. Pay the one-time registration fee of <strong>₦25,000</strong> to proceed.
            </p>
            <Link href={`/vendor/pay-registration?vendorId=${vendorInfo?._id}`} className="w-full">
              <Button size="lg" className="w-full text-base">Pay {formatNaira(25000)} via Paystack</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isPending && vendorInfo?.registrationFeePaid) {
    return (
      <div className="p-4 md:p-8 bg-gray-50/50 min-h-screen flex items-center justify-center">
        <Card className="max-w-md w-full shadow-lg border-gray-200 text-center">
          <CardContent className="pt-10 pb-8 flex flex-col items-center">
            <div className="text-6xl mb-6">🕐</div>
            <CardTitle className="text-2xl font-bold mb-3">Under Review</CardTitle>
            <p className="text-gray-500 mb-8 text-sm">
              Your fee is confirmed! Admin is reviewing your ID. You will be notified via email.
            </p>
            <div className="flex justify-center gap-3 w-full">
              <StatusBadge label="Fee Paid ✓" variant="outline" className="text-emerald-600 border-emerald-200 bg-emerald-50" icon={<BadgeCheck size={14} />} />
              <StatusBadge label="Awaiting Review" variant="outline" className="text-amber-600 border-amber-200 bg-amber-50" icon={<Clock size={14} />} />
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isRejected) {
    return (
      <div className="p-4 md:p-8 bg-gray-50/50 min-h-screen flex items-center justify-center">
        <Card className="max-w-md w-full shadow-lg border-red-200 text-center">
          <CardContent className="pt-10 pb-8 flex flex-col items-center">
            <div className="text-6xl mb-6">❌</div>
            <CardTitle className="text-2xl font-bold mb-3 text-red-600">Application Rejected</CardTitle>
            {vendorInfo?.rejectionReason && (
              <div className="bg-red-50 text-red-800 border border-red-200 rounded-lg p-4 w-full mb-6 text-left text-sm">
                <div className="font-bold mb-1">Reason:</div>
                <p>{vendorInfo.rejectionReason}</p>
              </div>
            )}
            <p className="text-gray-500 mb-6 text-sm">Please contact support if you believe this is an error.</p>
            <Button variant="outline" className="border-red-600 text-red-600 hover:bg-red-50 w-full">Contact Support</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 md:p-8 bg-gray-50/30 min-h-screen space-y-6">
      {/* Welcome header */}
      <Card className="shadow-sm border-gray-200">
        <CardContent className="p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Welcome back, {vendorInfo?.name || vendorInfo?.email?.split("@")[0] || "Vendor"}! 👋
            </h1>
            <p className="text-sm text-gray-500 mt-1 mb-4">
              Here&apos;s what&apos;s happening with your store today.
            </p>
            <StatusBadge label="Approved" variant="outline" className="text-emerald-600 border-emerald-200 bg-emerald-50" icon={<BadgeCheck size={14} />} />
          </div>
          <Link href="/vendor/products">
            <Button disabled={!canSell} className="w-full md:w-auto">
              Manage Products
            </Button>
          </Link>
        </CardContent>
      </Card>

      {/* ================= BUSINESS ANALYTICS ================= */}
      <Card className="shadow-sm border-gray-200">
        <CardHeader className="flex flex-col md:flex-row justify-between md:items-center gap-4 pb-4">
          <CardTitle className="text-lg">Business Analytics</CardTitle>
          <div className="flex flex-col sm:flex-row gap-3 items-center w-full md:w-auto">
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <span className="text-sm text-gray-500">From</span>
              <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="h-9 w-full sm:w-[130px]" />
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <span className="text-sm text-gray-500">To</span>
              <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="h-9 w-full sm:w-[130px]" />
            </div>
            
            <div className="flex bg-gray-100 p-1 rounded-md w-full sm:w-auto">
              {["day", "week", "month", "year"].map((p) => (
                <button
                  key={p}
                  onClick={() => setPeriod(p)}
                  className={`px-3 py-1 text-xs capitalize rounded-sm transition-all flex-1 ${
                    period === p ? "bg-white text-gray-900 shadow-sm font-medium" : "text-gray-500 hover:text-gray-900"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>

            <Button onClick={fetchAnalytics} disabled={loadingAnalytics} variant="outline" size="sm" className="w-full sm:w-auto h-9">
              <RefreshCw size={14} className={`mr-2 ${loadingAnalytics ? "animate-spin" : ""}`} />
              Refresh
            </Button>
          </div>
        </CardHeader>

        <CardContent>
          {loadingAnalytics ? (
            <div className="py-20 flex justify-center">
              <RefreshCw className="animate-spin text-blue-600" size={32} />
            </div>
          ) : (
            <>
              {/* KPI Cards */}
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
                <Card className="shadow-none border-gray-200">
                  <CardContent className="p-4 flex flex-col justify-between h-full">
                    <div className="flex justify-between items-start mb-2">
                      <span className="text-sm font-medium text-gray-500">Total Revenue</span>
                      <DollarSign className="h-4 w-4 text-blue-600" />
                    </div>
                    <span className="text-2xl font-bold truncate tracking-tight">
                      {formatNaira(analytics?.salesSummary?.totalRevenue || 0)}
                    </span>
                  </CardContent>
                </Card>
                <Card className="shadow-none border-gray-200">
                  <CardContent className="p-4 flex flex-col justify-between h-full">
                    <div className="flex justify-between items-start mb-2">
                      <span className="text-sm font-medium text-gray-500">Total Orders</span>
                      <ShoppingBag className="h-4 w-4 text-emerald-600" />
                    </div>
                    <span className="text-2xl font-bold tracking-tight">
                      {analytics?.salesSummary?.totalOrders || 0}
                    </span>
                  </CardContent>
                </Card>
                <Card className="shadow-none border-gray-200">
                  <CardContent className="p-4 flex flex-col justify-between h-full">
                    <div className="flex justify-between items-start mb-2">
                      <span className="text-sm font-medium text-gray-500">Items Sold</span>
                      <PackageOpen className="h-4 w-4 text-amber-500" />
                    </div>
                    <span className="text-2xl font-bold tracking-tight">
                      {analytics?.salesSummary?.totalQuantitySold || 0}
                    </span>
                  </CardContent>
                </Card>
                <Card className="shadow-none border-gray-200">
                  <CardContent className="p-4 flex flex-col justify-between h-full">
                    <div className="flex justify-between items-start mb-2">
                      <span className="text-sm font-medium text-gray-500">Avg. Order Value</span>
                      <TrendingUp className="h-4 w-4 text-indigo-500" />
                    </div>
                    <span className="text-xl font-bold truncate tracking-tight">
                      {formatNaira(analytics?.salesSummary?.averageOrderValue || 0)}
                    </span>
                  </CardContent>
                </Card>
                <Card className="shadow-none border-gray-200">
                  <CardContent className="p-4 flex flex-col justify-between h-full">
                    <div className="flex justify-between items-start mb-2">
                      <span className="text-sm font-medium text-gray-500">Reviews</span>
                      <Star className="h-4 w-4 text-yellow-500" fill="currentColor" />
                    </div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl font-bold tracking-tight">{analytics?.reviewStats?.totalReviews || 0}</span>
                      <span className="text-sm text-gray-500 flex items-center">
                        ({analytics?.reviewStats?.avgRating?.toFixed(1) || 0} avg)
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Trends Charts */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="border border-gray-100 rounded-xl p-4 bg-gray-50/50">
                  <h3 className="text-sm font-semibold mb-4 text-gray-700">Revenue Trend</h3>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={analytics?.trends || []}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                        <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#6b7280' }} axisLine={false} tickLine={false} />
                        <YAxis tickFormatter={(v) => `₦${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 10, fill: '#6b7280' }} axisLine={false} tickLine={false} width={45} />
                        <Tooltip formatter={(value) => formatNaira(value)} contentStyle={{ borderRadius: '8px', border: '1px solid #f3f4f6', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                        <Line type="monotone" dataKey="revenue" stroke="#3b82f6" strokeWidth={3} dot={false} activeDot={{ r: 6, fill: '#3b82f6', stroke: '#fff', strokeWidth: 2 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div className="border border-gray-100 rounded-xl p-4 bg-gray-50/50">
                  <h3 className="text-sm font-semibold mb-4 text-gray-700">Orders Trend</h3>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={analytics?.trends || []}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                        <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#6b7280' }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 10, fill: '#6b7280' }} axisLine={false} tickLine={false} width={30} />
                        <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #f3f4f6', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                        <Line type="monotone" dataKey="orders" stroke="#f59e0b" strokeWidth={3} dot={false} activeDot={{ r: 6, fill: '#f59e0b', stroke: '#fff', strokeWidth: 2 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div className="border border-gray-100 rounded-xl p-4 bg-gray-50/50">
                  <h3 className="text-sm font-semibold mb-4 text-gray-700">Units Sold Trend</h3>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={analytics?.trends || []}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                        <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#6b7280' }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 10, fill: '#6b7280' }} axisLine={false} tickLine={false} width={30} />
                        <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #f3f4f6', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                        <Line type="monotone" dataKey="quantity" stroke="#10b981" strokeWidth={3} dot={false} activeDot={{ r: 6, fill: '#10b981', stroke: '#fff', strokeWidth: 2 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ================= ACCOUNT SUMMARY ================= */}
        <Card className="lg:col-span-2 shadow-sm border-gray-200">
          <CardHeader>
            <CardTitle className="text-lg">Account Details</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { label: "Full Name", value: vendorInfo?.name, icon: "👤" },
                { label: "Email", value: vendorInfo?.email, icon: "📧" },
                { label: "Phone", value: vendorInfo?.phoneNumber, icon: "📞" },
                { label: "Matric Number", value: vendorInfo?.matricNumber, icon: "🎓" },
                { label: "Department", value: vendorInfo?.department, icon: "🏛️" },
                { label: "Member Since", value: formatDate(vendorInfo?.createdAt), icon: "📅" },
              ].map(({ label, value, icon }) => (
                <div key={label} className="p-4 bg-gray-50/80 rounded-xl border border-gray-100 flex flex-col justify-center">
                  <div className="text-xs text-gray-500 uppercase tracking-wider font-semibold mb-1 flex items-center gap-2">
                    <span>{icon}</span> {label}
                  </div>
                  <div className="text-sm font-medium text-gray-900 truncate" title={value || "—"}>
                    {value || "—"}
                  </div>
                </div>
              ))}
            </div>
            
            {vendorInfo?.vendorBankInfo?.bankName && (
              <div className="mt-6 border-t pt-6">
                <h3 className="text-sm font-bold text-gray-800 mb-3 flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-blue-500" /> Bank Information
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3 bg-blue-50/50 rounded-lg border border-blue-100">
                    <span className="text-[10px] text-blue-600 uppercase font-bold tracking-wider block mb-1">Account Name</span>
                    <span className="text-sm font-medium text-gray-900">{vendorInfo.vendorBankInfo.accountHolderName}</span>
                  </div>
                  <div className="p-3 bg-blue-50/50 rounded-lg border border-blue-100">
                    <span className="text-[10px] text-blue-600 uppercase font-bold tracking-wider block mb-1">Bank Name</span>
                    <span className="text-sm font-medium text-gray-900">{vendorInfo.vendorBankInfo.bankName}</span>
                  </div>
                  <div className="p-3 bg-blue-50/50 rounded-lg border border-blue-100">
                    <span className="text-[10px] text-blue-600 uppercase font-bold tracking-wider block mb-1">Account Number</span>
                    <span className="text-sm font-medium text-gray-900">{vendorInfo.vendorBankInfo.bankAccountNumber ? `•••• ${vendorInfo.vendorBankInfo.bankAccountNumber.slice(-4)}` : "—"}</span>
                  </div>
                </div>
                <div className="mt-3">
                  <Link href="/vendor/settings">
                    <Button variant="link" className="p-0 h-auto text-blue-600">Update Bank Info &rarr;</Button>
                  </Link>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* ================= NOTIFICATIONS SUMMARY ================= */}
        <Card className="shadow-sm border-gray-200">
          <CardHeader className="flex flex-row justify-between items-center pb-2">
            <CardTitle className="text-lg">Recent Alerts</CardTitle>
            <div className="relative bg-gray-100 p-2 rounded-full">
              <Bell size={18} className="text-gray-600" />
              {(analytics?.notifications?.unreadCount || 0) > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full flex items-center justify-center min-w-[18px] h-[18px]">
                  {analytics.notifications.unreadCount}
                </span>
              )}
            </div>
          </CardHeader>
          <CardContent className="pt-2">
            {!analytics || analytics?.notifications?.recent?.length === 0 ? (
              <div className="py-10 text-center flex flex-col items-center justify-center opacity-60">
                <Bell size={32} className="text-gray-300 mb-2" />
                <p className="text-sm text-gray-500">No new notifications</p>
              </div>
            ) : (
              <div className="space-y-3">
                {analytics.notifications.recent.slice(0, 4).map((notif) => (
                  <div key={notif._id} className={`p-3 rounded-xl flex flex-col gap-1 border ${notif.isRead ? "bg-white border-gray-100" : "bg-blue-50/40 border-blue-100"}`}>
                    <div className="flex justify-between items-start">
                      <p className="text-sm text-gray-800 line-clamp-2 pr-2 leading-relaxed">{notif.message}</p>
                      {!notif.isRead && <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0 mt-1.5"></span>}
                    </div>
                    <p className="text-xs text-gray-400">{new Date(notif.createdAt).toLocaleDateString()}</p>
                  </div>
                ))}
              </div>
            )}
            <div className="mt-4 pt-4 border-t border-gray-100">
              <Link href="/vendor/inbox">
                <Button variant="ghost" className="w-full text-blue-600 hover:text-blue-700 hover:bg-blue-50">
                  View All Notifications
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