import React, { useEffect, useState } from 'react';
import axiosInstance from '@/utils/axiosInstance';
import { toast } from 'react-toastify';
import { FiBarChart2, FiDollarSign, FiShoppingBag, FiPackage, FiTrendingUp, FiTrendingDown, FiClock, FiUsers, FiAlertCircle } from 'react-icons/fi';
import DashboardHeader from "@/components/vendor/layout/DashboardHeader";
import DashboardSideBar from "@/components/vendor/layout/DashboardSideBar";
import withVendorAuth from "@/lib/withVendorAuth";
import Head from 'next/head';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const formatNaira = (amount) =>
  new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', minimumFractionDigits: 0 }).format(Number(amount || 0));

const TimeFilter = ({ active, onChange }) => {
  const options = [
    { id: 'today', label: 'Today' },
    { id: 'week', label: 'This Week' },
    { id: 'month', label: 'This Month' },
    { id: 'all', label: 'All Time' },
  ];

  return (
    <div className="flex overflow-x-auto overscroll-x-contain scrollbar-none gap-1.5 pb-1 sm:pb-2 w-full sm:w-auto">
      <div className="flex bg-gray-100/80 p-1 rounded-lg sm:rounded-xl border border-gray-200/60 w-full sm:w-auto justify-between sm:justify-start">
        {options.map(opt => (
          <button
            key={opt.id}
            onClick={() => onChange(opt.id)}
            className={`flex-1 sm:flex-none px-2.5 sm:px-4 py-1 sm:py-1.5 text-[11px] sm:text-sm font-medium rounded-md sm:rounded-lg whitespace-nowrap transition-all ${
              active === opt.id 
                ? 'bg-white text-gray-900 shadow-sm border border-gray-200/50 font-semibold' 
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
};

const ChangePill = ({ change }) => {
  if (change === undefined || change === null) return null;
  const isPositive = change > 0;
  const isZero = change === 0;
  
  if (isZero) return <span className="text-[9px] sm:text-[10px] text-gray-400 font-medium bg-gray-100 px-2 md:px-1.5 py-0.5 rounded-full">-</span>;

  return (
    <span className={`flex items-center gap-0.5 text-[9px] sm:text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
      isPositive ? 'bg-green-100/80 text-green-700' : 'bg-red-100/80 text-red-700'
    }`}>
      {isPositive ? <FiTrendingUp className="text-[10px]" /> : <FiTrendingDown className="text-[10px]" />}
      {Math.abs(change).toFixed(1)}%
    </span>
  );
};

const AnalyticsContent = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('month');

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        setLoading(true);
        const res = await axiosInstance.get(`/api/vendors/dashboard/analytics?timeRange=${timeRange}`);
        setData(res.data.data);
      } catch (error) {
        toast.error('Failed to load analytics');
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, [timeRange]);

  return (
    <div className="w-full max-w-7xl mx-auto px-2.5 sm:px-6 py-4 sm:py-6 space-y-4 sm:space-y-6">
      {/* ── Header & Filters ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div>
          <h1 className="text-lg sm:text-2xl font-bold text-gray-800 flex items-center gap-2">
            <FiBarChart2 className="text-blue-500 text-xl sm:text-2xl" /> 
            Analytics Overview
          </h1>
          <p className="text-[11px] sm:text-sm text-gray-500 mt-0.5 sm:mt-1">Track your store&apos;s performance and growth</p>
        </div>
        <TimeFilter active={timeRange} onChange={setTimeRange} />
      </div>

      {loading && !data ? (
        <div className="flex items-center justify-center h-48 sm:h-64">
          <div className="animate-spin rounded-full h-7 w-7 sm:h-8 sm:w-8 border-t-2 border-b-2 border-blue-500" />
        </div>
      ) : data ? (
        <>
          {/* ── KPI Stat Cards ── */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
            {[
              { label: 'Gross Sales', value: formatNaira(data.totalRevenue), icon: FiDollarSign, bg: 'bg-green-50', color: 'text-green-600', change: data.revenueChange },
              { label: 'Total Orders', value: data.totalOrders, icon: FiShoppingBag, bg: 'bg-blue-50', color: 'text-blue-600', change: data.ordersChange },
              { label: 'Products Sold', value: data.totalProducts, icon: FiPackage, bg: 'bg-purple-50', color: 'text-purple-600', change: data.productsChange },
              { label: 'Avg Order Value', value: formatNaira(data.avgOrderValue), icon: FiBarChart2, bg: 'bg-orange-50', color: 'text-orange-600', change: data.avgOrderChange },
            ].map((stat, idx) => (
              <div key={idx} className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 p-3 sm:p-5 flex flex-col justify-between shadow-sm hover:shadow-md transition-all duration-200">
                <div className="flex items-start justify-between mb-2 sm:mb-4">
                  <div className={`${stat.bg} ${stat.color} p-1.5 sm:p-2.5 rounded-lg sm:rounded-xl`}>
                    <stat.icon className="text-base sm:text-lg" />
                  </div>
                  {timeRange !== 'all' && <ChangePill change={stat.change} />}
                </div>
                <div>
                  <p className="text-[11px] sm:text-sm text-gray-500 font-medium mb-0.5 sm:mb-1 truncate">{stat.label}</p>
                  <p className="text-sm sm:text-2xl font-bold text-gray-900 truncate">{stat.value}</p>
                </div>
              </div>
            ))}
          </div>

          {/* ── Main Layout Grid ── */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
            
            {/* Left Column: Chart & Customer Insights */}
            <div className="lg:col-span-2 space-y-4 sm:space-y-6">
              
              {/* Chart */}
              <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 p-3.5 sm:p-5 shadow-sm">
                <div className="flex items-center justify-between mb-3 sm:mb-6">
                  <h2 className="text-sm md:text-xs sm:text-base font-bold text-gray-800">Revenue & Orders Trend</h2>
                </div>
                <div className="h-44 sm:h-72 w-full">
                  {data.chartData?.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                      <AreaChart data={data.chartData} margin={{ top: 5, right: 5, left: -15, bottom: 0 }}>
                        <defs>
                          <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                        <XAxis dataKey="date" tick={{fontSize: 9}} tickLine={false} axisLine={false} tickMargin={6} minTickGap={20} />
                        <YAxis yAxisId="left" tickFormatter={(v) => `₦${v/1000}k`} tick={{fontSize: 9}} tickLine={false} axisLine={false} tickMargin={4} />
                        <Tooltip 
                          contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', fontSize: '12px', padding: '8px 12px' }}
                          formatter={(value, name) => [name === 'revenue' ? formatNaira(value) : value, name === 'revenue' ? 'Revenue' : 'Orders']}
                          labelStyle={{ color: '#6b7280', marginBottom: '2px', fontWeight: 'bold' }}
                        />
                        <Area yAxisId="left" type="monotone" dataKey="revenue" stroke="#3b82f6" strokeWidth={2.5} fillOpacity={1} fill="url(#colorRev)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-400 text-sm md:text-xs sm:text-sm">
                      No trend data for this period
                    </div>
                  )}
                </div>
              </div>

              {/* Customer Insights Row */}
              <div className="grid grid-cols-2 gap-2 sm:gap-4">
                <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 p-3 sm:p-5 shadow-sm flex items-center gap-2.5 sm:gap-4">
                  <div className="bg-purple-50 text-purple-600 p-2 sm:p-3 rounded-lg sm:rounded-xl"><FiUsers className="text-base sm:text-xl" /></div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] sm:text-xs text-gray-500 font-medium truncate">Total Customers</p>
                    <p className="text-base sm:text-xl font-bold text-gray-900">{data.customerInsights?.totalCustomers || 0}</p>
                  </div>
                </div>
                <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 p-3 sm:p-5 shadow-sm flex flex-col justify-center">
                  <p className="text-[10px] sm:text-xs text-gray-500 font-medium mb-1 flex justify-between items-center">
                    <span className="truncate pr-1">Returning Rate</span>
                    <span className="font-bold text-blue-600 text-sm md:text-xs sm:text-sm">{Number(data.customerInsights?.returningRatio || 0).toFixed(1)}%</span>
                  </p>
                  <div className="w-full bg-gray-100 rounded-full h-1.5 sm:h-2 mt-1 sm:mt-2">
                    <div className="bg-blue-500 h-1.5 sm:h-2 rounded-full" style={{ width: `${Math.min(100, data.customerInsights?.returningRatio || 0)}%` }}></div>
                  </div>
                </div>
              </div>

            </div>

            {/* Right Column: Feeds & Alerts */}
            <div className="space-y-4 sm:space-y-6">
              
              {/* Recent Orders */}
              <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 p-3.5 sm:p-5 shadow-sm flex flex-col">
                <div className="flex items-center justify-between mb-3 sm:mb-4">
                  <h2 className="text-sm md:text-xs sm:text-sm font-bold text-gray-800 flex items-center gap-1.5 sm:gap-2">
                    <FiClock className="text-gray-400" /> Recent Orders
                  </h2>
                </div>
                <div className="flex-1 min-h-0 overscroll-contain overflow-y-auto pr-1 space-y-3 sm:space-y-4 max-h-[250px] lg:max-h-none" style={{ WebkitOverflowScrolling: 'touch' }}>
                  {data.recentOrders?.length > 0 ? (
                    data.recentOrders.map((order) => (
                      <div key={order._id} className="flex items-center justify-between border-b border-gray-50 pb-2.5 sm:pb-3 last:border-0 last:pb-0">
                        <div className="min-w-0 pr-2">
                          <p className="text-sm md:text-xs sm:text-sm font-semibold text-gray-800 truncate">{order.buyerName}</p>
                          <p className="text-[9px] sm:text-[10px] text-gray-400 mt-0.5 truncate">{new Date(order.createdAt).toLocaleDateString()} • #{order.orderNumber || order._id.substring(0,8)}</p>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <p className="text-sm md:text-xs sm:text-sm font-bold text-gray-900">{formatNaira(order.amount)}</p>
                          <span className="text-[8px] sm:text-[9px] px-2 md:px-1.5 sm:px-2 py-0.5 rounded font-medium uppercase tracking-wider bg-gray-100 text-gray-600 mt-0.5 inline-block">
                            {order.status?.replace(/_/g, ' ')}
                          </span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-sm md:text-xs text-gray-400 py-4 text-center">No recent orders found.</div>
                  )}
                </div>
              </div>

              {/* Low Stock Alerts */}
              <div className="bg-white rounded-xl sm:rounded-2xl border border-red-100 p-3.5 sm:p-5 shadow-sm flex flex-col">
                <div className="flex items-center justify-between mb-3 sm:mb-4">
                  <h2 className="text-sm md:text-xs sm:text-sm font-bold text-gray-800 flex items-center gap-1.5 sm:gap-2">
                    <FiAlertCircle className="text-red-500" /> Low Stock Alerts
                  </h2>
                </div>
                <div className="space-y-2 sm:space-y-3">
                  {data.lowStockAlerts?.length > 0 ? (
                    data.lowStockAlerts.map(item => (
                      <div key={item._id} className="flex justify-between items-center bg-red-50/50 p-2 sm:p-2.5 rounded-lg border border-red-50">
                        <p className="text-[11px] sm:text-xs font-medium text-gray-700 truncate pr-2">{item.name}</p>
                        <span className="text-[9px] sm:text-[10px] font-bold text-red-600 whitespace-nowrap bg-red-100 px-2 md:px-1.5 sm:px-2 py-0.5 sm:py-1 rounded">
                          {item.stock} left
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="text-[11px] sm:text-xs text-green-600 py-3 text-center font-medium bg-green-50 rounded-lg">
                      Inventory is looking healthy!
                    </div>
                  )}
                </div>
              </div>

            </div>
          </div>
        </>
      ) : null}
    </div>
  );
};

const VendorAnalytics = () => {
  return (
    <div className="flex flex-col h-dvh bg-gray-50/50">
      <Head>
        <title>Analytics | Vendor Dashboard</title>
      </Head>

      <DashboardHeader active={11} />

      <div className="flex flex-1 min-h-0 overflow-hidden">
        <div className="hidden md:flex flex-shrink-0 h-full border-r border-gray-200 bg-white z-10">          <DashboardSideBar active={11} />
        </div>

        <div className="flex-1 min-h-0 overscroll-contain overflow-y-auto overflow-x-hidden scrollbar-thin scrollbar-thumb-gray-200 pb-24 md:pb-8" style={{ WebkitOverflowScrolling: 'touch' }}>
          <AnalyticsContent />
        </div>
      </div>
    </div>
  );
};

export default withVendorAuth(VendorAnalytics);