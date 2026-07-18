import React, { useEffect, useState, useMemo } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { format } from 'date-fns';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { ArrowLeft, Loader2, PackageOpen, ChevronRight } from 'lucide-react';

import { getUserAllOrders } from '@/redux/slices/orderSlice';
import { setOrderItems } from '@/redux/slices/checkoutSlice';

import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

// ─── helpers ───────────────────────────────────────────────────────────────
const getPaymentDisplay = (order) => {
  if (order.paymentMethod) return order.paymentMethod;
  if (order.paymentInfo) {
    if (typeof order.paymentInfo === 'string') return order.paymentInfo;
    return order.paymentInfo.method || order.paymentInfo.type || order.paymentInfo.paymentMethod;
  }
  return 'N/A';
};

const getAddressDisplay = (addr) => {
  if (!addr) return 'Address not provided';
  if (typeof addr === 'string') return addr;
  const { deliveryType, hostelName, roomNumber, address, city, state } = addr;
  if (deliveryType === 'pickup') return 'In-Store Pickup';
  if (deliveryType === 'campus') {
    const room = roomNumber ? `Room ${roomNumber}` : '';
    const parts = [room, hostelName, city].filter(Boolean);
    return parts.length ? parts.join(', ') : 'Campus details incomplete';
  }
  const street = address || addr.streetAddress || addr.street || '';
  const parts = [street, city, state].filter(Boolean);
  return parts.length ? parts.join(', ') : 'Address details incomplete';
};

const getItemMeta = (item = {}) => {
  const size = item.size || item.selectedSize || item.variantSize || item?.variant?.size || item?.attributes?.size;
  if (size) return `Size: ${size}`;
  const variation = item.variation || item.selectedVariation || item.variant || item?.attributes?.variation || item?.attributes?.variant;
  if (variation) return `Variation: ${variation}`;
  return '';
};

