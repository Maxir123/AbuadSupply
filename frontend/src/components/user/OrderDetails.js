import React, { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { toast } from 'react-toastify';
import { CircularProgress } from '@mui/material';

import { BsFillBagFill } from 'react-icons/bs';
import { IoIosArrowRoundBack } from 'react-icons/io';
import {
  FiTruck,
  FiMapPin,
  FiCreditCard,
  FiExternalLink,
  FiShoppingCart,
  FiClock,
  FiCheckCircle,
} from 'react-icons/fi';
import { MdOutlineStorefront } from 'react-icons/md';

import {
  fetchMyOrder,
  refundOrderRequest,
  getUserAllOrders,
} from '@/redux/slices/orderSlice';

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
    className: 'bg-amber-50 text-amber-700 ring-1 ring-amber-100',
  },
  shipped: {
    label: 'Shipped',
    className: 'bg-sky-50 text-sky-700 ring-1 ring-sky-100',
  },
  delivered: {
    label: 'Delivered',
    className: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100',
  },
  cancelled: {
    label: 'Cancelled',
    className: 'bg-rose-50 text-rose-700 ring-1 ring-rose-100',
  },
  'processing refund': {
    label: 'Processing refund',
    className: 'bg-orange-50 text-orange-700 ring-1 ring-orange-100',
  },
  refund_approved: {
    label: 'Refund approved',
    className: 'bg-green-50 text-green-700 ring-1 ring-green-100',
  },
  refund_rejected: {
    label: 'Refund rejected',
    className: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200',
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
  <div className="flex items-start justify-between gap-4 py-3 border-b border-slate-100 last:border-b-0">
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
      className: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200',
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
        <CircularProgress size={40} className="text-slate-900" />
      </div>
    );
  }

  if (!singleOrder) {
    return (
      <div className="min-h-screen grid place-items-center bg-gradient-to-b from-slate-50 to-white px-4">
        <div className="max-w-md w-full rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h2 className="text-xl font-bold text-slate-900">Order not found</h2>
          <p className="text-sm text-slate-500 mt-2">
            The order you are looking for could not be loaded.
          </p>
          <Link
            href="/user/orders"
            className="inline-flex mt-5 items-center justify-center rounded-full px-5 py-2.5 text-sm font-medium text-slate-900 bg-slate-100 hover:bg-slate-200 transition"
          >
            Back to orders
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-7">
        <div className="flex items-start gap-3 sm:gap-4 mb-6">
          <Link
            href="/user/orders"
            className="shrink-0 w-10 h-10 rounded-full border border-slate-200 bg-white flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition shadow-sm"
            aria-label="Go back"
          >
            <IoIosArrowRoundBack size={22} />
          </Link>

          <div className="min-w-0 flex-1">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 truncate">
                Order #{String(singleOrder?._id || '').slice(-8).toUpperCase()}
              </h1>

              <span
                className={`inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${status.className}`}
              >
                {orderStatus === 'delivered' ? <FiCheckCircle size={12} /> : null}
                {status.label}
              </span>
            </div>

            <p className="mt-1 text-sm text-slate-500">
              Everything about this order, from items to delivery and payment, in one calm view.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-6">
            <section className="rounded-3xl border border-slate-200/70 bg-white/90 overflow-hidden">
              <div className="px-5 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <BsFillBagFill className="text-slate-400" />
                  <h2 className="text-sm sm:text-base font-semibold text-slate-900">
                    Items ordered
                  </h2>
                </div>
                <span className="text-xs text-slate-500">
                  {singleOrder?.items?.length || 0} item(s)
                </span>
              </div>

              <div className="px-5 sm:px-6">
                {singleOrder?.items?.map((item, index) => {
                  const productSubtotal =
                    Number(item.price || 0) * Number(item.quantity || 0);
                  const imageUrl =
                    item.image || 'https://placehold.co/300x300?text=Product';

                  return (
                    <div
                      key={item._id}
                      className={`py-5 flex flex-col sm:flex-row gap-4 sm:gap-5 ${
                        index !== singleOrder.items.length - 1
                          ? 'border-b border-slate-100'
                          : ''
                      }`}
                    >
                      <div className="w-full sm:w-24 h-40 sm:h-24 shrink-0 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                        <img
                          src={imageUrl}
                          alt={item.name}
                          className="w-full h-full object-cover"
                        />
                      </div>

                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <h3 className="text-sm sm:text-base font-medium text-slate-900 line-clamp-2">
                            {item.name}
                          </h3>
                          <p className="mt-1 text-xs sm:text-sm text-slate-500">
                            Unit price: {formatNaira(item.price)}
                          </p>
                        </div>

                        <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                          <div className="flex items-center gap-3 flex-wrap">
                            <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1.5 text-xs sm:text-sm font-medium text-slate-700">
                              Qty: {item.quantity}
                            </span>
                            <span className="text-sm sm:text-base font-semibold text-slate-900">
                              {formatNaira(productSubtotal)}
                            </span>
                          </div>

                          <button
                            onClick={() => handleBuyAgain(item)}
                            className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition w-full sm:w-auto"
                          >
                            <FiShoppingCart size={16} />
                            Buy again
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="rounded-3xl border border-slate-200/70 bg-white/90 overflow-hidden">
              <div className="px-5 sm:px-6 py-4 border-b border-slate-100 flex items-center gap-2">
                <FiMapPin className="text-slate-400" />
                <h2 className="text-sm sm:text-base font-semibold text-slate-900">
                  Delivery information
                </h2>
              </div>

              <div className="px-5 sm:px-6 py-5">
                <div className="space-y-3 text-sm">
                  <div>
                    <p className="text-xs uppercase tracking-wider font-semibold text-slate-400">
                      Shipping to
                    </p>
                    <p className="mt-1 font-medium text-slate-900">{shippingName}</p>
                  </div>

                  <p className="text-slate-700 leading-6">{shippingLine}</p>

                  {shippingCityLine ? (
                    <p className="text-slate-700">{shippingCityLine}</p>
                  ) : null}

                  <div className="pt-4 mt-4 border-t border-slate-100">
                    <p className="text-slate-500">Contact</p>
                    <p className="mt-1 text-slate-900 font-medium">{shippingPhone}</p>
                  </div>
                </div>
              </div>
            </section>
          </div>

          <div className="lg:col-span-4 space-y-6 lg:sticky lg:top-6">
            <section className="rounded-3xl border border-slate-200/70 bg-white/90 overflow-hidden">
              <div className="px-5 sm:px-6 py-4 border-b border-slate-100 flex items-center gap-2">
                <FiTruck className="text-slate-400" />
                <h2 className="text-sm sm:text-base font-semibold text-slate-900">
                  Tracking
                </h2>
              </div>

              <div className="px-5 sm:px-6 py-5 space-y-4">
                <div>
                  <p className="text-xs uppercase tracking-wider text-slate-400 font-semibold mb-2">
                    Tracking number
                  </p>
                  <p className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-center font-mono text-sm font-semibold text-slate-900 break-all">
                    {trackingId}
                  </p>
                </div>

                <Link
                  href={`/user/orders/track/${singleOrder?._id}`}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-slate-900 px-4 py-3 text-sm font-medium text-white hover:bg-slate-800 transition"
                >
                  Track package <FiExternalLink size={14} />
                </Link>

                <div className="pt-2 border-t border-slate-100 flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                    <MdOutlineStorefront size={18} />
                  </div>

                  <div className="min-w-0">
                    <p className="text-xs text-slate-500 font-medium">Merchant</p>
                    <Link
                      href={`/store/${vendorId}`}
                      className="text-sm font-semibold text-indigo-600 hover:underline truncate block"
                    >
                      {singleOrder?.vendorId?.name || 'Official Store'}
                    </Link>
                  </div>
                </div>
              </div>
            </section>

            <section className="rounded-3xl border border-slate-200/70 bg-white/90 overflow-hidden">
              <div className="px-5 sm:px-6 py-4 border-b border-slate-100 flex items-center gap-2">
                <FiCreditCard className="text-slate-400" />
                <h2 className="text-sm sm:text-base font-semibold text-slate-900">
                  Payment summary
                </h2>
              </div>

              <div className="px-5 sm:px-6 py-5">
                <MetaRow
                  label="Cart items total"
                  value={formatNaira(calculatedItemsTotal)}
                />
                <MetaRow
                  label="Delivery logistics"
                  value={formatNaira(deliveryFee)}
                />

                <div className="pt-4 mt-2 border-t border-slate-100 flex items-center justify-between gap-4">
                  <span className="text-sm font-semibold text-slate-900">Total</span>
                  <span className="text-lg font-black text-slate-900">
                    {formatNaira(totalAmount)}
                  </span>
                </div>
              </div>
            </section>

            <section className="rounded-3xl border border-slate-200/70 bg-white/90 overflow-hidden">
              <div className="px-5 sm:px-6 py-4 border-b border-slate-100 flex items-center gap-2">
                <FiClock className="text-slate-400" />
                <h2 className="text-sm sm:text-base font-semibold text-slate-900">
                  Refund policy
                </h2>
              </div>

              <div className="px-5 sm:px-6 py-5 space-y-4">
                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 text-sm text-slate-600 leading-6">
                  {refundMessage}
                  {deliveredAt ? (
                    <div className="mt-2 text-xs text-slate-500">
                      Delivered on {deliveredAt.toLocaleDateString()}
                      {refundDeadline
                        ? ` · Refund ends ${refundDeadline.toLocaleDateString()}`
                        : ''}
                    </div>
                  ) : null}
                </div>

                {canRequestRefund ? (
                  <button
                    onClick={refundHandler}
                    disabled={isRefunding}
                    className="w-full rounded-full border border-rose-200 bg-white px-4 py-3 text-sm font-medium text-rose-600 hover:bg-rose-50 transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isRefunding ? 'Sending request…' : 'Request order refund'}
                  </button>
                ) : (
                  <button
                    disabled
                    className="w-full rounded-full border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-400 cursor-not-allowed"
                  >
                    Refund unavailable
                  </button>
                )}
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderDetails;