import React, { useState, useEffect } from 'react';
import AdminLayout from '../../components/admin/AdminLayout';
import withAdminAuth from '@/lib/withAdminAuth';
import { formatNaira } from '@/utils/format';
import { TrendingUp } from 'lucide-react';
import axiosInstance from '@/utils/axiosInstance';
import InlineAlert from '@/components/common/InlineAlert';
import { useSelector } from 'react-redux';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';

const BoostsPage = () => {
  const { adminToken } = useSelector((state) => state.admin);
  const [boosts, setBoosts] = useState([]);
  const [alert, setAlert] = useState(null);

  const fetchBoosts = async () => {
    try {
      const { data } = await axiosInstance.get(`/api/boosts`);
      setBoosts(data.boosts);
    } catch (error) {
      setAlert({ type: 'error', message: 'Failed to fetch boosts' });
    }
  };

  useEffect(() => {
    fetchBoosts();
  }, []);

  const handleCancelBoost = async (boostId) => {
    if (!window.confirm("Are you sure you want to cancel this active boost? The vendor will immediately lose ranking benefits.")) return;
    try {
      await axiosInstance.post(`/api/boosts/${boostId}/cancel`, {});
      setAlert({ type: 'success', message: "Boost cancelled successfully!" });
      fetchBoosts();
    } catch (error) {
      setAlert({ type: 'error', message: 'Failed to cancel boost' });
    }
  };

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto p-0.5 space-y-0.5 md:p-4 lg:p-6 md:space-y-3 lg:space-y-4">
        {/* Header */}
        <div className="flex items-center gap-1 p-1 bg-white rounded border border-gray-100 shadow-sm md:gap-2 md:p-3 lg:p-4">
          <TrendingUp className="h-4 w-4 text-primary md:h-5 md:w-5 lg:h-6 lg:w-6" />
          <h1 className="text-[9px] font-bold tracking-tight md:text-base lg:text-xl">Active Product Boosts</h1>
        </div>

        <InlineAlert type={alert?.type} message={alert?.message} onClose={() => setAlert(null)} />

        {/* ─── Mobile card view (hidden on md+) ─── */}
        <div className="block md:hidden space-y-1">
          {boosts.length === 0 ? (
            <div className="text-center py-4 text-[8px] text-gray-400">No boosts found.</div>
          ) : (
            boosts.map((boost) => (
              <div key={boost._id} className="bg-white rounded border border-gray-100 shadow-sm p-1.5 space-y-1">
                <div className="flex justify-between items-start">
                  <div>
                    <div className="text-[8px] font-medium text-gray-900">{boost.vendorId?.storeName || boost.vendorId?.name}</div>
                    <div className="text-[7px] text-gray-500">Product: {boost.productId?.name}</div>
                  </div>
                  <Badge
                    variant={boost.status === 'active' ? 'default' : boost.status === 'cancelled' ? 'destructive' : 'secondary'}
                    className={`text-[6px] px-1 py-0 ${boost.status === 'active' ? 'bg-green-500 hover:bg-green-600' : 'capitalize'}`}
                  >
                    {boost.status}
                  </Badge>
                </div>
                <div className="grid grid-cols-2 gap-0.5 text-[7px] text-gray-600">
                  <span>Tier: <span className="font-medium capitalize">{boost.tier}</span></span>
                  <span>Paid: {boost.paidWith === 'promo_credit' ? 'Promo' : 'Paystack'}</span>
                  <span>Price: {formatNaira(boost.pricePaid || 0)}</span>
                  <span>Expires: {new Date(boost.expiresAt).toLocaleDateString()}</span>
                </div>
                <div className="flex justify-end pt-0.5">
                  {boost.status === 'active' && new Date(boost.expiresAt) > new Date() && (
                    <Button
                      size="sm"
                      variant="destructive"
                      className="h-5 text-[7px] px-1.5 rounded"
                      onClick={() => handleCancelBoost(boost._id)}
                    >
                      Cancel
                    </Button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* ─── Desktop table (hidden on mobile) ─── */}
        <div className="hidden md:block overflow-x-auto bg-white rounded border border-gray-100 shadow-sm">
          <Table className="min-w-[600px] md:min-w-[900px] lg:min-w-[1100px]">
            <TableHeader>
              <TableRow>
                <TableHead className="text-[7px] font-medium text-gray-500 px-1.5 py-1 md:text-xs md:px-3 md:py-2">Vendor</TableHead>
                <TableHead className="text-[7px] font-medium text-gray-500 px-1.5 py-1 md:text-xs md:px-3 md:py-2">Product</TableHead>
                <TableHead className="text-[7px] font-medium text-gray-500 px-1.5 py-1 md:text-xs md:px-3 md:py-2">Tier</TableHead>
                <TableHead className="text-[7px] font-medium text-gray-500 px-1.5 py-1 md:text-xs md:px-3 md:py-2">Paid With</TableHead>
                <TableHead className="text-[7px] font-medium text-gray-500 px-1.5 py-1 md:text-xs md:px-3 md:py-2">Price</TableHead>
                <TableHead className="text-[7px] font-medium text-gray-500 px-1.5 py-1 md:text-xs md:px-3 md:py-2">Status</TableHead>
                <TableHead className="text-[7px] font-medium text-gray-500 px-1.5 py-1 md:text-xs md:px-3 md:py-2">Expires</TableHead>
                <TableHead className="text-[7px] font-medium text-gray-500 px-1.5 py-1 md:text-xs md:px-3 md:py-2 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {boosts.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center h-12 text-[8px] text-muted-foreground px-1.5 py-1 md:text-sm md:h-16 md:px-3">
                    No boosts found.
                  </TableCell>
                </TableRow>
              ) : (
                boosts.map((boost) => (
                  <TableRow key={boost._id} className="hover:bg-gray-50/50">
                    <TableCell className="text-[8px] font-medium px-1.5 py-1 truncate max-w-[80px] md:text-sm md:px-3 md:py-2 md:max-w-[140px]">
                      {boost.vendorId?.storeName || boost.vendorId?.name}
                    </TableCell>
                    <TableCell className="text-[8px] px-1.5 py-1 truncate max-w-[80px] md:text-sm md:px-3 md:py-2 md:max-w-[140px]">
                      {boost.productId?.name}
                    </TableCell>
                    <TableCell className="text-[8px] capitalize px-1.5 py-1 md:text-sm md:px-3 md:py-2">
                      {boost.tier}
                    </TableCell>
                    <TableCell className="px-1.5 py-1 md:px-3 md:py-2">
                      {boost.paidWith === 'promo_credit' ? (
                        <Badge variant="default" className="text-[6px] px-1 py-0 md:text-xs md:px-2 md:py-0.5">Promo</Badge>
                      ) : (
                        <Badge variant="secondary" className="text-[6px] px-1 py-0 bg-green-100 text-green-800 md:text-xs md:px-2 md:py-0.5">Paystack</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-[8px] px-1.5 py-1 md:text-sm md:px-3 md:py-2">{formatNaira(boost.pricePaid || 0)}</TableCell>
                    <TableCell className="px-1.5 py-1 md:px-3 md:py-2">
                      <Badge
                        variant={boost.status === 'active' ? 'default' : boost.status === 'cancelled' ? 'destructive' : 'secondary'}
                        className={`text-[6px] px-1 py-0 md:text-xs md:px-2 md:py-0.5 ${
                          boost.status === 'active' ? 'bg-green-500 hover:bg-green-600' : 'capitalize'
                        }`}
                      >
                        {boost.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-[7px] px-1.5 py-1 md:text-sm md:px-3 md:py-2">
                      {new Date(boost.expiresAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-right px-1.5 py-1 md:px-3 md:py-2">
                      {boost.status === 'active' && new Date(boost.expiresAt) > new Date() && (
                        <Button
                          size="sm"
                          variant="destructive"
                          className="h-5 text-[7px] px-1.5 rounded md:h-8 md:text-xs md:px-3"
                          onClick={() => handleCancelBoost(boost._id)}
                        >
                          Cancel
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </AdminLayout>
  );
};

export default withAdminAuth(BoostsPage);