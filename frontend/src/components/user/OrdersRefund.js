import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useRouter } from 'next/router';
import Link from 'next/link';

// Icons
import { Loader2, ArrowRight, Receipt, Undo2 } from "lucide-react";

// Local imports
import { getUserAllOrders } from '@/redux/slices/orderSlice';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

// Format Nigerian Naira
const formatNaira = (amount) => {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 2,
  }).format(Number(amount) || 0);
};

// Status mapping configuration
const statusConfig = {
  refund_approved: { label: 'Refund Approved', variant: 'default', className: 'bg-green-50 text-green-700 hover:bg-green-100' },
  'Processing refund': { label: 'Processing Refund', variant: 'secondary', className: 'bg-amber-50 text-amber-700 hover:bg-amber-100' },
  refund_rejected: { label: 'Refund Rejected', variant: 'destructive', className: 'bg-rose-50 text-rose-700 hover:bg-rose-100' },
  refunded: { label: 'Refunded', variant: 'secondary', className: 'bg-slate-100 text-slate-700 hover:bg-slate-200' },
};

const OrdersRefund = () => {
  const router = useRouter();
  const dispatch = useDispatch();

  const { userInfo } = useSelector((state) => state.user);
  const { orders, isLoading, error } = useSelector((state) => state.orders);
  const [isClient, setIsClient] = useState(false);

  // Client-side hydration check & Auth redirect
  useEffect(() => {
    setIsClient(true);
    if (!userInfo || !userInfo.email) {
      router.push('/user/login');
    }
  }, [userInfo, router]);

  // Fetch orders strictly on mount or when userInfo changes
  useEffect(() => {
    if (userInfo?._id) {
      dispatch(getUserAllOrders(userInfo._id));
    }
  }, [dispatch, userInfo?._id]);

  if (!isClient || !userInfo || isLoading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl flex items-center">
          {error}
        </div>
      </div>
    );
  }

  // Filter orders to show any order that is currently in a refund state
  const refundStatuses = ['refund_approved', 'Processing refund', 'refund_rejected', 'refunded'];
  const eligibleRefunds = orders?.filter((order) =>
    refundStatuses.includes(order.status)
  ) || [];

  const rows = eligibleRefunds.map((order) => ({
    id: order._id,
    itemsQty: order.items?.length || order.orderItems?.length || 0,
    total: order.totalPrice || 0,
    status: order.status,
  }));

  const hasRefunds = rows.length > 0;

  return (
    <div className="w-full max-w-6xl mx-auto md:mt-6 mb-10 px-2 sm:px-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-12 h-12 bg-blue-100/50 text-blue-600 rounded-xl shadow-sm border border-blue-100">
            <Receipt className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Refunds & Returns</h1>
            <p className="text-sm text-gray-500 mt-1">Track the status of your returned orders and refunds.</p>
          </div>
        </div>
        {hasRefunds && (
          <Badge variant="outline" className="text-blue-700 bg-blue-50 border-blue-200 py-1">
            {eligibleRefunds.length} Refund{eligibleRefunds.length !== 1 ? 's' : ''}
          </Badge>
        )}
      </div>

      <Card className="shadow-sm border-gray-200 overflow-hidden">
        <CardContent className="p-0">
          {hasRefunds ? (
            <>
              {/* Desktop Table */}
              <div className="hidden sm:block">
                <Table>
                  <TableHeader className="bg-gray-50/50">
                    <TableRow>
                      <TableHead className="py-4 text-xs font-semibold uppercase tracking-wider text-gray-500">Order ID</TableHead>
                      <TableHead className="py-4 text-xs font-semibold uppercase tracking-wider text-gray-500">Refund Status</TableHead>
                      <TableHead className="py-4 text-xs font-semibold uppercase tracking-wider text-gray-500 text-center">Items Qty</TableHead>
                      <TableHead className="py-4 text-xs font-semibold uppercase tracking-wider text-gray-500">Total Amount</TableHead>
                      <TableHead className="py-4 text-xs font-semibold uppercase tracking-wider text-gray-500 text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((row) => {
                      const config = statusConfig[row.status] || { label: row.status, variant: 'secondary', className: 'bg-gray-100' };
                      return (
                        <TableRow key={row.id}>
                          <TableCell className="font-mono text-sm font-medium text-gray-600 py-4">
                            #{String(row.id).slice(-8).toUpperCase()}
                          </TableCell>
                          <TableCell className="py-4">
                            <Badge variant="outline" className={`${config.className} font-semibold border-0`}>
                              {config.label}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-center text-sm text-gray-700 py-4">
                            {row.itemsQty}
                          </TableCell>
                          <TableCell className="text-sm font-semibold text-gray-900 py-4">
                            {formatNaira(row.total)}
                          </TableCell>
                          <TableCell className="text-right py-4">
                            <Button variant="outline" size="sm" asChild>
                              <Link href={`/user/orders/track/${row.id}`}>
                                Track
                              </Link>
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile Cards */}
              <div className="sm:hidden p-4 space-y-4 bg-gray-50/50">
                {rows.map((order) => {
                  const config = statusConfig[order.status] || { label: order.status, variant: 'secondary', className: 'bg-gray-100' };
                  return (
                    <Card key={order.id} className="overflow-hidden shadow-sm">
                      <CardContent className="p-4">
                        <div className="flex justify-between items-center mb-4">
                          <span className="text-xs font-mono font-medium text-gray-500 tracking-wider">
                            ORDER #{order.id.slice(-8).toUpperCase()}
                          </span>
                          <Badge variant="outline" className={`${config.className} font-semibold border-0 text-[10px]`}>
                            {config.label}
                          </Badge>
                        </div>
                        
                        <div className="flex justify-between items-end mb-4">
                          <div>
                            <span className="block text-xs text-gray-500 mb-0.5">
                              Items: {order.itemsQty}
                            </span>
                            <span className="block text-base font-bold text-gray-900">
                              {formatNaira(order.total)}
                            </span>
                          </div>
                        </div>
                        
                        <Button variant="secondary" className="w-full justify-center" asChild>
                          <Link href={`/user/orders/track/${order.id}`}>
                            View Details <ArrowRight className="w-4 h-4 ml-2" />
                          </Link>
                        </Button>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </>
          ) : (
            /* Empty State */
            <div className="flex flex-col items-center justify-center text-center py-16 px-4">
              <div className="flex items-center justify-center w-20 h-20 bg-gray-50 text-gray-300 rounded-full mb-5">
                <Undo2 className="w-10 h-10" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                No active refunds
              </h3>
              <p className="text-gray-500 max-w-sm mx-auto mb-6">
                You don&apos;t have any refund requests at the moment. When an order is processed for a refund, you can track it here.
              </p>
              <Button asChild>
                <Link href="/user/orders">
                  View All Orders
                </Link>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default OrdersRefund;