// ─── main ──────────────────────────────────────────────────────────────────
const AllOrders = () => {
  const router = useRouter();
  const { userInfo } = useSelector((s) => s.user);
  const { orders, isLoading, error } = useSelector((s) => s.orders);
  const dispatch = useDispatch();
  const [hasFetched, setHasFetched] = useState(false);

  useEffect(() => {
    if (userInfo?._id && !hasFetched && !isLoading) {
      dispatch(getUserAllOrders(userInfo._id));
      dispatch(setOrderItems([]));
      setHasFetched(true);
    }
  }, [dispatch, userInfo?._id, hasFetched, isLoading]);

  const getUiState = (status = '') => {
    const s = String(status).toLowerCase();
    if (['processing', 'shipped', 'dispatched', 'delivered'].includes(s)) {
      return { label: s === 'delivered' ? 'DELIVERED' : 'ONGOING', cat: 'ongoing-delivered', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    }
    if (['cancelled', 'canceled', 'refunded', 'returned', 'refund_pending', 'processing refund'].includes(s)) {
      return { label: (s === 'returned' || s === 'refunded' || s === 'refund_pending' || s === 'processing refund') ? 'RETURNED' : 'CANCELED', cat: 'canceled-returned', className: 'bg-rose-50 text-rose-700 border-rose-200' };
    }
    return { label: 'ONGOING', cat: 'ongoing-delivered', className: 'bg-slate-50 text-slate-700 border-slate-200' };
  };

  const getFiltered = (cat) =>
    (orders || [])
      .filter((o) => getUiState(o.status).cat === cat)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  if (isLoading) return (
    <div className="flex justify-center items-center min-h-[300px]">
      <Loader2 className="h-6 w-6 sm:h-8 sm:w-8 md:h-10 md:w-10 animate-spin text-blue-600" />
    </div>
  );

  const renderOrders = (list) => {
    if (!list.length) {
      return (
        <div className="text-center py-6 sm:py-8 md:py-12 lg:py-16 bg-gray-50/50 rounded-xl border border-dashed border-gray-200 m-2 sm:m-3 md:m-4">
          <PackageOpen className="h-8 w-8 sm:h-10 sm:w-10 md:h-12 md:w-12 text-gray-400 mx-auto mb-2" />
          <h3 className="text-sm sm:text-base md:text-lg font-medium text-gray-900">No orders</h3>
          <p className="text-xs sm:text-sm md:text-base text-gray-500">Nothing in this category yet.</p>
        </div>
      );
    }
    return (
      <div className="divide-y divide-gray-100">
        {list.map((order) => {
          const ui = getUiState(order.status);
          const thumb = order.items?.[0]?.image || 'https://placehold.co/80x80?text=No+Image';
          const name = order.items?.[0]?.name || 'Unknown Item';
          const extra = Math.max((order.items?.length || 1) - 1, 0);
          const pay = getPaymentDisplay(order);
          const addr = getAddressDisplay(order.shippingAddress);
          const meta = getItemMeta(order.items?.[0]);
          const orderNum = (order._id || order.id || '00000000').slice(-8).toUpperCase();
          const orderHref = `/user/orders/${order._id || order.id}`;

          return (
            <Link key={order._id || order.id} href={orderHref}>
              <div className="flex items-center gap-2 sm:gap-3 md:gap-4 lg:gap-5 px-3 sm:px-4 md:px-5 lg:px-6 py-2.5 sm:py-3 md:py-4 lg:py-5 hover:bg-gray-50 transition cursor-pointer">
                {/* image – larger on desktop */}
                <div className="w-14 h-14 sm:w-16 sm:h-16 md:w-20 md:h-20 lg:w-24 lg:h-24 shrink-0 overflow-hidden bg-gray-100 rounded-lg border border-gray-200">
                  <img
                    src={thumb}
                    alt={name}
                    className="w-full h-full object-cover"
                    onError={(e) => { e.currentTarget.src = 'https://placehold.co/80x80?text=No+Image'; }}
                  />
                </div>
                {/* content */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                    <h4 className="text-xs sm:text-sm md:text-base lg:text-lg font-medium text-gray-900 truncate max-w-[160px] sm:max-w-[240px] md:max-w-[320px] lg:max-w-[400px]">
                      {name}
                      {extra > 0 && <span className="text-gray-500 font-normal"> +{extra}</span>}
                    </h4>
                    <Badge className={`text-[8px] sm:text-[10px] md:text-xs lg:text-sm px-1.5 sm:px-2 md:px-2.5 lg:px-3 py-0 sm:py-0.5 ${ui.className}`}>
                      {ui.label}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2 text-[10px] sm:text-xs md:text-sm lg:text-base text-gray-500 mt-0.5">
                    <span>#{orderNum}</span>
                    <span>•</span>
                    <span>{format(new Date(order.createdAt), 'dd MMM yyyy')}</span>
                  </div>
                  <div className="flex items-center gap-2 text-[9px] sm:text-[10px] md:text-xs lg:text-sm text-gray-400 mt-0.5 truncate">
                    <span className="truncate max-w-[100px] sm:max-w-[140px] md:max-w-[180px] lg:max-w-[220px]">{pay}</span>
                    <span className="hidden xs:inline">•</span>
                    <span className="hidden xs:inline truncate max-w-[120px] sm:max-w-[160px] md:max-w-[200px] lg:max-w-[260px]">{addr}</span>
                  </div>
                  {meta && <p className="text-[9px] sm:text-[10px] md:text-xs lg:text-sm text-gray-400 truncate max-w-[180px] sm:max-w-[240px] md:max-w-[320px]">{meta}</p>}
                </div>
                <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 text-gray-300 shrink-0" />
              </div>
            </Link>
          );
        })}
      </div>
    );
  };

  return (
    <div className="w-full max-w-4xl sm:max-w-5xl md:max-w-6xl mx-auto px-1 sm:px-3 md:px-4 lg:px-6 py-1 sm:py-2 md:py-4 lg:py-6">
      {error && (
        <Alert variant="destructive" className="mb-2 sm:mb-3 md:mb-4 text-xs sm:text-sm md:text-base">
          <AlertTitle className="text-xs sm:text-sm md:text-base">Error</AlertTitle>
          <AlertDescription className="text-xs sm:text-sm md:text-base">{error?.message || 'Failed to load orders.'}</AlertDescription>
        </Alert>
      )}
      <Card className="shadow-sm border-gray-200 overflow-hidden">
        {/* ── header – responsive ── */}
        <div className="flex items-center justify-between px-3 sm:px-4 md:px-6 lg:px-8 py-2 sm:py-3 md:py-4 bg-gray-50/60 border-b border-gray-100">
          <div className="flex items-center gap-2 sm:gap-3">
            <button onClick={() => router.back()} className="p-0.5 sm:p-1 hover:bg-gray-200/50 rounded-full transition" aria-label="Back">
              <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 text-gray-600" />
            </button>
            <h2 className="text-sm sm:text-base md:text-lg lg:text-xl font-semibold text-gray-900">Orders</h2>
          </div>
          <span className="text-[9px] sm:text-xs md:text-sm text-gray-400 bg-gray-100 px-2 sm:px-3 md:px-4 py-0.5 sm:py-1 rounded-full">
            {orders?.length || 0}
          </span>
        </div>

        <CardContent className="p-0">
          <Tabs defaultValue="ongoing-delivered" className="w-full">
            <div className="border-b border-gray-100 px-3 sm:px-4 md:px-6 pt-1 sm:pt-2">
              <TabsList className="bg-transparent h-auto p-0 gap-3 sm:gap-4 md:gap-6 lg:gap-8 w-full justify-start overflow-x-auto hide-scrollbar">
                <TabsTrigger
                  value="ongoing-delivered"
                  className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-blue-600 rounded-none border-b-2 border-transparent px-0 pb-1.5 sm:pb-2 md:pb-3 pt-1 sm:pt-1.5 md:pt-2 text-[9px] sm:text-xs md:text-sm lg:text-base font-medium text-gray-500 data-[state=active]:text-blue-600"
                >
                  Ongoing
                </TabsTrigger>
                <TabsTrigger
                  value="canceled-returned"
                  className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-blue-600 rounded-none border-b-2 border-transparent px-0 pb-1.5 sm:pb-2 md:pb-3 pt-1 sm:pt-1.5 md:pt-2 text-[9px] sm:text-xs md:text-sm lg:text-base font-medium text-gray-500 data-[state=active]:text-blue-600"
                >
                  Canceled
                </TabsTrigger>
              </TabsList>
            </div>
            <TabsContent value="ongoing-delivered" className="m-0">{renderOrders(getFiltered('ongoing-delivered'))}</TabsContent>
            <TabsContent value="canceled-returned" className="m-0">{renderOrders(getFiltered('canceled-returned'))}</TabsContent>
          </Tabs>
        </CardContent>
      </Card>
      <style>{`.hide-scrollbar::-webkit-scrollbar{display:none}.hide-scrollbar{-ms-overflow-style:none;scrollbar-width:none}`}</style>
    </div>
  );
};

export default AllOrders;