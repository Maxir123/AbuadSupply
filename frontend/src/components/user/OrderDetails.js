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
  processing: { label: 'Processing', className: 'bg-amber-50 text-amber-700' },
  shipped: { label: 'Shipped', className: 'bg-sky-50 text-sky-700' },
  delivered: { label: 'Delivered', className: 'bg-emerald-50 text-emerald-700' },
  cancelled: { label: 'Cancelled', className: 'bg-rose-50 text-rose-700' },
  'processing refund': { label: 'Processing refund', className: 'bg-orange-50 text-orange-700' },
  refund_approved: { label: 'Refund approved', className: 'bg-green-50 text-green-700' },
  refund_rejected: { label: 'Refund rejected', className: 'bg-slate-100 text-slate-700' },
};

const safeDate = (v) => {
  if (!v) return null;
  const d = new Date(v);
  return isNaN(d.getTime()) ? null : d;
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
  <div className="flex items-start justify-between gap-2 py-2">
    <span className="text-[10px] sm:text-xs text-slate-500">{label}</span>
    <span className="text-[10px] sm:text-xs font-medium text-slate-900 text-right break-words">{value}</span>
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
  const status = statusConfig[orderStatus] || { label: singleOrder?.status || 'Pending', className: 'bg-slate-100 text-slate-700' };
  const trackingId = singleOrder?.trackingId || `TRK-${String(singleOrder?._id || '').slice(-8).toUpperCase()}`;
  const vendorId = singleOrder?.vendorId?._id || singleOrder?.vendorId;

  const calculatedItemsTotal = useMemo(
    () =>
      singleOrder?.items?.reduce(
        (acc, item) => acc + Number(item.price || 0) * Number(item.quantity || 0),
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

    if (deliveryType === 'pickup') return { line1: 'In-Store Pickup', line2: 'Please pick up from vendor.' };
    if (deliveryType === 'campus') {
      const roomInfo = roomNumber ? `Room ${roomNumber}` : '';
      const line1 = [roomInfo, hostelName].filter(Boolean).join(', ');
      return { line1: line1 || 'Campus details incomplete', line2: city || 'ABUAD Campus' };
    }
    const street = address || shippingAddress.streetAddress || shippingAddress.street || '';
    const code = zipCode || postalCode || '';
    const line2Parts = [city, state, code].filter(Boolean);
    return { line1: street || 'Address details incomplete', line2: line2Parts.join(', ') };
  }, [shippingAddress]);

  const shippingPhone = shippingAddress?.phone || userInfo?.phoneNumber || 'No contact number found';

  const deliveredAt = getDeliveredAt(singleOrder);
  const daysSinceDelivery = deliveredAt ? daysBetween(deliveredAt, new Date()) : null;
  const refundDeadline = deliveredAt
    ? new Date(deliveredAt.getTime() + REFUND_WINDOW_DAYS * 24 * 60 * 60 * 1000)
    : null;

  const canRequestRefund =
    orderStatus === 'delivered' &&
    typeof daysSinceDelivery === 'number' &&
    daysSinceDelivery <= REFUND_WINDOW_DAYS &&
    !['processing refund', 'refund_approved', 'refund_rejected', 'cancelled'].includes(orderStatus);

  const refundMessage = useMemo(() => {
    if (orderStatus !== 'delivered') return 'Refunds available after delivery.';
    if (!deliveredAt) return 'Delivery date not found.';
    if (daysSinceDelivery > REFUND_WINDOW_DAYS) return `Refund window closed on ${refundDeadline?.toLocaleDateString()}.`;
    return `You can request a refund within ${REFUND_WINDOW_DAYS} days of delivery.`;
  }, [orderStatus, deliveredAt, daysSinceDelivery, refundDeadline]);

  const refundHandler = async () => {
    if (!canRequestRefund) { toast.info(refundMessage); return; }
    if (!window.confirm('Request a refund?')) return;
    setIsRefunding(true);
    try {
      const result = await dispatch(refundOrderRequest({ orderId: id, status: 'processing refund' }));
      if (result.type === 'orders/refundOrderRequest/fulfilled') {
        toast.success(result.payload?.message || 'Refund request submitted.');
        dispatch(getUserAllOrders(userInfo?._id));
        router.push('/user/orders');
      } else throw new Error(result.payload || 'Refund failed.');
    } catch (err) { toast.error(err?.message || 'Something went wrong.'); } finally { setIsRefunding(false); }
  };

  const handleBuyAgain = (item) => {
    const targetId = item.productId || item._id;
    router.push(`/product/${targetId}`);
  };

  if (isLoading) {
    return <div className="min-h-screen grid place-items-center"><Loader2 className="h-8 w-8 animate-spin text-blue-600" /></div>;
  }

  if (!singleOrder) {
    return (
      <div className="min-h-screen grid place-items-center px-3">
        <Card className="max-w-sm w-full shadow-sm text-center py-6">
          <h2 className="text-sm font-bold text-slate-900">Order not found</h2>
          <p className="text-xs text-slate-500 mt-1 mb-4">The order could not be loaded.</p>
          <Button variant="outline" asChild size="sm"><Link href="/user/orders">Back to orders</Link></Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-8">
      <div className="max-w-7xl mx-auto px-2 sm:px-4 pt-3 sm:pt-5">
        {/* ── header – ultra compact ── */}
        <div className="flex items-start gap-2 mb-3">
          <Button variant="outline" size="icon" className="shrink-0 rounded-full bg-white shadow-sm h-8 w-8" onClick={() => router.push('/user/orders')}>
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <h1 className="text-sm sm:text-lg font-bold tracking-tight text-slate-900 truncate">
                Order #{String(singleOrder?._id || '').slice(-8).toUpperCase()}
              </h1>
              <Badge className={`text-[8px] sm:text-[10px] px-1.5 py-0 ${status.className} border-0`}>
                {orderStatus === 'delivered' && <CheckCircle className="w-3 h-3 mr-0.5" />}
                {status.label}
              </Badge>
            </div>
            <p className="text-[8px] sm:text-xs text-slate-500 mt-0.5">Order details at a glance</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 items-start">
          <div className="lg:col-span-8 space-y-3">
            {/* ── Items card ── */}
            <Card className="shadow-sm border-gray-200">
              <div className="flex items-center justify-between px-3 py-1.5 bg-gray-50/60 border-b border-gray-100">
                <div className="flex items-center gap-1.5">
                  <ShoppingBag className="w-3.5 h-3.5 text-gray-500" />
                  <span className="text-[10px] font-semibold text-gray-900">Items</span>
                </div>
                <span className="text-[8px] text-gray-500">{singleOrder?.items?.length || 0}</span>
              </div>
              <CardContent className="p-2">
                {singleOrder?.items?.map((item, index) => {
                  const productSubtotal = Number(item.price || 0) * Number(item.quantity || 0);
                  const imageUrl = item.image || 'https://placehold.co/150x150?text=Product';
                  return (
                    <div key={item._id} className="py-2 flex gap-2 border-b last:border-0 border-gray-100">
                      <div className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 overflow-hidden rounded-lg border border-gray-200 bg-gray-50">
                        <img src={imageUrl} alt={item.name} className="w-full h-full object-cover" />
                      </div>
                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <h4 className="text-[10px] sm:text-xs font-medium text-gray-900 line-clamp-2">{item.name}</h4>
                          <p className="text-[8px] sm:text-[10px] text-gray-500">Unit: {formatNaira(item.price)}</p>
                        </div>
                        <div className="flex items-center justify-between mt-1">
                          <div className="flex items-center gap-1.5">
                            <Badge variant="secondary" className="text-[8px] px-1 py-0">Qty: {item.quantity}</Badge>
                            <span className="text-[10px] sm:text-xs font-semibold text-gray-900">{formatNaira(productSubtotal)}</span>
                          </div>
                          <Button variant="outline" size="sm" className="h-6 text-[8px] px-2 rounded-full gap-0.5" onClick={() => handleBuyAgain(item)}>
                            <ShoppingCart className="w-3 h-3" /> Buy
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            {/* ── Delivery card ── */}
            <Card className="shadow-sm border-gray-200">
              <div className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-50/60 border-b border-gray-100">
                <MapPin className="w-3.5 h-3.5 text-gray-500" />
                <span className="text-[10px] font-semibold text-gray-900">Delivery</span>
              </div>
              <CardContent className="p-3 text-[10px] sm:text-xs text-gray-700 space-y-1">
                <p className="text-[8px] uppercase tracking-wider font-semibold text-gray-400">Shipping to</p>
                <p className="font-medium text-gray-900 text-[10px] sm:text-sm">{shippingName}</p>
                <p>{shippingLine}</p>
                {shippingCityLine && <p>{shippingCityLine}</p>}
                <div className="pt-1">
                  <p className="text-gray-500 text-[8px]">Contact</p>
                  <p className="text-gray-900 font-medium text-[10px]">{shippingPhone}</p>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-4 space-y-3 lg:sticky lg:top-4">
            {/* ── Tracking card ── */}
            <Card className="shadow-sm border-gray-200">
              <div className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-50/60 border-b border-gray-100">
                <Truck className="w-3.5 h-3.5 text-gray-500" />
                <span className="text-[10px] font-semibold text-gray-900">Tracking</span>
              </div>
              <CardContent className="p-3 space-y-2">
                <p className="text-[8px] uppercase tracking-wider text-gray-400 font-semibold">Tracking number</p>
                <p className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-1.5 text-center font-mono text-[10px] font-semibold text-gray-900 break-all">
                  {trackingId}
                </p>
                <Button className="w-full rounded-full h-7 text-[9px]" asChild>
                  <Link href={`/user/orders/track/${singleOrder?._id}`}>
                    Track <ExternalLink className="w-3 h-3 ml-1" />
                  </Link>
                </Button>
                <Separator className="my-1" />
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                    <Store className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <p className="text-[8px] text-gray-500 font-medium">Merchant</p>
                    <Link href={`/store/${vendorId}`} className="text-[10px] font-semibold text-blue-600 hover:underline truncate block">
                      {singleOrder?.vendorId?.name || 'Official Store'}
                    </Link>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* ── Payment summary ── */}
            <Card className="shadow-sm border-gray-200">
              <div className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-50/60 border-b border-gray-100">
                <CreditCard className="w-3.5 h-3.5 text-gray-500" />
                <span className="text-[10px] font-semibold text-gray-900">Payment</span>
              </div>
              <CardContent className="p-2">
                <MetaRow label="Items total" value={formatNaira(calculatedItemsTotal)} />
                <Separator className="my-0.5" />
                <MetaRow label="Delivery logistics" value={formatNaira(deliveryFee)} />
                <Separator className="my-0.5" />
                <div className="py-2 flex items-center justify-between">
                  <span className="text-[10px] sm:text-xs font-semibold text-gray-900">Total</span>
                  <span className="text-sm sm:text-base font-black text-gray-900">{formatNaira(totalAmount)}</span>
                </div>
              </CardContent>
            </Card>

            {/* ── Refund policy ── */}
            <Card className="shadow-sm border-gray-200">
              <div className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-50/60 border-b border-gray-100">
                <Clock className="w-3.5 h-3.5 text-gray-500" />
                <span className="text-[10px] font-semibold text-gray-900">Refund</span>
              </div>
              <CardContent className="p-3 space-y-2">
                <div className="rounded-xl bg-gray-50 border border-gray-200 p-2 text-[9px] text-gray-600 leading-5">
                  {refundMessage}
                  {deliveredAt && (
                    <div className="mt-0.5 text-[8px] text-gray-500">
                      Delivered {deliveredAt.toLocaleDateString()}
                      {refundDeadline && ` · Ends ${refundDeadline.toLocaleDateString()}`}
                    </div>
                  )}
                </div>
                {canRequestRefund ? (
                  <Button variant="outline" className="w-full rounded-full h-7 text-[9px] text-red-600 border-red-200 hover:bg-red-50" onClick={refundHandler} disabled={isRefunding}>
                    {isRefunding && <Loader2 className="mr-1 h-3 w-3 animate-spin" />}
                    {isRefunding ? 'Sending…' : 'Request refund'}
                  </Button>
                ) : (
                  <Button variant="secondary" className="w-full rounded-full h-7 text-[9px] text-gray-400 cursor-not-allowed" disabled>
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