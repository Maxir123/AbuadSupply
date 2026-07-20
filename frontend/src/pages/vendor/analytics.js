import React, { useEffect, useState } from 'react';
import axiosInstance from '@/utils/axiosInstance';
import { toast } from 'react-toastify';
import { FiBarChart2, FiDollarSign, FiShoppingBag, FiPackage } from 'react-icons/fi';
import DashboardHeader from "@/components/vendor/layout/DashboardHeader";
import DashboardSideBar from "@/components/vendor/layout/DashboardSideBar";
import withVendorAuth from "@/lib/withVendorAuth";
import Head from 'next/head';

const formatNaira = (amount) =>
  new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', minimumFractionDigits: 2 }).format(Number(amount || 0));

const AnalyticsContent = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        setLoading(true);
        const res = await axiosInstance.get(`/api/vendors/dashboard/analytics`);
        setData(res.data.data);
      } catch (error) {
        toast.error('Failed to load analytics');
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full min-h-[200px]">
        <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-blue-500" />
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="w-full max-w-7xl mx-auto px-3 sm:px-4 py-3 sm:py-5">
      {/* ── Header ── */}
      <div className="mb-3 sm:mb-5">
        <h1 className="text-base sm:text-xl font-bold text-gray-800 flex items-center gap-1.5">
          <FiBarChart2 className="text-blue-500 text-base sm:text-lg" /> 
          Analytics
        </h1>
        <p className="text-[10px] sm:text-xs text-gray-400 mt-0.5">Store performance snapshot</p>
      </div>

      {/* ── Stat Cards ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 mb-4 sm:mb-6">
        {[
          { label: 'Revenue', value: formatNaira(data.totalRevenue), icon: FiDollarSign, bg: 'bg-green-50', color: 'text-green-600' },
          { label: 'Orders', value: data.totalOrders, icon: FiShoppingBag, bg: 'bg-blue-50', color: 'text-blue-600' },
          { label: 'Products', value: data.totalProducts, icon: FiPackage, bg: 'bg-purple-50', color: 'text-purple-600' },
          { label: 'Avg Order', value: formatNaira(data.avgOrderValue), icon: FiBarChart2, bg: 'bg-orange-50', color: 'text-orange-600' },
        ].map((stat, idx) => (
          <div key={idx} className="bg-white rounded-xl border border-gray-100/80 p-2.5 sm:p-3 flex items-center gap-2 shadow-sm">
            <div className={`${stat.bg} ${stat.color} p-1.5 rounded-lg`}>
              <stat.icon className="text-xs sm:text-sm" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[8px] sm:text-[10px] text-gray-400 font-medium uppercase tracking-wider">{stat.label}</p>
              <p className="text-xs sm:text-sm md:text-base font-semibold text-gray-800 truncate">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ── Top Products – horizontal scrollable cards ── */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1.5">
            <FiPackage className="text-blue-400 text-xs" /> Top Products
          </h2>
          <span className="text-[8px] sm:text-[10px] text-gray-400">{data.topProducts?.length || 0} items</span>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-gray-200 scrollbar-track-transparent">
          {data.topProducts?.length > 0 ? (
            data.topProducts.map((item, idx) => (
              <div key={idx} className="flex-shrink-0 w-40 sm:w-52 bg-white rounded-xl border border-gray-100/80 p-3 shadow-sm hover:shadow-md transition-shadow">
                <p className="text-xs sm:text-sm font-medium text-gray-800 truncate">{item.productName || 'Unnamed'}</p>
                <div className="flex justify-between text-[10px] sm:text-xs text-gray-500 mt-1.5">
                  <span>{item.quantity} units</span>
                  <span className="font-semibold text-gray-700">{formatNaira(item.revenue)}</span>
                </div>
              </div>
            ))
          ) : (
            <div className="text-xs text-gray-400 py-4 w-full text-center">No sales data available</div>
          )}
        </div>
      </div>
    </div>
  );
};

const VendorAnalytics = () => {
  return (
    <div className="flex flex-col h-screen bg-gradient-to-br from-gray-50 to-gray-100/50">
      <Head>
        <title>Analytics | Vendor Dashboard</title>
      </Head>

      <DashboardHeader active={11} />

      <div className="flex flex-1 min-h-0 overflow-hidden">
        <div className="hidden md:flex flex-shrink-0">
          <DashboardSideBar active={11} />
        </div>

        <div className="flex-1 overflow-y-auto overflow-x-hidden">
          <AnalyticsContent />
        </div>
      </div>
    </div>
  );
};

export default withVendorAuth(VendorAnalytics);