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
    minimumFractionDigits: 2,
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
      icon: <ShoppingCart className="h-4 w-4 text-emerald-500" />,
      desc: "Total orders placed today",
    },
    {
      title: "Processing",
      value: dashboardStats.pendingOrders || 0,
      icon: <PackageSearch className="h-4 w-4 text-amber-500" />,
      desc: "Orders waiting fulfillment",
    },
    {
      title: "Delivered",
      value: dashboardStats.deliveredOrders || 0,
      icon: <Truck className="h-4 w-4 text-blue-500" />,
      desc: "Successfully delivered",
    },
    {
      title: "Cancelled",
      value: dashboardStats.canceledOrders || 0,
      icon: <Ban className="h-4 w-4 text-destructive" />,
      desc: "Failed or cancelled",
    },
  ];

  const revenueStats = [
    {
      title: "Today's Revenue",
      value: formatNaira(dashboardStats.todaySales),
      icon: <CircleDollarSign className="h-4 w-4 text-muted-foreground" />,
      trend: dashboardStats.todaySalesTrend ? `${dashboardStats.todaySalesTrend}%` : null,
      trendUp: dashboardStats.todaySalesTrend > 0,
    },
    {
      title: "Yesterday",
      value: formatNaira(dashboardStats.yesterdaySales),
      icon: <CircleDollarSign className="h-4 w-4 text-muted-foreground" />,
      trend: null,
    },
    {
      title: "This Month",
      value: formatNaira(dashboardStats.thisMonthSales),
      icon: <Activity className="h-4 w-4 text-muted-foreground" />,
      trend: null,
    },
    {
      title: "All Time Revenue",
      value: formatNaira(dashboardStats.allTimeSales),
      icon: <TrendingUp className="h-4 w-4 text-muted-foreground" />,
      trend: null,
    },
  ];

  return (
    <div className="flex-1 space-y-4">
      <div className="flex items-center justify-between space-y-2">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Overview</h2>
          <p className="text-muted-foreground text-sm">
            Welcome back, {displayName}. Here&apos;s what&apos;s happening today.
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Link href="/admin/products">
            <Button className="gap-2">
              <Package className="h-4 w-4" />
              Manage Products
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {revenueStats.map((stat, idx) => (
          <Card key={idx}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {stat.title}
              </CardTitle>
              {stat.icon}
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              {stat.trend ? (
                <p className="text-xs text-muted-foreground mt-1">
                  <span className={stat.trendUp ? "text-emerald-500 font-medium" : "text-destructive font-medium"}>
                    {stat.trendUp ? "+" : ""}{stat.trend}
                  </span>{" "}
                  from yesterday
                </p>
              ) : (
                <p className="text-xs text-muted-foreground mt-1 opacity-0">Placeholder</p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4 border">
          <CardHeader>
            <CardTitle>Revenue Overview</CardTitle>
          </CardHeader>
          <CardContent className="pl-2">
            {!isLoading && weeklyTrends?.length > 0 ? (
              <WeeklyTrendsChart trends={weeklyTrends} />
            ) : (
              <div className="h-[350px] flex items-center justify-center text-muted-foreground">
                No recent data available.
              </div>
            )}
          </CardContent>
        </Card>
        <Card className="col-span-3 border">
          <CardHeader>
            <CardTitle>Order Fulfillment</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {orderStats.map((stat, idx) => (
              <div className="flex items-center" key={idx}>
                <div className="h-10 w-10 flex items-center justify-center rounded-full bg-muted">
                  {stat.icon}
                </div>
                <div className="ml-4 space-y-1">
                  <p className="text-sm font-medium leading-none">{stat.title}</p>
                  <p className="text-sm text-muted-foreground">{stat.desc}</p>
                </div>
                <div className="ml-auto font-medium text-lg">
                  {stat.value}
                </div>
              </div>
            ))}

            <div className="pt-4 border-t mt-4 flex items-center">
               <div className="h-10 w-10 flex items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Crown className="h-4 w-4" />
                </div>
                <div className="ml-4 space-y-1">
                  <p className="text-sm font-medium leading-none">Best Seller</p>
                  <p className="text-sm text-muted-foreground">Top product</p>
                </div>
                <div className="ml-auto font-medium text-sm text-right max-w-[120px] truncate">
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
