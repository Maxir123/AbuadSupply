import React, { useEffect } from "react";
import Link from "next/link";
import { useDispatch, useSelector } from "react-redux";
import { fetchAdminDashboardStats, fetchWeeklyTrends } from "@/redux/adminSlice";
import Loader from "./Loader";
import WeeklyTrendsChart from "../charts/WeeklyTrendsChart";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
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
      <div className="grid gap-0.5 md:gap-3 lg:gap-4 grid-cols-2 sm:grid-cols-4">
        {revenueStats.map((stat, idx) => (
          <Card key={idx} className="border shadow-sm">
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
    </div>
  );
};

export default DashboardHero;