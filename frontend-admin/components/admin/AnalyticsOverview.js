import React, { useState, useEffect } from 'react';
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Download, TrendingUp, Users, ShoppingBag } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import axiosInstance from "@/utils/axiosInstance";

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];

const formatNaira = (amount) => {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 0,
  }).format(amount);
};

const AnalyticsOverview = () => {
  const [salesData, setSalesData] = useState([]);
  const [categoriesData, setCategoriesData] = useState([]);
  const [userGrowthData, setUserGrowthData] = useState([]);
  const [totalCommissionProfit, setTotalCommissionProfit] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const { data } = await axiosInstance.get('/api/admin/analytics/overview');
        if (data.success) {
          setSalesData(data.data.salesData);
          setCategoriesData(data.data.categoriesData);
          setUserGrowthData(data.data.userGrowthData);
          setTotalCommissionProfit(data.data.totalCommissionProfit || 0);
        }
      } catch (error) {
        console.error("Error fetching analytics data:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  if (isLoading) {
    return (
      <div className="p-1 sm:p-2 md:p-3 lg:p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-3 rounded-xl border border-gray-100 shadow-sm">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-9 w-32" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <Skeleton className="col-span-1 md:col-span-2 h-[400px] w-full rounded-xl" />
          <Skeleton className="col-span-1 h-[400px] w-full rounded-xl" />
          <Skeleton className="col-span-1 md:col-span-3 h-[400px] w-full rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-1 sm:p-2 md:p-3 lg:p-4 space-y-4">
      {/* ── Header ── */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-3 rounded-xl border border-gray-100 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
            <TrendingUp className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-gray-800">Analytics & Reports</h1>
            <p className="text-xs text-muted-foreground">Platform performance metrics</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right hidden sm:block">
            <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Total Commission Profit</p>
            <p className="text-sm font-bold text-emerald-600">{formatNaira(totalCommissionProfit)}</p>
          </div>
          <Button variant="outline" size="sm" className="h-9 gap-2">
            <Download className="w-4 h-4" /> Export Data
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* ── Sales Overview ── */}
        <Card className="col-span-1 md:col-span-2 shadow-sm border-gray-100">
          <CardHeader>
            <CardTitle className="text-sm md:text-base flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-emerald-500" /> Sales & Revenue
            </CardTitle>
            <CardDescription>Monthly sales performance</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={salesData} margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#888' }} />
                  <YAxis yAxisId="left" axisLine={false} tickLine={false} tickFormatter={(value) => `₦${value/1000}k`} tick={{ fontSize: 12, fill: '#888' }} />
                  <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#888' }} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '8px', border: '1px solid #f0f0f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                    formatter={(value, name) => [name === 'sales' ? formatNaira(value) : value, name === 'sales' ? 'Revenue' : 'Orders']}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Line yAxisId="left" type="monotone" dataKey="sales" name="Revenue" stroke="#00C49F" strokeWidth={3} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
                  <Line yAxisId="right" type="monotone" dataKey="orders" name="Orders" stroke="#0088FE" strokeWidth={3} dot={{ r: 4, strokeWidth: 2 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* ── Top Categories ── */}
        <Card className="col-span-1 shadow-sm border-gray-100">
          <CardHeader>
            <CardTitle className="text-sm md:text-base">Top Categories</CardTitle>
            <CardDescription>Revenue by category</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center">
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoriesData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {categoriesData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-2 gap-4 w-full mt-4">
              {categoriesData.length > 0 ? categoriesData.map((category, index) => (
                <div key={category.name} className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }}></div>
                  <span className="text-xs text-gray-600 font-medium">{category.name}</span>
                </div>
              )) : (
                <div className="col-span-2 text-center text-xs text-muted-foreground py-2">No category data available</div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* ── User Growth ── */}
        <Card className="col-span-1 md:col-span-3 shadow-sm border-gray-100">
          <CardHeader>
            <CardTitle className="text-sm md:text-base flex items-center gap-2">
              <Users className="w-4 h-4 text-blue-500" /> Platform Growth
            </CardTitle>
            <CardDescription>New user registrations over time</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={userGrowthData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#888' }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#888' }} />
                  <Tooltip 
                    cursor={{ fill: '#f8fafc' }}
                    contentStyle={{ borderRadius: '8px', border: '1px solid #f0f0f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                  <Bar dataKey="buyers" name="New Buyers" stackId="a" fill="#0088FE" radius={[0, 0, 4, 4]} />
                  <Bar dataKey="vendors" name="New Vendors" stackId="a" fill="#00C49F" />
                  <Bar dataKey="drivers" name="New Drivers" stackId="a" fill="#FFBB28" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AnalyticsOverview;
