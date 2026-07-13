import React, { useEffect, useState, useMemo } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { format } from 'date-fns';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { ArrowLeft, Loader2, AlertCircle, ChevronRight, PackageOpen } from 'lucide-react';

import { getUserAllOrders } from '@/redux/slices/orderSlice';
import { setOrderItems } from '@/redux/slices/checkoutSlice';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

// ----------------------------------------------------------------------
// Helper Functions
// ----------------------------------------------------------------------

const getPaymentDisplay = (order) => {
  if (order.paymentMethod) return order.paymentMethod;
  if (order.paymentInfo) {
    if (typeof order.paymentInfo === 'string') return order.paymentInfo;
    return order.paymentInfo.method || order.paymentInfo.type || order.paymentInfo.paymentMethod;
  }
  return 'N/A';
};

const getAddressDisplay = (addressObj) => {
  if (!addressObj) return 'Address not provided';
  if (typeof addressObj === 'string') return addressObj;

  const { deliveryType, hostelName, roomNumber, address, city, state } = addressObj;

  if (deliveryType === 'pickup') {
    return 'In-Store Pickup';
  }

  if (deliveryType === 'campus') {
    const roomInfo = roomNumber ? `Room ${roomNumber}` : '';
    const campusParts = [roomInfo, hostelName, city].filter(Boolean);
    return campusParts.length > 0 ? campusParts.join(', ') : 'Campus details incomplete';
  }

  const street = address || addressObj.streetAddress || addressObj.street || '';
  const externalParts = [street, city, state].filter(Boolean);
  return externalParts.length > 0 ? externalParts.join(', ') : 'Address details incomplete';
};

const getItemMetaDisplay = (item = {}) => {
  const size =
    item.size ||
    item.selectedSize ||
    item.variantSize ||
    item?.variant?.size ||
    item?.attributes?.size;

  if (size) return `Size: ${size}`;

  const variation =
    item.variation ||
    item.selectedVariation ||
    item.variant ||
    item?.attributes?.variation ||
    item?.attributes?.variant;

  if (variation) return `Variation: ${variation}`;

  return '';
};

// ----------------------------------------------------------------------
// Main Component
// ----------------------------------------------------------------------

