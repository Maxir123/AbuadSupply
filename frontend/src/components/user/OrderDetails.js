import React, { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { toast } from 'react-toastify';

import {
  ShoppingBag,
  ArrowLeft,
  Truck,
  MapPin,
  CreditCard,
  ExternalLink,
  ShoppingCart,
  Clock,
  CheckCircle,
  Store,
  Loader2
} from 'lucide-react';

import {
  fetchMyOrder,
  refundOrderRequest,
  getUserAllOrders,
} from '@/redux/slices/orderSlice';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';

const REFUND_WINDOW_DAYS = 5;

const formatNaira = (amount) =>
  new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 2,
  }).format(Number(amount || 0));

const statusConfig = {
  processing: {
    label: 'Processing',
    variant: 'secondary',
    className: 'bg-amber-50 text-amber-700 hover:bg-amber-100',
  },
  shipped: {
    label: 'Shipped',
    variant: 'secondary',
    className: 'bg-sky-50 text-sky-700 hover:bg-sky-100',
  },
  delivered: {
    label: 'Delivered',
    variant: 'default',
    className: 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100',
  },
  cancelled: {
    label: 'Cancelled',
    variant: 'destructive',
    className: 'bg-rose-50 text-rose-700 hover:bg-rose-100',
  },
  'processing refund': {
    label: 'Processing refund',
    variant: 'secondary',
    className: 'bg-orange-50 text-orange-700 hover:bg-orange-100',
  },
  refund_approved: {
    label: 'Refund approved',
    variant: 'default',
    className: 'bg-green-50 text-green-700 hover:bg-green-100',
  },
  refund_rejected: {
    label: 'Refund rejected',
    variant: 'secondary',
    className: 'bg-slate-100 text-slate-700 hover:bg-slate-200',
  },
};

const safeDate = (value) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const daysBetween = (from, to) => {
  if (!from || !to) return null;
  const diff = to.getTime() - from.getTime();
  return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)));
};

const getDeliveredAt = (order) =>
  safeDate(
    order?.deliveredAt ||
      order?.deliveredDate ||
      order?.deliveryDate ||
      order?.statusHistory?.find(
        (entry) => String(entry?.status || '').toLowerCase() === 'delivered'
      )?.date ||
      order?.updatedAt
  );

const MetaRow = ({ label, value }) => (
  <div className="flex items-start justify-between gap-4 py-3">
    <span className="text-sm text-slate-500">{label}</span>
    <span className="text-sm font-medium text-slate-900 text-right break-words">
      {value}
    </span>
  </div>
);

