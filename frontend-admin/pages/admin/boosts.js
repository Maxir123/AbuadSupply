import React, { useState, useEffect } from 'react';
import AdminLayout from '../../components/admin/AdminLayout';
import { TrendingUp } from 'lucide-react';
import axiosInstance from '@/utils/axiosInstance';
import { toast } from 'react-toastify';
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

  const fetchBoosts = async () => {
    try {
      const { data } = await axiosInstance.get(`/api/boosts`);
      setBoosts(data.boosts);
    } catch (error) {
      toast.error('Failed to fetch boosts');
    }
  };

  useEffect(() => {
    fetchBoosts();
  }, []);

  const handleCancelBoost = async (boostId) => {
    if (!window.confirm("Are you sure you want to cancel this active boost? The vendor will immediately lose ranking benefits.")) return;
    try {
      await axiosInstance.post(`/api/boosts/${boostId}/cancel`, {});
      toast.success("Boost cancelled successfully!");
      fetchBoosts();
    } catch (error) {
      toast.error('Failed to cancel boost');
    }
  };

  return (
    <AdminLayout>
      <div className="p-0.5 sm:p-1 space-y-0.5">
        {/* Header – ultra compact */}
        <div className="flex items-center gap-1 p-1 bg-white rounded border border-gray-100 shadow-sm">
          <TrendingUp className="h-4 w-4 text-primary" />
          <h1 className="text-[9px] font-bold tracking-tight">Active Product Boosts</h1>
        </div>

        {/* Table wrapper with horizontal scroll */}
        <div className="overflow-x-auto bg-white rounded border border-gray-100 shadow-sm">
          <Table className="min-w-[600px]">
            <TableHeader>
              <TableRow>
                <TableHead className="text-[7px] font-medium text-gray-500 px-1.5 py-1">Vendor</TableHead>
                <TableHead className="text-[7px] font-medium text-gray-500 px-1.5 py-1">Product</TableHead>
                <TableHead className="text-[7px] font-medium text-gray-500 px-1.5 py-1">Tier</TableHead>
                <TableHead className="text-[7px] font-medium text-gray-500 px-1.5 py-1">Paid With</TableHead>
                <TableHead className="text-[7px] font-medium text-gray-500 px-1.5 py-1">Price</TableHead>
                <TableHead className="text-[7px] font-medium text-gray-500 px-1.5 py-1">Status</TableHead>
                <TableHead className="text-[7px] font-medium text-gray-500 px-1.5 py-1">Expires</TableHead>
                <TableHead className="text-[7px] font-medium text-gray-500 px-1.5 py-1 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {boosts.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center h-12 text-[8px] text-muted-foreground px-1.5 py-1">
                    No boosts found.
                  </TableCell>
                </TableRow>
              ) : (
                boosts.map((boost) => (
                  <TableRow key={boost._id} className="hover:bg-gray-50/50">
                    <TableCell className="text-[8px] font-medium px-1.5 py-1 truncate max-w-[80px]">
                      {boost.vendorId?.storeName || boost.vendorId?.name}
                    </TableCell>
                    <TableCell className="text-[8px] px-1.5 py-1 truncate max-w-[80px]">
                      {boost.productId?.name}
                    </TableCell>
                    <TableCell className="text-[8px] capitalize px-1.5 py-1">
                      {boost.tier}
                    </TableCell>
                    <TableCell className="px-1.5 py-1">
                      {boost.paidWith === 'promo_credit' ? (
                        <Badge variant="default" className="text-[6px] px-1 py-0">Promo</Badge>
                      ) : (
                        <Badge variant="secondary" className="text-[6px] px-1 py-0 bg-green-100 text-green-800">Paystack</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-[8px] px-1.5 py-1">₦{boost.pricePaid?.toLocaleString()}</TableCell>
                    <TableCell className="px-1.5 py-1">
                      <Badge
                        variant={boost.status === 'active' ? 'default' : boost.status === 'cancelled' ? 'destructive' : 'secondary'}
                        className={`text-[6px] px-1 py-0 ${boost.status === 'active' ? 'bg-green-500 hover:bg-green-600' : 'capitalize'}`}
                      >
                        {boost.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-[7px] px-1.5 py-1">
                      {new Date(boost.expiresAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-right px-1.5 py-1">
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

export default BoostsPage;