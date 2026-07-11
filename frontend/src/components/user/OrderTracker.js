import React, { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { format } from 'date-fns';
import { MdTrackChanges, MdLocalShipping, MdCheckCircle, MdHourglassEmpty } from 'react-icons/md';

import { getUserAllOrders } from '@/redux/slices/orderSlice';

// ----------------------------------------------------------------------
// Helper Functions
// ----------------------------------------------------------------------

const formatNaira = (amount) =>
  new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 0,
  }).format(amount || 0);

// Get tracking step index (0 = Ordered, 1 = Shipped, 2 = Delivered)
const getTrackingStep = (status) => {
  const s = String(status).toLowerCase();
  if (s === 'delivered') return 2;
  if (['shipped', 'dispatched'].includes(s)) return 1;
  return 0; // processing or any other
};

// Status -> tab category (same as before)
const getOrderUiState = (dbStatus = '') => {
  const statusStr = String(dbStatus).toLowerCase();
  if (['processing', 'shipped', 'dispatched', 'delivered'].includes(statusStr)) {
    return {
      label: statusStr === 'delivered' ? 'DELIVERED' : 'ONGOING',
      category: 'ongoing-delivered',
      badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    };
  }
  if (['cancelled', 'canceled', 'refunded', 'returned'].includes(statusStr)) {
    return {
      label: statusStr === 'returned' || statusStr === 'refunded' ? 'RETURNED' : 'CANCELED',
      category: 'canceled-returned',
      badge: 'bg-rose-50 text-rose-700 border-rose-200',
    };
  }
  return {
    label: 'ONGOING',
    category: 'ongoing-delivered',
    badge: 'bg-slate-50 text-slate-700 border-slate-200',
  };
};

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
  if (deliveryType === 'pickup') return 'In-Store Pickup';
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
  const size = item.size || item.selectedSize || item.variantSize || item?.variant?.size || item?.attributes?.size;
  if (size) return `Size: ${size}`;
  const variation = item.variation || item.selectedVariation || item.variant || item?.attributes?.variation || item?.attributes?.variant;
  if (variation) return `Variation: ${variation}`;
  return '';
};

const getOrderThumbnail = (order) => {
  const item = order?.items?.[0];
  return item?.product?.images?.[0]?.url || item?.product?.images?.[0] || item?.image || '/images/fallbackImage.jpg';
};

const getOrderItemName = (order) => {
  const item = order?.items?.[0];
  return item?.product?.name || item?.name || 'Unknown Item';
};

// ----------------------------------------------------------------------
// Loading Spinner
// ----------------------------------------------------------------------
const LoadingSpinner = () => (
  <div className="flex items-center justify-center min-h-[400px]" aria-live="polite" aria-busy="true">
    <div className="w-10 h-10 border-4 border-gray-200 border-t-indigo-600 rounded-full animate-spin" role="status" aria-label="Loading orders" />
  </div>
);

// ----------------------------------------------------------------------
// Error Snackbar
// ----------------------------------------------------------------------
const ErrorSnackbar = ({ open, message, onClose }) => {
  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(onClose, 6000);
    return () => clearTimeout(timer);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div role="alert" className="fixed bottom-4 left-1/2 transform -translate-x-1/2 z-50 w-full max-w-md px-4">
      <div className="bg-white border-l-4 border-red-500 text-red-700 p-4 rounded-2xl shadow-lg flex items-start gap-3">
        <svg className="h-5 w-5 text-red-500 shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
        </svg>
        <p className="text-sm font-medium">{message}</p>
        <button onClick={onClose} className="ml-auto text-gray-400 hover:text-gray-600 transition-colors">
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  );
};

// ----------------------------------------------------------------------
// TABS
// ----------------------------------------------------------------------
const TABS = [
  { key: 'ongoing-delivered', label: 'ONGOING/DELIVERED' },
  { key: 'canceled-returned', label: 'CANCELED/RETURNED' },
];

