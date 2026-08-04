import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { Loader2, ArrowRight, Receipt, Undo2 } from "lucide-react";
import { getUserAllOrders } from '@/redux/slices/orderSlice';
import { Card, CardContent } from '@/components/ui/card';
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

const formatNaira = (amount) =>
  new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 2,
  }).format(Number(amount) || 0);

const statusConfig = {
  refund_approved: { label: 'Approved', className: 'bg-green-50 text-green-700' },
  'Processing refund': { label: 'Processing', className: 'bg-amber-50 text-amber-700' },
  refund_rejected: { label: 'Rejected', className: 'bg-rose-50 text-rose-700' },
  refunded: { label: 'Refunded', className: 'bg-slate-100 text-slate-700' },
};

const OrdersRefund = () => {
  const router = useRouter();
  const dispatch = useDispatch();
  const { userInfo } = useSelector((s) => s.user);
  const { orders, isLoading, error } = useSelector((s) => s.orders);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => { setIsClient(true); if (!userInfo?.email) router.push('/user/login'); }, [userInfo, router]);
  useEffect(() => { if (userInfo?._id) dispatch(getUserAllOrders(userInfo._id)); }, [dispatch, userInfo?._id]);

  if (!isClient || !userInfo || isLoading) {
    return <div className="flex justify-center items-center min-h-[40vh]"><Loader2 className="h-6 w-6 animate-spin text-blue-600" /></div>;
  }

  if (error) return <div className="max-w-4xl mx-auto px-4 py-8"><div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-xl text-sm md:text-xs">{error}</div></div>;

  const refundStatuses = ['refund_approved', 'Processing refund', 'refund_rejected', 'refunded'];
  const eligibleRefunds = orders?.filter((order) => refundStatuses.includes(order.status)) || [];
  const hasRefunds = eligibleRefunds.length > 0;

  return (
    <div className="max-w-5xl mx-auto px-0.5 py-0.5 sm:px-2 sm:py-1">
      {/* ── header – ultra minimal ── */}
      <div className="flex items-center justify-between mb-1.5">
        <div className="flex items-center gap-1">
          <Receipt className="h-5 md:h-4 md:h-3 w-5 md:w-4 md:w-3 text-blue-600" />
          <h1 className="text-[10px] font-bold text-gray-900">Refunds</h1>
          {hasRefunds && <span className="text-[7px] bg-blue-100 text-blue-700 px-2 md:px-1 py-0 rounded-full">{eligibleRefunds.length}</span>}
        </div>
        <span className="text-[7px] text-gray-400">track</span>
      </div>

      <Card className="shadow-sm border-gray-200 overflow-hidden">
        <CardContent className="p-0">
          {hasRefunds ? (
            <>
              {/* ── Desktop Table ── */}
              <div className="hidden sm:block">
                <Table>
                  <TableHeader className="bg-gray-50/50">
                    <TableRow>
                      <TableHead className="px-2 py-1.5 md:py-1 text-[7px] font-semibold uppercase tracking-wider text-gray-500">Order</TableHead>
                      <TableHead className="px-2 py-1.5 md:py-1 text-[7px] font-semibold uppercase tracking-wider text-gray-500">Status</TableHead>
                      <TableHead className="px-2 py-1.5 md:py-1 text-[7px] font-semibold uppercase tracking-wider text-gray-500 text-center">Qty</TableHead>
                      <TableHead className="px-2 py-1.5 md:py-1 text-[7px] font-semibold uppercase tracking-wider text-gray-500">Total</TableHead>
                      <TableHead className="px-2 py-1.5 md:py-1 text-[7px] font-semibold uppercase tracking-wider text-gray-500 text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {eligibleRefunds.map((order) => {
                      const config = statusConfig[order.status] || { label: order.status, className: 'bg-gray-100' };
                      return (
                        <TableRow key={order._id}>
                          <TableCell className="font-mono text-[8px] font-medium text-gray-600 px-2 py-1.5 md:py-1">
                            #{String(order._id).slice(-8).toUpperCase()}
                          </TableCell>
                          <TableCell className="px-2 py-1.5 md:py-1">
                            <Badge className={`text-[7px] px-1 py-0 border-0 ${config.className} font-semibold`}>
                              {config.label}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-center text-[8px] text-gray-700 px-2 py-1.5 md:py-1">
                            {order.items?.length || order.orderItems?.length || 0}
                          </TableCell>
                          <TableCell className="text-[8px] font-semibold text-gray-900 px-2 py-1.5 md:py-1">
                            {formatNaira(order.totalPrice || 0)}
                          </TableCell>
                          <TableCell className="text-right px-2 py-1.5 md:py-1">
                            <Button variant="outline" size="sm" className="h-5 text-[7px] px-2 md:px-1.5 rounded-full" asChild>
                              <Link href={`/user/orders/track/${order._id}`}>Track</Link>
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              {/* ── Mobile Compact List ── */}
              <div className="sm:hidden divide-y divide-gray-100">
                {eligibleRefunds.map((order) => {
                  const config = statusConfig[order.status] || { label: order.status, className: 'bg-gray-100' };
                  return (
                    <div key={order._id} className="px-2 py-1.5 md:py-1.5 flex items-center justify-between hover:bg-gray-50 transition">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1">
                          <span className="font-mono text-[8px] font-medium text-gray-600">#{String(order._id).slice(-8).toUpperCase()}</span>
                          <Badge className={`text-[6px] px-0.5 py-0 border-0 ${config.className} font-semibold`}>{config.label}</Badge>
                        </div>
                        <div className="flex items-center gap-1.5 text-[7px] text-gray-500 mt-0.5">
                          <span>Qty: {order.items?.length || order.orderItems?.length || 0}</span>
                          <span>•</span>
                          <span className="font-semibold text-gray-900">{formatNaira(order.totalPrice || 0)}</span>
                        </div>
                      </div>
                      <Button variant="ghost" size="sm" className="h-5 w-5 p-0" asChild>
                        <Link href={`/user/orders/track/${order._id}`}>
                          <ArrowRight className="w-5 md:w-4 md:w-3 h-5 md:h-4 md:h-3 text-gray-400" />
                        </Link>
                      </Button>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            /* ── Empty State – micro ── */
            <div className="flex flex-col items-center justify-center text-center py-6 px-3">
              <Undo2 className="w-6 h-6 text-gray-300 mb-1" />
              <h3 className="text-[10px] font-semibold gray-900">No refunds</h3>
              <p className="text-[8px] text-gray-500 max-w-xs mb-2">No requests at the moment.</p>
              <Button size="sm" className="h-6 text-[8px] px-3" asChild>
                <Link href="/user/orders">Orders</Link>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default OrdersRefund;