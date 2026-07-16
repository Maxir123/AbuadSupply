import React, { useEffect, useState } from 'react';
import axiosInstance from '@/utils/axiosInstance';
import { toast } from 'react-toastify';
import { FiBarChart2, FiDollarSign, FiShoppingBag, FiPackage } from 'react-icons/fi';
import DashboardHeader from "@/components/vendor/layout/DashboardHeader";
import DashboardSideBar from "@/components/vendor/layout/DashboardSideBar";
import withVendorAuth from "@/lib/withVendorAuth";
import Head from 'next/head';

const API_URL = process.env.NEXT_PUBLIC_SERVER_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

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
      <div className="flex items-center justify-center h-full min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 sm:h-12 sm:w-12 border-t-2 border-b-2 border-blue-500" />
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="p-3 sm:p-4 md:p-8 max-w-6xl mx-auto w-full">
      {/* ── Header – compact ── */}
      <div className="mb-4 sm:mb-6 md:mb-8">
        <h1 className="text-lg sm:text-xl md:text-2xl font-bold text-gray-900 flex items-center gap-2">
          <FiBarChart2 className="text-blue-600 text-base sm:text-xl" /> Analytics Dashboard
        </h1>
        <p className="text-gray-500 text-xs sm:text-sm mt-0.5">Track your store&apos;s performance and sales</p>
      </div>

      {/* ── Stat Cards – responsive grid ── */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-6 mb-4 sm:mb-6 md:mb-8">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-3 sm:p-5 flex items-center gap-3">
          <div className="bg-green-100 text-green-600 p-2 rounded-lg"><FiDollarSign className="text-sm sm:text-xl" /></div>
          <div>
            <p className="text-[10px] sm:text-sm text-gray-500 font-medium">Revenue</p>
            <p className="text-base sm:text-xl md:text-2xl font-bold text-gray-900">{formatNaira(data.totalRevenue)}</p>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-3 sm:p-5 flex items-center gap-3">
          <div className="bg-blue-100 text-blue-600 p-2 rounded-lg"><FiShoppingBag className="text-sm sm:text-xl" /></div>
          <div>
            <p className="text-[10px] sm:text-sm text-gray-500 font-medium">Orders</p>
            <p className="text-base sm:text-xl md:text-2xl font-bold text-gray-900">{data.totalOrders}</p>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-3 sm:p-5 flex items-center gap-3">
          <div className="bg-purple-100 text-purple-600 p-2 rounded-lg"><FiPackage className="text-sm sm:text-xl" /></div>
          <div>
            <p className="text-[10px] sm:text-sm text-gray-500 font-medium">Products</p>
            <p className="text-base sm:text-xl md:text-2xl font-bold text-gray-900">{data.totalProducts}</p>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-3 sm:p-5 flex items-center gap-3">
          <div className="bg-orange-100 text-orange-600 p-2 rounded-lg"><FiBarChart2 className="text-sm sm:text-xl" /></div>
          <div>
            <p className="text-[10px] sm:text-sm text-gray-500 font-medium">Avg Order</p>
            <p className="text-base sm:text-xl md:text-2xl font-bold text-gray-900">{formatNaira(data.avgOrderValue)}</p>
          </div>
        </div>
      </div>

      {/* ── Top Products Table – horizontally scrollable ── */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-gray-100">
          <h2 className="font-bold text-gray-800 text-sm sm:text-base">Top Performing Products</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[500px]">
            <thead>
              <tr className="bg-gray-50 text-gray-500 text-[10px] sm:text-xs uppercase tracking-wider">
                <th className="px-3 sm:px-6 py-2 sm:py-3 font-medium">Product</th>
                <th className="px-3 sm:px-6 py-2 sm:py-3 font-medium text-right">Units Sold</th>
                <th className="px-3 sm:px-6 py-2 sm:py-3 font-medium text-right">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.topProducts?.length > 0 ? data.topProducts.map((item, idx) => (
                <tr key={idx} className="hover:bg-gray-50 transition-colors">
                  <td className="px-3 sm:px-6 py-2 sm:py-4 text-[10px] sm:text-sm font-medium text-gray-900 truncate max-w-[120px] sm:max-w-none">
                    {item.productName || 'Unknown Product'}
                  </td>
                  <td className="px-3 sm:px-6 py-2 sm:py-4 text-[10px] sm:text-sm text-gray-600 text-right">{item.quantity} units</td>
                  <td className="px-3 sm:px-6 py-2 sm:py-4 text-[10px] sm:text-sm text-gray-900 font-medium text-right">{formatNaira(item.revenue)}</td>
                </tr>
              )) : (
                <tr>
                  <td colSpan="3" className="px-3 sm:px-6 py-6 sm:py-8 text-center text-gray-500 text-xs sm:text-sm">No sales data available yet</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const VendorAnalytics = () => {
  return (
     <div className="flex flex-col h-screen bg-gray-50">
      <Head>
        <title>Analytics | Vendor Dashboard</title>
      </Head>
      <div className="flex-shrink-0">
        <DashboardHeader active={11} />
        </div>
      <div className="flex flex-1 min-h-0 overflow-hidden">

        {/* Sidebar – hidden on mobile, visible on md+ */}
        <div className="hidden md:flex flex-shrink-0">
          <DashboardSideBar active={11} />
        </div>
         <div className="flex-1 overflow-y-auto overflow-x-hidden">
          <div className="px-3 sm:px-4 py-4 sm:py-6 md:py-8">

          <AnalyticsContent />
       </div>
        </div>
      </div>
    </div>
  );
};

export default withVendorAuth(VendorAnalytics);