// ----------------------------------------------------------------------
// Tracking Progress Component
// ----------------------------------------------------------------------
const TrackingProgress = ({ status }) => {
  const step = getTrackingStep(status);
  const steps = ['Ordered', 'Shipped', 'Delivered'];
  const isDelivered = step === 2;

  return (
    <div className="flex items-center w-full max-w-[200px]">
      {steps.map((label, index) => {
        const isActive = index <= step;
        const isLast = index === steps.length - 1;
        return (
          <React.Fragment key={index}>
            <div className="flex flex-col items-center">
              <div
                className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                  isActive
                    ? isDelivered && index === 2
                      ? 'bg-emerald-500 border-emerald-500 text-white'
                      : 'bg-indigo-500 border-indigo-500 text-white'
                    : 'bg-white border-gray-300'
                }`}
              >
                {isActive && (
                  <MdCheckCircle className={isDelivered && index === 2 ? 'text-white' : 'text-white'} size={12} />
                )}
              </div>
              <span className={`text-[8px] mt-0.5 font-medium ${isActive ? 'text-indigo-600' : 'text-gray-400'}`}>
                {label}
              </span>
            </div>
            {!isLast && (
              <div className={`flex-1 h-0.5 mx-1 ${index < step ? 'bg-indigo-500' : 'bg-gray-200'}`} />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};

// ----------------------------------------------------------------------
// Main Component
// ----------------------------------------------------------------------
const OrderTracker = () => {
  const router = useRouter();
  const dispatch = useDispatch();
  const { userInfo } = useSelector((state) => state.user);
  const { orders = [], isLoading, error } = useSelector((state) => state.orders || {});

  const [isClient, setIsClient] = useState(false);
  const [openSnackbar, setOpenSnackbar] = useState(false);
  const [activeTab, setActiveTab] = useState('ongoing-delivered');

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (userInfo?._id) {
      dispatch(getUserAllOrders(userInfo._id));
    }
  }, [dispatch, userInfo?._id]);

  useEffect(() => {
    if (error) setOpenSnackbar(true);
  }, [error]);

  const filteredOrders = useMemo(() => {
    if (!orders) return [];
    const list = orders.filter((order) => {
      const uiState = getOrderUiState(order.status);
      return uiState.category === activeTab;
    });
    return [...list].sort((a, b) => {
      const dateA = new Date(a.createdAt).getTime();
      const dateB = new Date(b.createdAt).getTime();
      return dateB - dateA;
    });
  }, [orders, activeTab]);

  if (!isClient || isLoading) {
    return <LoadingSpinner />;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header – Tracking specific */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 md:px-8 pt-4 pb-0">
          <div className="flex items-center gap-3 mb-4">
            <button
              onClick={() => router.back()}
              className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-slate-100 transition-colors"
              aria-label="Go back"
            >
              <svg className="w-6 h-6 text-slate-900" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <div className="flex items-center gap-2">
              <MdTrackChanges className="text-indigo-600" size={28} />
              <h1 className="text-2xl md:text-3xl font-semibold text-slate-900">Track My Orders</h1>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex items-center justify-between gap-6 md:gap-10 overflow-x-auto hide-scrollbar">
            {TABS.map((tab) => {
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`relative pb-4 whitespace-nowrap text-sm md:text-base font-medium transition-colors ${
                    active ? 'text-indigo-600' : 'text-slate-500'
                  }`}
                >
                  {tab.label}
                  <span
                    className={`absolute left-0 right-0 -bottom-[1px] h-0.5 rounded-full ${
                      active ? 'bg-indigo-600' : 'bg-transparent'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Order List with Tracking Progress */}
      <div className="max-w-5xl mx-auto bg-white border-t border-slate-200">
        {filteredOrders.length === 0 ? (
          <div className="py-20 text-center text-slate-500">No orders to track.</div>
        ) : (
          <div className="divide-y divide-slate-200">
            {filteredOrders.map((order) => {
              const orderId = order?._id || "";
              const uiState = getOrderUiState(order.status);
              const thumbnail = getOrderThumbnail(order);
              const itemName = getOrderItemName(order);
              const extraItemsCount = Math.max((order.items?.length || 1) - 1, 0);
              const paymentMethodStr = getPaymentDisplay(order);
              const addressStr = getAddressDisplay(order.shippingAddress);
              const metaStr = getItemMetaDisplay(order.items?.[0]);
              const orderNumber = (order._id || order.id || "00000000").slice(-8).toUpperCase();
              const trackingStep = getTrackingStep(order.status);

              return (
                <div key={orderId} className="px-4 md:px-6 py-4 md:py-5 hover:bg-slate-50/50 transition-all duration-200">
                  <div className="flex items-start gap-3 md:gap-5">
                    {/* Thumbnail */}
                    <div className="w-[74px] h-[74px] md:w-24 md:h-24 shrink-0 overflow-hidden bg-slate-100 rounded-xl border border-slate-200">
                      <img
                        src={thumbnail}
                        alt={itemName}
                        className="w-full h-full object-cover"
                        onError={(e) => { e.currentTarget.src = 'https://placehold.co/120x120?text=No+Image'; }}
                      />
                    </div>

                    {/* Main content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-start justify-between gap-1">
                        <h3 className="text-sm md:text-base font-medium text-slate-900 truncate leading-5">
                          {itemName}
                          {extraItemsCount > 0 && (
                            <span className="text-slate-500 font-normal">
                              {' '}+ {extraItemsCount} more item{extraItemsCount > 1 ? 's' : ''}
                            </span>
                          )}
                        </h3>
                        <span className={`inline-flex px-2.5 py-1 text-[10px] md:text-xs font-semibold rounded-full border ${uiState.badge}`}>
                          {uiState.label}
                        </span>
                      </div>

                      <p className="text-xs md:text-sm text-slate-500 mt-1">
                        Order #{orderNumber} · {format(new Date(order.createdAt), 'dd-MM-yyyy')}
                      </p>

                      {metaStr && (
                        <p className="text-xs md:text-sm text-slate-500 mt-1 truncate">{metaStr}</p>
                      )}

                      {/* Tracking Progress Bar */}
                      <div className="mt-3 flex items-center gap-3 flex-wrap">
                        <TrackingProgress status={order.status} />
                        <span className="text-[10px] md:text-xs text-slate-400">
                          {trackingStep === 2 ? 'Delivered' : trackingStep === 1 ? 'In transit' : 'Processing'}
                        </span>
                      </div>

                      {/* Mobile: Delivery address */}
                      <div className="md:hidden mt-2 text-[11px] text-slate-400 truncate">
                        <span className="font-medium text-slate-500">Deliver to:</span> {addressStr}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="shrink-0 flex flex-col items-end gap-2">
                      <Link href={`/user/orders/track/${orderId}`} passHref legacyBehavior>
                        <a className="text-indigo-600 hover:text-indigo-800 text-sm font-medium flex items-center gap-1 transition-colors">
                          Track <MdTrackChanges size={16} />
                        </a>
                      </Link>
                      <span className="text-[10px] text-slate-400 hidden md:block">
                        {paymentMethodStr}
                      </span>
                    </div>
                  </div>

                  {/* Desktop: Delivery address below */}
                  <div className="hidden md:block mt-2 text-xs text-slate-400 truncate pl-[98px]">
                    <span className="font-medium text-slate-500">Delivery:</span> {addressStr}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ErrorSnackbar
        open={openSnackbar}
        message={error?.message || 'Failed to load orders. Please try again.'}
        onClose={() => setOpenSnackbar(false)}
      />

      <style dangerouslySetInnerHTML={{
        __html: `
          .hide-scrollbar::-webkit-scrollbar { display: none; }
          .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        `
      }} />
    </div>
  );
};

export default OrderTracker;