const OrderDetails = () => {
  const dispatch = useDispatch();
  const router = useRouter();
  const { id } = router.query;

  const { singleOrder, successMessage, error, isLoading } = useSelector(
    (state) => state.orders
  );
  const { userInfo } = useSelector((state) => state.user);

  const [isRefunding, setIsRefunding] = useState(false);

  useEffect(() => {
    if (id) dispatch(fetchMyOrder(id));
  }, [dispatch, id]);

  useEffect(() => {
    if (successMessage) toast.success(successMessage);
    if (error) toast.error(error);

    dispatch({ type: 'clearMessages' });
    dispatch({ type: 'clearErrors' });
  }, [dispatch, successMessage, error]);

  const orderStatus = String(singleOrder?.status || '').toLowerCase();

  const status =
    statusConfig[orderStatus] || {
      label: singleOrder?.status || 'Pending',
      variant: 'secondary',
      className: 'bg-slate-100 text-slate-700',
    };

  const trackingId =
    singleOrder?.trackingId ||
    `TRK-${String(singleOrder?._id || '').slice(-8).toUpperCase()}`;

  const vendorId = singleOrder?.vendorId?._id || singleOrder?.vendorId;

  const calculatedItemsTotal = useMemo(
    () =>
      singleOrder?.items?.reduce(
        (acc, item) =>
          acc + Number(item.price || 0) * Number(item.quantity || 0),
        0
      ) || 0,
    [singleOrder]
  );

  const deliveryFee = 1000;
  const totalAmount = calculatedItemsTotal + deliveryFee;

  const shippingAddress = singleOrder?.shippingAddress;
  const shippingName = shippingAddress?.fullName || userInfo?.name || 'Recipient';

  const { line1: shippingLine, line2: shippingCityLine } = useMemo(() => {
    if (!shippingAddress) return { line1: 'Address not provided', line2: '' };
    if (typeof shippingAddress === 'string') return { line1: shippingAddress, line2: '' };

    const { deliveryType, hostelName, roomNumber, address, city, state, zipCode, postalCode } = shippingAddress;

    if (deliveryType === 'pickup') {
      return { line1: 'In-Store Pickup', line2: 'Please pick up your order from the vendor.' };
    }

    if (deliveryType === 'campus') {
      const roomInfo = roomNumber ? `Room ${roomNumber}` : '';
      const line1 = [roomInfo, hostelName].filter(Boolean).join(', ');
      return {
        line1: line1 || 'Campus details incomplete',
        line2: city || 'ABUAD Campus',
      };
    }

    const street = address || shippingAddress.streetAddress || shippingAddress.street || '';
    const code = zipCode || postalCode || '';
    const line2Parts = [city, state, code].filter(Boolean);

    return {
      line1: street || 'Address details incomplete',
      line2: line2Parts.join(', '),
    };
  }, [shippingAddress]);

  const shippingPhone =
    shippingAddress?.phone || userInfo?.phoneNumber || 'No contact number found';

  const deliveredAt = getDeliveredAt(singleOrder);
  const daysSinceDelivery = deliveredAt ? daysBetween(deliveredAt, new Date()) : null;
  const refundDeadline = deliveredAt
    ? new Date(deliveredAt.getTime() + REFUND_WINDOW_DAYS * 24 * 60 * 60 * 1000)
    : null;

  const withinRefundWindow =
    orderStatus === 'delivered' &&
    typeof daysSinceDelivery === 'number' &&
    daysSinceDelivery <= REFUND_WINDOW_DAYS;

  const canRequestRefund =
    orderStatus === 'delivered' &&
    withinRefundWindow &&
    !['processing refund', 'refund_approved', 'refund_rejected', 'cancelled'].includes(
      orderStatus
    );

  const refundMessage = useMemo(() => {
    if (orderStatus !== 'delivered') {
      return 'Refunds are available only after delivery.';
    }

    if (!deliveredAt) {
      return 'Delivery date could not be found for this order.';
    }

    if (daysSinceDelivery > REFUND_WINDOW_DAYS) {
      return `Refund window closed on ${refundDeadline?.toLocaleDateString()}.`;
    }

    return `You can request a refund within ${REFUND_WINDOW_DAYS} days of delivery.`;
  }, [orderStatus, deliveredAt, daysSinceDelivery, refundDeadline]);

  const refundHandler = async () => {
    if (!canRequestRefund) {
      toast.info(refundMessage);
      return;
    }

    if (!window.confirm('Request a refund for this order?')) return;

    setIsRefunding(true);

    try {
      const result = await dispatch(
        refundOrderRequest({ orderId: id, status: 'processing refund' })
      );

      if (result.type === 'orders/refundOrderRequest/fulfilled') {
        toast.success(
          result.payload?.message || 'Refund request submitted successfully.'
        );
        dispatch(getUserAllOrders(userInfo?._id));
        router.push('/user/orders');
        return;
      }

      throw new Error(result.payload || 'Refund request failed.');
    } catch (err) {
      toast.error(err?.message || 'Something went wrong.');
    } finally {
      setIsRefunding(false);
    }
  };

  const handleBuyAgain = (item) => {
    const targetId = item.productId || item._id;
    router.push(`/product/${targetId}`);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen grid place-items-center bg-gradient-to-b from-slate-50 to-white">
        <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
      </div>
    );
  }

  if (!singleOrder) {
    return (
      <div className="min-h-screen grid place-items-center bg-gradient-to-b from-slate-50 to-white px-4">
        <Card className="max-w-md w-full shadow-sm text-center py-8">
          <CardTitle className="text-xl font-bold text-slate-900">Order not found</CardTitle>
          <p className="text-sm text-slate-500 mt-2 mb-6">
            The order you are looking for could not be loaded.
          </p>
          <Button variant="outline" asChild>
            <Link href="/user/orders">Back to orders</Link>
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-7">
        <div className="flex items-start gap-3 sm:gap-4 mb-6">
          <Button variant="outline" size="icon" className="shrink-0 rounded-full bg-white shadow-sm" onClick={() => router.push('/user/orders')}>
            <ArrowLeft className="w-5 h-5" />
          </Button>

          <div className="min-w-0 flex-1">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 truncate">
                Order #{String(singleOrder?._id || '').slice(-8).toUpperCase()}
              </h1>
              <Badge variant="outline" className={`font-semibold ${status.className} border-0`}>
                {orderStatus === 'delivered' ? <CheckCircle className="w-3.5 h-3.5 mr-1" /> : null}
                {status.label}
              </Badge>
            </div>
            <p className="mt-1 text-sm text-slate-500">
              Everything about this order, from items to delivery and payment, in one calm view.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-6">
            <Card className="shadow-sm border-gray-200">
              <CardHeader className="bg-gray-50/50 border-b border-gray-100 px-5 sm:px-6 py-4 flex flex-row items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-gray-500" />
                  <CardTitle className="text-base font-semibold text-gray-900">Items ordered</CardTitle>
                </div>
                <span className="text-xs text-gray-500">
                  {singleOrder?.items?.length || 0} item(s)
                </span>
              </CardHeader>
              <CardContent className="p-0">
                <div className="px-5 sm:px-6">
                  {singleOrder?.items?.map((item, index) => {
                    const productSubtotal = Number(item.price || 0) * Number(item.quantity || 0);
                    const imageUrl = item.image || 'https://placehold.co/300x300?text=Product';

                    return (
                      <div key={item._id}>
                        <div className="py-5 flex flex-col sm:flex-row gap-4 sm:gap-5">
                          <div className="w-full sm:w-24 h-40 sm:h-24 shrink-0 overflow-hidden rounded-xl border border-gray-200 bg-gray-50">
                            <img src={imageUrl} alt={item.name} className="w-full h-full object-cover" />
                          </div>

                          <div className="flex-1 min-w-0 flex flex-col justify-between">
                            <div>
                              <h3 className="text-sm sm:text-base font-medium text-gray-900 line-clamp-2">
                                {item.name}
                              </h3>
                              <p className="mt-1 text-xs sm:text-sm text-gray-500">
                                Unit price: {formatNaira(item.price)}
                              </p>
                            </div>

                            <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                              <div className="flex items-center gap-3 flex-wrap">
                                <Badge variant="secondary" className="font-medium">
                                  Qty: {item.quantity}
                                </Badge>
                                <span className="text-sm sm:text-base font-semibold text-gray-900">
                                  {formatNaira(productSubtotal)}
                                </span>
                              </div>

                              <Button variant="outline" size="sm" onClick={() => handleBuyAgain(item)} className="rounded-full flex gap-2 w-full sm:w-auto">
                                <ShoppingCart className="w-4 h-4" /> Buy again
                              </Button>
                            </div>
                          </div>
                        </div>
                        {index !== singleOrder.items.length - 1 && <Separator />}
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-sm border-gray-200">
              <CardHeader className="bg-gray-50/50 border-b border-gray-100 px-5 sm:px-6 py-4 flex flex-row items-center gap-2">
                <MapPin className="w-5 h-5 text-gray-500" />
                <CardTitle className="text-base font-semibold text-gray-900">Delivery information</CardTitle>
              </CardHeader>
              <CardContent className="px-5 sm:px-6 py-5 space-y-3 text-sm text-gray-700">
                <div>
                  <p className="text-xs uppercase tracking-wider font-semibold text-gray-400">Shipping to</p>
                  <p className="mt-1 font-medium text-gray-900">{shippingName}</p>
                </div>
                <p className="leading-6">{shippingLine}</p>
                {shippingCityLine && <p>{shippingCityLine}</p>}
                <Separator className="my-4" />
                <div>
                  <p className="text-gray-500">Contact</p>
                  <p className="mt-1 text-gray-900 font-medium">{shippingPhone}</p>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-4 space-y-6 lg:sticky lg:top-6">
            <Card className="shadow-sm border-gray-200">
              <CardHeader className="bg-gray-50/50 border-b border-gray-100 px-5 sm:px-6 py-4 flex flex-row items-center gap-2">
                <Truck className="w-5 h-5 text-gray-500" />
                <CardTitle className="text-base font-semibold text-gray-900">Tracking</CardTitle>
              </CardHeader>
              <CardContent className="px-5 sm:px-6 py-5 space-y-4">
                <div>
                  <p className="text-xs uppercase tracking-wider text-gray-400 font-semibold mb-2">Tracking number</p>
                  <p className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-center font-mono text-sm font-semibold text-gray-900 break-all">
                    {trackingId}
                  </p>
                </div>
                <Button className="w-full rounded-full" asChild>
                  <Link href={`/user/orders/track/${singleOrder?._id}`}>
                    Track package <ExternalLink className="w-4 h-4 ml-2" />
                  </Link>
                </Button>
                <Separator />
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                    <Store className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-gray-500 font-medium">Merchant</p>
                    <Link href={`/store/${vendorId}`} className="text-sm font-semibold text-blue-600 hover:underline truncate block">
                      {singleOrder?.vendorId?.name || 'Official Store'}
                    </Link>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-sm border-gray-200">
              <CardHeader className="bg-gray-50/50 border-b border-gray-100 px-5 sm:px-6 py-4 flex flex-row items-center gap-2">
                <CreditCard className="w-5 h-5 text-gray-500" />
                <CardTitle className="text-base font-semibold text-gray-900">Payment summary</CardTitle>
              </CardHeader>
              <CardContent className="px-5 sm:px-6 py-2">
                <MetaRow label="Cart items total" value={formatNaira(calculatedItemsTotal)} />
                <Separator />
                <MetaRow label="Delivery logistics" value={formatNaira(deliveryFee)} />
                <Separator />
                <div className="py-4 flex items-center justify-between gap-4">
                  <span className="text-sm font-semibold text-gray-900">Total</span>
                  <span className="text-lg font-black text-gray-900">{formatNaira(totalAmount)}</span>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-sm border-gray-200">
              <CardHeader className="bg-gray-50/50 border-b border-gray-100 px-5 sm:px-6 py-4 flex flex-row items-center gap-2">
                <Clock className="w-5 h-5 text-gray-500" />
                <CardTitle className="text-base font-semibold text-gray-900">Refund policy</CardTitle>
              </CardHeader>
              <CardContent className="px-5 sm:px-6 py-5 space-y-4">
                <div className="rounded-xl bg-gray-50 border border-gray-200 p-4 text-sm text-gray-600 leading-6">
                  {refundMessage}
                  {deliveredAt ? (
                    <div className="mt-2 text-xs text-gray-500">
                      Delivered on {deliveredAt.toLocaleDateString()}
                      {refundDeadline ? ` · Refund ends ${refundDeadline.toLocaleDateString()}` : ''}
                    </div>
                  ) : null}
                </div>
                {canRequestRefund ? (
                  <Button variant="outline" className="w-full rounded-full text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700" onClick={refundHandler} disabled={isRefunding}>
                    {isRefunding && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {isRefunding ? 'Sending request…' : 'Request order refund'}
                  </Button>
                ) : (
                  <Button variant="secondary" className="w-full rounded-full cursor-not-allowed text-gray-400" disabled>
                    Refund unavailable
                  </Button>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderDetails;