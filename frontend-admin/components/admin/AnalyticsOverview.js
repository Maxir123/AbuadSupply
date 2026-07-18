import React from 'react';
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Download, TrendingUp, Users, ShoppingBag } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

// Mock Data
const salesData = [
  { name: 'Jan', sales: 4000, orders: 240 },
  { name: 'Feb', sales: 3000, orders: 139 },
  { name: 'Mar', sales: 5000, orders: 380 },
  { name: 'Apr', sales: 7000, orders: 490 },
  { name: 'May', sales: 6000, orders: 430 },
  { name: 'Jun', sales: 8500, orders: 600 },
];

const userGrowthData = [
  { name: 'Week 1', buyers: 150, vendors: 10, drivers: 5 },
  { name: 'Week 2', buyers: 230, vendors: 15, drivers: 8 },
  { name: 'Week 3', buyers: 340, vendors: 22, drivers: 12 },
  { name: 'Week 4', buyers: 480, vendors: 35, drivers: 18 },
];

const categoriesData = [
  { name: 'Food', value: 400 },
  { name: 'Electronics', value: 300 },
  { name: 'Fashion', value: 300 },
  { name: 'Services', value: 200 },
];

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];

const formatNaira = (amount) => {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 0,
  }).format(amount * 100); // just to make mock data look realistic (e.g. 4000 * 100 = 400,000)
};

const AnalyticsOverview = () => {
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
        <Button variant="outline" size="sm" className="h-9 gap-2">
          <Download className="w-4 h-4" /> Export Data
        </Button>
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
              {categoriesData.map((category, index) => (
                <div key={category.name} className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }}></div>
                  <span className="text-xs text-gray-600 font-medium">{category.name}</span>
                </div>
              ))}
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
