import React, { useState, useEffect } from 'react';
import AdminLayout from '../../components/admin/AdminLayout';
import { TrendingUp } from 'lucide-react';
import axios from 'axios';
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
      const config = { headers: { Authorization: `Bearer ${adminToken}` } };
      const { data } = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/boosts`, config);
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
      const config = { headers: { Authorization: `Bearer ${adminToken}` } };
      await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/api/boosts/${boostId}/cancel`, {}, config);
      toast.success("Boost cancelled successfully!");
      fetchBoosts();
    } catch (error) {
      toast.error('Failed to cancel boost');
    }
  };

  return (
    <AdminLayout>
      <div className="p-6 space-y-6">
        <div className="flex items-center space-x-2">
          <TrendingUp className="h-8 w-8 text-primary" />
          <h1 className="text-3xl font-bold tracking-tight">Active Product Boosts</h1>
        </div>
        
        <Card>
          <CardContent className="p-0">
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Vendor</TableHead>
                    <TableHead>Product</TableHead>
                    <TableHead>Tier</TableHead>
                    <TableHead>Paid With</TableHead>
                    <TableHead>Price Paid</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Expires At</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {boosts.map(boost => (
                    <TableRow key={boost._id}>
                      <TableCell className="font-medium">{boost.vendorId?.storeName || boost.vendorId?.name}</TableCell>
                      <TableCell>{boost.productId?.name}</TableCell>
                      <TableCell className="capitalize">{boost.tier}</TableCell>
                      <TableCell>
                        {boost.paidWith === 'promo_credit' 
                          ? <Badge variant="default">Promo Credit</Badge> 
                          : <Badge variant="secondary" className="bg-green-100 text-green-800 hover:bg-green-100 dark:bg-green-900 dark:text-green-300">Paystack</Badge>}
                      </TableCell>
                      <TableCell>₦{boost.pricePaid?.toLocaleString()}</TableCell>
                      <TableCell>
                        <Badge 
                          variant={boost.status === 'active' ? 'default' : boost.status === 'cancelled' ? 'destructive' : 'secondary'}
                          className={boost.status === 'active' ? 'bg-green-500 hover:bg-green-600 dark:bg-green-600 dark:hover:bg-green-700' : 'capitalize'}
                        >
                          {boost.status}
                        </Badge>
                      </TableCell>
                      <TableCell>{new Date(boost.expiresAt).toLocaleDateString()}</TableCell>
                      <TableCell className="text-right">
                        {boost.status === 'active' && new Date(boost.expiresAt) > new Date() && (
                          <Button size="sm" variant="destructive" onClick={() => handleCancelBoost(boost._id)}>
                            Cancel Boost
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                  {boosts.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center h-24 text-muted-foreground">
                        No boosts found.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
};

export default BoostsPage;
