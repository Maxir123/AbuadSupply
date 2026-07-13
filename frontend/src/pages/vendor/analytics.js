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
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500" />
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto w-full">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <FiBarChart2 className="text-blue-600" /> Analytics Dashboard
        </h1>
        <p className="text-gray-500 text-sm mt-1">Track your store&apos;s performance and sales</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex items-center gap-4">
          <div className="bg-green-100 text-green-600 p-3 rounded-lg"><FiDollarSign className="text-xl" /></div>
          <div>
            <p className="text-sm text-gray-500 font-medium">Total Revenue</p>
            <p className="text-2xl font-bold text-gray-900">{formatNaira(data.totalRevenue)}</p>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex items-center gap-4">
          <div className="bg-blue-100 text-blue-600 p-3 rounded-lg"><FiShoppingBag className="text-xl" /></div>
          <div>
            <p className="text-sm text-gray-500 font-medium">Total Orders</p>
            <p className="text-2xl font-bold text-gray-900">{data.totalOrders}</p>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex items-center gap-4">
          <div className="bg-purple-100 text-purple-600 p-3 rounded-lg"><FiPackage className="text-xl" /></div>
          <div>
            <p className="text-sm text-gray-500 font-medium">Total Products</p>
            <p className="text-2xl font-bold text-gray-900">{data.totalProducts}</p>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex items-center gap-4">
          <div className="bg-orange-100 text-orange-600 p-3 rounded-lg"><FiBarChart2 className="text-xl" /></div>
          <div>
            <p className="text-sm text-gray-500 font-medium">Avg Order Value</p>
            <p className="text-2xl font-bold text-gray-900">{formatNaira(data.avgOrderValue)}</p>
          </div>
        </div>
      </div>

      {/* Top Products Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="font-bold text-gray-800">Top Performing Products</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider">
                <th className="px-6 py-3 font-medium">Product</th>
                <th className="px-6 py-3 font-medium text-right">Units Sold</th>
                <th className="px-6 py-3 font-medium text-right">Revenue generated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.topProducts?.length > 0 ? data.topProducts.map((item, idx) => (
                <tr key={idx} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{item.productName || 'Unknown Product'}</td>
                  <td className="px-6 py-4 text-sm text-gray-600 text-right">{item.quantity} units</td>
                  <td className="px-6 py-4 text-sm text-gray-900 font-medium text-right">{formatNaira(item.revenue)}</td>
                </tr>
              )) : (
                <tr>
                  <td colSpan="3" className="px-6 py-8 text-center text-gray-500 text-sm">No sales data available yet</td>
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
    <div className="flex flex-col h-screen">
      <Head>
        <title>Analytics | Vendor Dashboard</title>
      </Head>
      <DashboardHeader active={11} />
      <div className="flex flex-1 overflow-hidden bg-gray-100">
        <div className="hidden 800px:block">
          {/* We'll set active to a high number or add a new one in DashboardSideBar later */}
          <DashboardSideBar active={11} /> 
        </div>
        <div className="flex-1 overflow-y-auto">
          <AnalyticsContent />
        </div>
      </div>
    </div>
  );
};

export default withVendorAuth(VendorAnalytics);
