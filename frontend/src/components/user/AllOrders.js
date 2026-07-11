import React, { useEffect, useState, useMemo } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { format } from 'date-fns';
import Link from 'next/link';
import { useRouter } from 'next/router';

import { getUserAllOrders } from '@/redux/slices/orderSlice';
import { setOrderItems } from '@/redux/slices/checkoutSlice';

// ----------------------------------------------------------------------
// Helper Components & Functions
// ----------------------------------------------------------------------

const LoadingSpinner = () => (
  <div className="flex items-center justify-center min-h-[400px]" aria-live="polite" aria-busy="true">
    <div
      className="w-10 h-10 border-4 border-gray-200 border-t-indigo-600 rounded-full animate-spin"
      role="status"
      aria-label="Loading orders"
    />
  </div>
);

const ErrorSnackbar = ({ open, message, onClose }) => {
  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(onClose, 6000);
    return () => clearTimeout(timer);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="alert"
      className="fixed bottom-4 left-1/2 transform -translate-x-1/2 z-50 w-full max-w-md px-4"
    >
      <div className="bg-white border-l-4 border-red-500 text-red-700 p-4 rounded-2xl shadow-lg flex items-start gap-3">
        <svg className="h-5 w-5 text-red-500 shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
          <path
            fillRule="evenodd"
            d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
            clipRule="evenodd"
          />
        </svg>
        <p className="text-sm font-medium">{message}</p>
        <button
          onClick={onClose}
          className="ml-auto text-gray-400 hover:text-gray-600 transition-colors"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  );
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

  // Handle Pickups
  if (deliveryType === 'pickup') {
    return 'In-Store Pickup';
  }

  // Handle Campus Shipments
  if (deliveryType === 'campus') {
    const roomInfo = roomNumber ? `Room ${roomNumber}` : '';
    const campusParts = [roomInfo, hostelName, city].filter(Boolean);
    return campusParts.length > 0 ? campusParts.join(', ') : 'Campus details incomplete';
  }

  // Handle External Shipments / Fallbacks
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

const TABS = [
  { key: 'ongoing-delivered', label: 'ONGOING/DELIVERED' },
  { key: 'canceled-returned', label: 'CANCELED/RETURNED' },
];

const AllOrders = () => {
  const router = useRouter();
  const { userInfo } = useSelector((state) => state.user);
  const { orders, isLoading, error } = useSelector((state) => state.orders);
  const dispatch = useDispatch();

  const [hasFetched, setHasFetched] = useState(false);
  const [openSnackbar, setOpenSnackbar] = useState(false);
  const [activeTab, setActiveTab] = useState('ongoing-delivered');

  useEffect(() => {
    if (userInfo?._id && !hasFetched && !isLoading) {
      dispatch(getUserAllOrders(userInfo._id));
      dispatch(setOrderItems([]));
      setHasFetched(true);
    }
  }, [dispatch, userInfo?._id, hasFetched, isLoading]);

  useEffect(() => {
    if (error) setOpenSnackbar(true);
  }, [error]);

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

  const processedOrders = useMemo(() => {
    if (!orders) return [];

    const filtered = orders.filter((order) => {
      const uiState = getOrderUiState(order.status);
      return uiState.category === activeTab;
    });

    return [...filtered].sort((a, b) => {
      const dateA = new Date(a.createdAt).getTime();
      const dateB = new Date(b.createdAt).getTime();
      return dateB - dateA;
    });
  }, [orders, activeTab]);

  if (isLoading) return <LoadingSpinner />;

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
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

            <h1 className="text-2xl md:text-3xl font-semibold text-slate-900">
              Orders
            </h1>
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

      {/* List */}
      <div className="max-w-5xl mx-auto bg-white border-t border-slate-200">
        {processedOrders.length === 0 ? (
          <div className="py-20 text-center text-slate-500">
            No orders found.
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {processedOrders.map((order) => {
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
                  <a className="flex items-center gap-3 md:gap-5 px-4 md:px-6 py-4 md:py-5 hover:bg-slate-50 transition-all duration-200">
                    {/* Image */}
                    <div className="w-[74px] h-[74px] md:w-24 md:h-24 shrink-0 overflow-hidden bg-slate-100 rounded-xl border border-slate-200">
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
                      <h3 className="text-sm md:text-base font-medium text-slate-900 truncate leading-5">
                        {itemName}
                        {extraItemsCount > 0 && (
                          <span className="text-slate-500 font-normal">
                            {' '}
                            + {extraItemsCount} more item{extraItemsCount > 1 ? 's' : ''}
                          </span>
                        )}
                      </h3>

                      <p className="text-xs md:text-sm text-slate-500 mt-1">
                        Order #{orderNumber}
                      </p>

                      {metaStr ? (
                        <p className="text-xs md:text-sm text-slate-500 mt-1 truncate">
                          {metaStr}
                        </p>
                      ) : null}

                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span className={`inline-flex px-2.5 py-1 text-[10px] md:text-xs font-semibold rounded-full border ${uiState.badge}`}>
                          {uiState.label}
                        </span>

                        <span className="text-xs md:text-sm text-slate-700">
                          On {format(new Date(order.createdAt), 'dd-MM-yyyy')}
                        </span>
                      </div>

                      <div className="md:hidden mt-1 text-[11px] text-slate-400 truncate">
                        <span className="font-medium text-slate-500">Pay:</span> {paymentMethodStr}
                      </div>

                      <div className="md:hidden mt-0.5 text-[11px] text-slate-400 truncate">
                        <span className="font-medium text-slate-500">Del:</span> {addressStr}
                      </div>
                    </div>

                    {/* Arrow */}
                    <div className="shrink-0 pl-1">
                      <svg className="w-5 h-5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </div>

                    {/* Desktop extra info */}
                    <div className="hidden md:flex flex-col items-end min-w-[180px] pl-4">
                      <p className="text-xs uppercase tracking-wider text-slate-400 mb-1">Payment</p>
                      <p className="text-sm text-slate-700 font-medium capitalize">{paymentMethodStr}</p>

                      <p className="text-xs uppercase tracking-wider text-slate-400 mt-4 mb-1">Delivery</p>
                      <p className="text-sm text-slate-700 font-medium truncate max-w-[220px] text-right" title={addressStr}>
                        {addressStr}
                      </p>
                    </div>
                  </a>
                </Link>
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

export default AllOrders;