const AllOrders = () => {
  const router = useRouter();
  const { userInfo } = useSelector((state) => state.user);
  const { orders, isLoading, error } = useSelector((state) => state.orders);
  const dispatch = useDispatch();

  const [hasFetched, setHasFetched] = useState(false);

  useEffect(() => {
    if (userInfo?._id && !hasFetched && !isLoading) {
      dispatch(getUserAllOrders(userInfo._id));
      dispatch(setOrderItems([]));
      setHasFetched(true);
    }
  }, [dispatch, userInfo?._id, hasFetched, isLoading]);

  const getOrderUiState = (dbStatus = '') => {
    const statusStr = String(dbStatus).toLowerCase();

    if (['processing', 'shipped', 'dispatched', 'delivered'].includes(statusStr)) {
      return {
        label: statusStr === 'delivered' ? 'DELIVERED' : 'ONGOING',
        category: 'ongoing-delivered',
        variant: 'default',
        className: 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100',
      };
    }

    if (['cancelled', 'canceled', 'refunded', 'returned'].includes(statusStr)) {
      return {
        label: statusStr === 'returned' || statusStr === 'refunded' ? 'RETURNED' : 'CANCELED',
        category: 'canceled-returned',
        variant: 'destructive',
        className: 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100',
      };
    }

    return {
      label: 'ONGOING',
      category: 'ongoing-delivered',
      variant: 'secondary',
      className: 'bg-slate-50 text-slate-700 border-slate-200',
    };
  };

  const getFilteredOrders = (category) => {
    if (!orders) return [];
    return orders
      .filter((order) => getOrderUiState(order.status).category === category)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
      </div>
    );
  }

  const renderOrderList = (orderList) => {
    if (orderList.length === 0) {
      return (
        <div className="text-center py-20 px-4 bg-gray-50/50 rounded-xl border border-dashed border-gray-200 m-6">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-white rounded-full shadow-sm mb-4">
            <PackageOpen size={28} className="text-gray-400" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No orders found</h3>
          <p className="text-gray-500 max-w-sm mx-auto">
            You don&apos;t have any orders in this category yet.
          </p>
        </div>
      );
    }

    return (
      <div className="divide-y divide-gray-100">
        {orderList.map((order) => {
          const uiState = getOrderUiState(order.status);
          const thumbnail = order.items?.[0]?.image || '';
          const itemName = order.items?.[0]?.name || 'Unknown Item';
          const extraItemsCount = Math.max((order.items?.length || 1) - 1, 0);
          const paymentMethodStr = getPaymentDisplay(order);
          const addressStr = getAddressDisplay(order.shippingAddress);
          const metaStr = getItemMetaDisplay(order.items?.[0]);
          const orderNumber = (order._id || order.id || "00000000").slice(-8).toUpperCase();

          return (
            <Link href={`/user/orders/${order._id || order.id}`} passHref legacyBehavior key={order._id || order.id}>
              <a className="flex items-center gap-3 md:gap-5 px-6 py-5 hover:bg-gray-50 transition-all duration-200">
                {/* Image */}
                <div className="w-20 h-20 md:w-24 md:h-24 shrink-0 overflow-hidden bg-gray-100 rounded-xl border border-gray-200">
                  <img
                    src={thumbnail || 'https://placehold.co/120x120?text=No+Image'}
                    alt={itemName}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.src = 'https://placehold.co/120x120?text=No+Image';
                    }}
                  />
                </div>

                {/* Middle content */}
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm md:text-base font-medium text-gray-900 truncate leading-5">
                    {itemName}
                    {extraItemsCount > 0 && (
                      <span className="text-gray-500 font-normal">
                        {' '}
                        + {extraItemsCount} more item{extraItemsCount > 1 ? 's' : ''}
                      </span>
                    )}
                  </h3>

                  <p className="text-xs md:text-sm text-gray-500 mt-1">
                    Order #{orderNumber}
                  </p>

                  {metaStr ? (
                    <p className="text-xs md:text-sm text-gray-500 mt-1 truncate">
                      {metaStr}
                    </p>
                  ) : null}

                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <Badge variant="outline" className={`font-semibold text-[10px] md:text-xs ${uiState.className}`}>
                      {uiState.label}
                    </Badge>

                    <span className="text-xs md:text-sm text-gray-500">
                      On {format(new Date(order.createdAt), 'dd-MM-yyyy')}
                    </span>
                  </div>

                  <div className="md:hidden mt-2 text-[11px] text-gray-400 truncate flex flex-col gap-0.5">
                    <span><span className="font-medium text-gray-500">Pay:</span> {paymentMethodStr}</span>
                    <span><span className="font-medium text-gray-500">Del:</span> {addressStr}</span>
                  </div>
                </div>

                {/* Arrow */}
                <div className="shrink-0 pl-1">
                  <ChevronRight className="w-5 h-5 text-gray-400" />
                </div>

                {/* Desktop extra info */}
                <div className="hidden md:flex flex-col items-end min-w-[180px] pl-4">
                  <p className="text-[10px] uppercase tracking-wider text-gray-400 mb-1 font-semibold">Payment</p>
                  <p className="text-sm text-gray-700 font-medium capitalize">{paymentMethodStr}</p>

                  <p className="text-[10px] uppercase tracking-wider text-gray-400 mt-4 mb-1 font-semibold">Delivery</p>
                  <p className="text-sm text-gray-700 font-medium truncate max-w-[220px] text-right" title={addressStr}>
                    {addressStr}
                  </p>
                </div>
              </a>
            </Link>
          );
        })}
      </div>
    );
  };

  return (
    <div className="w-full max-w-5xl mx-auto md:mt-6 mb-10 px-2 sm:px-4">
      {error && (
        <Alert variant="destructive" className="mb-6">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>
            {error?.message || 'Failed to load orders. Please try again.'}
          </AlertDescription>
        </Alert>
      )}

      <Card className="shadow-sm border-gray-200 overflow-hidden">
        <CardHeader className="bg-gray-50/50 border-b border-gray-100 px-6 py-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.back()}
              className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-200/50 transition-colors"
              aria-label="Go back"
            >
              <ArrowLeft className="w-5 h-5 text-gray-600" />
            </button>
            <CardTitle className="text-2xl font-bold tracking-tight text-gray-900">
              Orders
            </CardTitle>
          </div>
        </CardHeader>
        
        <CardContent className="p-0">
          <Tabs defaultValue="ongoing-delivered" className="w-full">
            <div className="border-b border-gray-100 px-6 pt-2">
              <TabsList className="bg-transparent h-auto p-0 gap-6 w-full justify-start overflow-x-auto hide-scrollbar">
                <TabsTrigger 
                  value="ongoing-delivered"
                  className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-blue-600 rounded-none border-b-2 border-transparent px-0 pb-3 pt-2 font-medium text-gray-500 data-[state=active]:text-blue-600"
                >
                  ONGOING/DELIVERED
                </TabsTrigger>
                <TabsTrigger 
                  value="canceled-returned"
                  className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-blue-600 rounded-none border-b-2 border-transparent px-0 pb-3 pt-2 font-medium text-gray-500 data-[state=active]:text-blue-600"
                >
                  CANCELED/RETURNED
                </TabsTrigger>
              </TabsList>
            </div>
            
            <TabsContent value="ongoing-delivered" className="m-0 focus-visible:outline-none focus-visible:ring-0">
              {renderOrderList(getFilteredOrders('ongoing-delivered'))}
            </TabsContent>
            
            <TabsContent value="canceled-returned" className="m-0 focus-visible:outline-none focus-visible:ring-0">
              {renderOrderList(getFilteredOrders('canceled-returned'))}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
      
      <style dangerouslySetInnerHTML={{
        __html: `
          .hide-scrollbar::-webkit-scrollbar { display: none; }
          .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        `
      }} />
    </div>
  );
};

export default AllOrders;