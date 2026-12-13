import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchAdminDashboardStats, fetchWeeklyTrends } from "@/redux/adminSlice";
import Link from "next/link";
import Loader from "./Loader";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import WeeklyTrendsChart from "@/components/admin/charts/WeeklyTrendsChart";
import BoostRevenueModal from "./BoostRevenueModal";
import {
  ShoppingCart,
  PackageSearch,
  Truck,
  Ban,
  CircleDollarSign,
  TrendingUp,
  Activity,
  Crown,
  Package,
  AlertTriangle,
  MapPin,
  Store,
  Clock
} from "lucide-react";

const formatNaira = (amount) => {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 0,
  }).format(amount || 0);
};

const DashboardHero = () => {
  const dispatch = useDispatch();
  const { dashboardStats, weeklyTrends, isLoading, adminInfo } = useSelector(
    (state) => state.admin
  );
  
  const [isBoostModalOpen, setIsBoostModalOpen] = useState(false);

  const displayName = adminInfo?.name?.split(" ")[0] || adminInfo?.email;

  useEffect(() => {
    if (!adminInfo) return;
    dispatch(fetchAdminDashboardStats());
    dispatch(fetchWeeklyTrends());
  }, [dispatch, adminInfo]);

  if (isLoading || !dashboardStats) return <Loader />;

  const orderStats = [
    {
      title: "Today's Orders",
      value: dashboardStats.ordersToday || 0,
      icon: <ShoppingCart className="h-3 w-3 md:h-3.5 md:w-3.5 lg:h-4 lg:w-4 text-emerald-500" />,
      desc: "Total orders today",
    },
    {
      title: "Processing",
      value: dashboardStats.pendingOrders || 0,
      icon: <PackageSearch className="h-3 w-3 md:h-3.5 md:w-3.5 lg:h-4 lg:w-4 text-amber-500" />,
      desc: "Awaiting fulfillment",
    },
    {
      title: "Delivered",
      value: dashboardStats.deliveredOrders || 0,
      icon: <Truck className="h-3 w-3 md:h-3.5 md:w-3.5 lg:h-4 lg:w-4 text-blue-500" />,
      desc: "Successfully delivered",
    },
    {
      title: "Cancelled",
      value: dashboardStats.canceledOrders || 0,
      icon: <Ban className="h-3 w-3 md:h-3.5 md:w-3.5 lg:h-4 lg:w-4 text-destructive" />,
      desc: "Failed or cancelled",
    },
  ];

  const revenueStats = [
    {
      title: "Today's Revenue",
      value: formatNaira(dashboardStats.todaySales),
      icon: <CircleDollarSign className="h-3 w-3 md:h-3.5 md:w-3.5 lg:h-4 lg:w-4 text-muted-foreground" />,
      trend: dashboardStats.todaySalesTrend ? `${dashboardStats.todaySalesTrend}%` : null,
      trendUp: dashboardStats.todaySalesTrend > 0,
    },
    {
      title: "Yesterday",
      value: formatNaira(dashboardStats.yesterdaySales),
      icon: <CircleDollarSign className="h-3 w-3 md:h-3.5 md:w-3.5 lg:h-4 lg:w-4 text-muted-foreground" />,
    },
    {
      title: "This Month",
      value: formatNaira(dashboardStats.thisMonthSales),
      icon: <Activity className="h-3 w-3 md:h-3.5 md:w-3.5 lg:h-4 lg:w-4 text-muted-foreground" />,
    },
    {
      title: "All Time Revenue",
      value: formatNaira(dashboardStats.allTimeSales),
      icon: <TrendingUp className="h-3 w-3 md:h-3.5 md:w-3.5 lg:h-4 lg:w-4 text-muted-foreground" />,
    },
    {
      title: "Delivery Fees",
      value: formatNaira(dashboardStats.totalDeliveryFees || 0),
      icon: <Truck className="h-3 w-3 md:h-3.5 md:w-3.5 lg:h-4 lg:w-4 text-muted-foreground" />,
    },
    {
      title: "Boost Revenue",
      value: formatNaira(dashboardStats.totalBoostRevenue || 0),
      icon: <TrendingUp className="h-3 w-3 md:h-3.5 md:w-3.5 lg:h-4 lg:w-4 text-blue-500" />,
      onClick: () => setIsBoostModalOpen(true),
    },
  ];

  return (
    <div className="flex-1 space-y-1.5 md:space-y-3 lg:space-y-4 p-0.5 md:p-3 lg:p-4 max-w-7xl mx-auto">
      {/* ── Header – compact on mobile, spacious on desktop ── */}
      <div className="flex flex-wrap items-center justify-between gap-1 md:gap-2">
        <div>
          <h2 className="text-[10px] md:text-base lg:text-xl font-bold tracking-tight">Overview</h2>
          <p className="text-[7px] md:text-sm text-muted-foreground">
            Welcome back, {displayName}
          </p>
        </div>
        <Link href="/products">
          <Button size="sm" className="h-6 md:h-8 lg:h-9 text-[7px] md:text-xs lg:text-sm px-1.5 md:px-3 lg:px-4 gap-0.5 md:gap-1">
            <Package className="h-2.5 w-2.5 md:h-3.5 md:w-3.5 lg:h-4 lg:w-4" />
            Products
          </Button>
        </Link>
      </div>

      {/* ── Revenue Stats – micro on mobile, bigger on desktop ── */}
      <div className="grid gap-0.5 md:gap-3 lg:gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
        {revenueStats.map((stat, idx) => (
          <Card 
            key={idx} 
            className={`border shadow-sm ${stat.onClick ? "cursor-pointer hover:bg-gray-50 transition-colors" : ""}`}
            onClick={stat.onClick}
          >
            <CardHeader className="flex flex-row items-center justify-between p-1 md:p-3 lg:p-4 pb-0">
              <CardTitle className="text-[7px] md:text-xs lg:text-sm font-medium text-gray-500 uppercase">
                {stat.title}
              </CardTitle>
              {stat.icon}
            </CardHeader>
            <CardContent className="p-1 md:p-3 lg:p-4 pt-0">
              <div className="text-[10px] md:text-base lg:text-xl font-bold">{stat.value}</div>
              {stat.trend ? (
                <p className="text-[6px] md:text-xs text-muted-foreground mt-0.5 md:mt-1">
                  <span className={stat.trendUp ? "text-emerald-500 font-medium" : "text-destructive font-medium"}>
                    {stat.trendUp ? "+" : ""}{stat.trend}
                  </span> from yesterday
                </p>
              ) : (
                <p className="text-[6px] md:text-xs text-muted-foreground mt-0.5 md:mt-1 opacity-0">-</p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* ── Chart & Orders – responsive grid ── */}
      <div className="grid gap-0.5 md:gap-3 lg:gap-4 md:grid-cols-7">
        {/* Chart */}
        <Card className="col-span-4 border shadow-sm">
          <CardHeader className="p-1 md:p-3 lg:p-4 pb-0">
            <CardTitle className="text-[8px] md:text-sm lg:text-base font-medium text-gray-600">Revenue</CardTitle>
          </CardHeader>
          <CardContent className="p-0.5 md:p-1 lg:p-2">
            {!isLoading && weeklyTrends?.length > 0 ? (
              <WeeklyTrendsChart trends={weeklyTrends} />
            ) : (
              <div className="h-[140px] md:h-[200px] lg:h-[250px] flex items-center justify-center text-[7px] md:text-sm text-muted-foreground">
                No recent data
              </div>
            )}
          </CardContent>
        </Card>

        {/* Order Fulfillment */}
        <Card className="col-span-3 border shadow-sm">
          <CardHeader className="p-1 md:p-3 lg:p-4 pb-0">
            <CardTitle className="text-[8px] md:text-sm lg:text-base font-medium text-gray-600">Orders</CardTitle>
          </CardHeader>
          <CardContent className="p-1 md:p-3 lg:p-4 space-y-0.5 md:space-y-1.5 lg:space-y-2">
            {orderStats.map((stat, idx) => (
              <div className="flex items-center gap-1 md:gap-2" key={idx}>
                <div className="h-5 w-5 md:h-7 md:w-7 lg:h-8 lg:w-8 flex items-center justify-center rounded-full bg-muted">
                  {stat.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[7px] md:text-xs lg:text-sm font-medium leading-none truncate">{stat.title}</p>
                  <p className="text-[6px] md:text-[10px] lg:text-xs text-muted-foreground truncate">{stat.desc}</p>
                </div>
                <div className="text-[9px] md:text-sm lg:text-base font-semibold">{stat.value}</div>
              </div>
            ))}

            {/* Best Seller */}
            <div className="pt-0.5 md:pt-2 lg:pt-3 border-t flex items-center gap-1 md:gap-2">
              <div className="h-5 w-5 md:h-7 md:w-7 lg:h-8 lg:w-8 flex items-center justify-center rounded-full bg-primary/10 text-primary">
                <Crown className="h-2.5 w-2.5 md:h-3.5 md:w-3.5 lg:h-4 lg:w-4" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[7px] md:text-xs lg:text-sm font-medium leading-none">Best Seller</p>
                <p className="text-[6px] md:text-[10px] lg:text-xs text-muted-foreground truncate">Top product</p>
              </div>
              <div className="text-[7px] md:text-sm lg:text-base font-medium text-right max-w-[80px] md:max-w-[120px] lg:max-w-[160px] truncate">
                {dashboardStats.bestSellingProduct || "N/A"}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── Additional Analytics – 3 Column Grid ── */}
      <div className="grid gap-0.5 md:gap-3 lg:gap-4 grid-cols-1 md:grid-cols-3 mt-0.5 md:mt-3 lg:mt-4">
        {/* Active Disputes / Alerts */}
        <Card className="border shadow-sm flex flex-col">
          <CardHeader className="p-1 md:p-3 lg:p-4 pb-0 flex flex-row items-center justify-between">
            <CardTitle className="text-[8px] md:text-sm lg:text-base font-medium text-gray-600">Active Disputes</CardTitle>
            <AlertTriangle className="h-3 w-3 md:h-4 md:w-4 text-amber-500" />
          </CardHeader>
          <CardContent className="p-1 md:p-3 lg:p-4 flex-1 flex flex-col justify-center">
            <div className="space-y-1 md:space-y-3 lg:space-y-4">
              {dashboardStats.activeDisputes?.length > 0 ? dashboardStats.activeDisputes.map(dispute => (
                <div key={dispute._id} className="flex items-center justify-between border-b pb-1 md:pb-2">
                  <div>
                    <p className="text-[7px] md:text-xs lg:text-sm font-medium">Order #{dispute.orderId?.orderNumber || "N/A"}</p>
                    <p className="text-[6px] md:text-[10px] text-muted-foreground capitalize">{dispute.reason?.replace(/_/g, ' ')}</p>
                  </div>
                  <Link href={`/disputes/${dispute._id}`}>
                    <Button variant="outline" size="sm" className="h-4 md:h-6 text-[6px] md:text-[10px] px-1 md:px-2">Review</Button>
                  </Link>
                </div>
              )) : (
                <p className="text-[7px] md:text-xs text-muted-foreground">No active disputes.</p>
              )}
            </div>
            <div className="mt-2 md:mt-4">
              <Link href="/disputes">
                <Button variant="ghost" className="w-full h-5 md:h-8 text-[7px] md:text-xs">View All Disputes</Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* Geographic Analysis (Placeholder) */}
        {/* Top Delivery Locations */}
        <Card className="border shadow-sm flex flex-col">
          <CardHeader className="p-1 md:p-3 lg:p-4 pb-0 flex flex-row items-center justify-between">
            <CardTitle className="text-[8px] md:text-sm lg:text-base font-medium text-gray-600">Top Delivery Locations</CardTitle>
            <MapPin className="h-3 w-3 md:h-4 md:w-4 text-blue-500" />
          </CardHeader>
          <CardContent className="p-1 md:p-3 lg:p-4 flex-1 flex flex-col justify-center">
            <div className="space-y-1 md:space-y-2 lg:space-y-3">
              {(dashboardStats.topLocations || dashboardStats.topHostels)?.length > 0 ? (dashboardStats.topLocations || dashboardStats.topHostels).map((loc, idx) => {
                const colors = ["bg-blue-500", "bg-blue-400", "bg-blue-300"];
                return (
                  <div key={idx}>
                    <div className="flex items-center justify-between pt-1 md:pt-2">
                      <span className="text-[7px] md:text-xs lg:text-sm truncate mr-2">{loc.name}</span>
                      <span className="text-[7px] md:text-xs lg:text-sm font-bold shrink-0">{loc.percentage}%</span>
                    </div>
                    <div className="w-full bg-secondary h-1 md:h-1.5 rounded-full overflow-hidden">
                      <div className={`${colors[idx] || "bg-blue-200"} h-full`} style={{ width: `${loc.percentage}%` }} />
                    </div>
                  </div>
                );
              }) : (
                <p className="text-[7px] md:text-xs text-muted-foreground">No delivery orders yet.</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Top Vendors */}
        <Card className="border shadow-sm flex flex-col">
          <CardHeader className="p-1 md:p-3 lg:p-4 pb-0 flex flex-row items-center justify-between">
            <CardTitle className="text-[8px] md:text-sm lg:text-base font-medium text-gray-600">Top Vendors</CardTitle>
            <Store className="h-3 w-3 md:h-4 md:w-4 text-emerald-500" />
          </CardHeader>
          <CardContent className="p-1 md:p-3 lg:p-4 flex-1 flex flex-col justify-center">
            <div className="space-y-1 md:space-y-3 lg:space-y-4">
              {dashboardStats.topVendors?.length > 0 ? dashboardStats.topVendors.map((vendor, idx) => {
                const ranks = [
                  { bg: "bg-emerald-100", text: "text-emerald-700" },
                  { bg: "bg-gray-100", text: "text-gray-700" },
                  { bg: "bg-orange-100", text: "text-orange-700" }
                ];
                const rank = ranks[idx] || ranks[1];
                return (
                  <div key={vendor.id} className="flex items-center gap-1 md:gap-2 border-b pb-1 md:pb-2">
                    <div className={`h-4 w-4 md:h-6 md:w-6 rounded ${rank.bg} flex items-center justify-center text-[7px] md:text-xs font-bold ${rank.text}`}>{idx + 1}</div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[7px] md:text-xs lg:text-sm font-medium leading-none truncate">{vendor.name}</p>
                      <p className="text-[6px] md:text-[10px] text-muted-foreground mt-0.5">{vendor.orders} orders</p>
                    </div>
                    <p className="text-[7px] md:text-xs lg:text-sm font-bold text-emerald-600">{formatNaira(vendor.revenue)}</p>
                  </div>
                );
              }) : (
                <p className="text-[7px] md:text-xs text-muted-foreground">No vendor orders yet.</p>
              )}
            </div>
            <div className="mt-1 md:mt-2 lg:mt-3">
              <Link href="/vendors">
                <Button variant="ghost" className="w-full h-5 md:h-8 text-[7px] md:text-xs">View All Vendors</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Modals */}
      <BoostRevenueModal isOpen={isBoostModalOpen} onClose={() => setIsBoostModalOpen(false)} />
    </div>
  );
};

export default DashboardHero;