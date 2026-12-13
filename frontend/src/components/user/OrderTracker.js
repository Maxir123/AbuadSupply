/* eslint-disable @next/next/no-img-element */
import React, { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { format } from 'date-fns';
import { Route, Check, ArrowLeft, X, Loader2, ShoppingCart } from 'lucide-react';
import { getUserAllOrders } from '@/redux/slices/orderSlice';

const formatNaira = (amount) =>
  new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 0,
  }).format(amount || 0);

const getTrackingStep = (status) => {
  const s = String(status).toLowerCase();
  if (s === 'delivered') return 2;
  if (['shipped', 'dispatched'].includes(s)) return 1;
  return 0;
};

const getOrderUiState = (dbStatus = '') => {
  const s = String(dbStatus).toLowerCase();
  if (['processing', 'shipped', 'dispatched', 'delivered'].includes(s)) {
    return { label: s === 'delivered' ? 'DELIVERED' : 'ONGOING', cat: 'ongoing-delivered', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
  }
  if (['cancelled', 'canceled', 'failed'].includes(s)) {
    return { label: 'CANCELED', cat: 'canceled', badge: 'bg-rose-50 text-rose-700 border-rose-200' };
  }
  return { label: 'ONGOING', cat: 'ongoing-delivered', badge: 'bg-slate-50 text-slate-700 border-slate-200' };
};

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
    return parts.length ? parts.join(', ') : 'Delivery address incomplete';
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

const getOrderThumbnail = (order) => {
  const item = order?.items?.[0];
  return item?.product?.images?.[0]?.url || item?.product?.images?.[0] || item?.image || '/images/fallbackImage.jpg';
};

const getOrderItemName = (order) => {
  const item = order?.items?.[0];
  return item?.product?.name || item?.name || 'Unknown Item';
};

const LoadingSpinner = () => (
  <div className="flex items-center justify-center min-h-[40vh]">
    <Loader2 className="h-6 w-6 sm:h-8 sm:w-8 md:h-10 md:w-10 animate-spin text-blue-600" />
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
    <div role="alert" className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-full max-w-sm sm:max-w-md px-2">
      <div className="bg-white border-l-4 border-red-500 text-red-700 p-2 sm:p-3 rounded-xl shadow flex items-start gap-2 sm:gap-3">
        <X className="h-5 md:h-4 w-5 md:w-4 sm:h-5 sm:w-5 text-red-500 shrink-0 mt-0.5" />
        <p className="text-[10px] sm:text-xs md:text-sm font-medium flex-1">{message}</p>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
          <X className="h-5 md:h-4 md:h-3 w-5 md:w-4 md:w-3 sm:h-4 sm:w-4" />
        </button>
      </div>
    </div>
  );
};

const TABS = [
  { key: 'ongoing-delivered', label: 'ONGOING/DELIVERED' },
  { key: 'canceled', label: 'CANCELED' },
];

const TrackingProgress = ({ status }) => {
  const step = getTrackingStep(status);
  const steps = ['Ordered', 'Shipped', 'Delivered'];
  const isDelivered = step === 2;

  return (
    <div className="flex items-center gap-0.5 sm:gap-1 max-w-[150px] sm:max-w-[180px] md:max-w-[200px]">
      {steps.map((label, index) => {
        const active = index <= step;
        const last = index === steps.length - 1;
        return (
          <React.Fragment key={index}>
            <div className="flex flex-col items-center">
              <div className={`w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 rounded-full border-2 flex items-center justify-center ${active ? (isDelivered && index === 2 ? 'bg-emerald-500 border-emerald-500 text-white' : 'bg-blue-500 border-blue-500 text-white') : 'bg-white border-gray-300'}`}>
                {active && <Check className="w-2.5 h-2.5 sm:w-3 sm:h-3 md:w-3.5 md:h-3.5" />}
              </div>
              <span className={`text-[7px] sm:text-[8px] md:text-[10px] mt-0.5 ${active ? 'text-blue-600' : 'text-gray-400'}`}>{label}</span>
            </div>
            {!last && <div className={`w-4 h-0.5 sm:w-5 sm:h-0.5 md:w-6 ${index < step ? 'bg-blue-500' : 'bg-gray-200'}`} />}
          </React.Fragment>
        );
      })}
    </div>
  );
};

const OrderTracker = () => {
  const router = useRouter();
  const dispatch = useDispatch();
  const { userInfo } = useSelector((s) => s.user);
  const { orders = [], isLoading, error } = useSelector((s) => s.orders || {});
  const [isClient, setIsClient] = useState(false);
  const [openSnackbar, setOpenSnackbar] = useState(false);
  const [activeTab, setActiveTab] = useState('ongoing-delivered');

  useEffect(() => { setIsClient(true); }, []);
  useEffect(() => { if (userInfo?._id) dispatch(getUserAllOrders(userInfo._id)); }, [dispatch, userInfo?._id]);
  useEffect(() => { if (error) setOpenSnackbar(true); }, [error]);

  const filteredOrders = useMemo(() => {
    if (!orders) return [];
    return [...orders.filter(o => getOrderUiState(o.status).cat === activeTab)]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }, [orders, activeTab]);

  if (!isClient || isLoading) return <LoadingSpinner />;

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header – responsive */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-5xl sm:max-w-6xl md:max-w-7xl mx-auto px-2 sm:px-4 md:px-6 lg:px-8 pt-2 sm:pt-3 md:pt-4 pb-0">
          <div className="flex items-center gap-1.5 sm:gap-2 md:gap-3 mb-1 sm:mb-2">
            <button onClick={() => router.back()} className="p-0.5 sm:p-1 hover:bg-slate-100 rounded-full transition">
              <ArrowLeft className="w-5 md:w-4 h-5 md:h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 text-slate-700" />
            </button>
            <Route className="text-blue-600 w-5 md:w-4 h-5 md:h-4 sm:w-5 sm:h-5 md:w-6 md:h-6" />
            <h1 className="text-sm md:text-xs sm:text-sm md:text-base lg:text-lg font-semibold text-slate-900">Track Orders</h1>
          </div>
          <div className="flex gap-4 sm:gap-6 md:gap-8 overflow-x-auto overscroll-x-contain hide-scrollbar">
            {TABS.map((tab) => {
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`relative pb-1.5 sm:pb-2 md:pb-3 text-[9px] sm:text-xs md:text-sm lg:text-base font-medium transition ${active ? 'text-blue-600' : 'text-slate-500'} whitespace-nowrap`}
                >
                  {tab.label}
                  <span className={`absolute left-0 right-0 -bottom-[1px] h-0.5 sm:h-0.5 md:h-1 rounded-full ${active ? 'bg-blue-600' : 'bg-transparent'}`} />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Order List */}
      <div className="max-w-5xl sm:max-w-6xl md:max-w-7xl mx-auto bg-white border-t border-slate-200">
        {filteredOrders.length === 0 ? (
          <div className="py-8 sm:py-12 md:py-16 lg:py-20 text-center text-[10px] sm:text-xs md:text-sm lg:text-base text-slate-500">
            No orders to track.
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {filteredOrders.map((order) => {
              const id = order?._id || "";
              const ui = getOrderUiState(order.status);
              const thumb = getOrderThumbnail(order);
              const name = getOrderItemName(order);
              const extra = Math.max((order.items?.length || 1) - 1, 0);
              const pay = getPaymentDisplay(order);
              const addr = getAddressDisplay(order.shippingAddress);
              const meta = getItemMeta(order.items?.[0]);
              const orderNum = (order._id || order.id || "00000000").slice(-8).toUpperCase();
              const step = getTrackingStep(order.status);

              return (
                <div key={id} className="px-2 sm:px-3 md:px-4 lg:px-6 py-1.5 md:py-1.5 sm:py-2 md:py-3 lg:py-4 hover:bg-slate-50/50 transition">
                  <div className="flex items-start gap-1.5 sm:gap-2 md:gap-3 lg:gap-4">
                    {/* Image – larger on desktop */}
                    <div className="w-12 h-12 sm:w-14 sm:h-14 md:w-20 md:h-20 lg:w-24 lg:h-24 shrink-0 overflow-hidden bg-slate-100 rounded-lg border border-slate-200">
                      <img
                        src={thumb}
                        alt={name}
                        className="w-full h-full object-cover"
                        onError={(e) => { e.currentTarget.src = 'https://placehold.co/80x80?text=No+Image'; }}
                      />
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-1 sm:gap-2">
                        <h3 className="text-[10px] sm:text-xs md:text-sm lg:text-base font-medium text-slate-900 truncate leading-4 sm:leading-5 md:leading-6">
                          {name}
                          {extra > 0 && <span className="text-slate-400 font-normal"> +{extra}</span>}
                        </h3>
                        <span className={`text-[7px] sm:text-[8px] md:text-[10px] lg:text-xs px-1 sm:px-1.5 md:px-2 lg:px-2.5 py-0 sm:py-0.5 rounded-full border ${ui.badge} font-semibold whitespace-nowrap`}>
                          {ui.label}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 sm:gap-1.5 md:gap-2 text-[8px] sm:text-[10px] md:text-xs lg:text-sm text-slate-400 mt-0.5">
                        <span>#{orderNum}</span>
                        <span>•</span>
                        <span>{format(new Date(order.createdAt), 'dd MMM yy')}</span>
                      </div>

                      {meta && <p className="text-[7px] sm:text-[8px] md:text-[10px] lg:text-xs text-slate-400 truncate mt-0.5">{meta}</p>}

                      {/* Tracking progress */}
                      <div className="mt-1 sm:mt-1.5 flex items-center gap-1.5 sm:gap-2 flex-wrap">
                        <TrackingProgress status={order.status} />
                        <span className="text-[7px] sm:text-[8px] md:text-[10px] lg:text-xs text-slate-400">
                          {step === 2 ? 'Delivered' : step === 1 ? 'In transit' : 'Processing'}
                        </span>
                      </div>

                      {/* Mobile: address */}
                      <div className="text-[7px] sm:text-[8px] md:text-[10px] lg:text-xs text-slate-400 truncate mt-0.5 block md:hidden">
                        <span className="font-medium text-slate-500">Deliver:</span> {addr}
                      </div>
                    </div>

                    {/* Action */}
                    <div className="shrink-0 flex flex-col items-end gap-1 sm:gap-1.5">
                      <Link href={`/user/orders/track/${id}`} className="text-blue-600 hover:text-blue-800 text-[8px] sm:text-[10px] md:text-xs lg:text-sm font-medium flex items-center gap-0.5">
                        Track <Route className="w-5 md:w-4 md:w-3 h-5 md:h-4 md:h-3 sm:w-3.5 sm:h-3.5" />
                      </Link>
                      <button 
                        onClick={() => {
                          const targetId = order?.items?.[0]?.productId || order?.items?.[0]?._id;
                          if (targetId) router.push(`/deals/${targetId}`);
                        }}
                        className="text-orange-600 hover:text-orange-800 text-[8px] sm:text-[10px] md:text-xs lg:text-sm font-medium flex items-center gap-0.5"
                      >
                        Buy again <ShoppingCart className="w-5 md:w-4 md:w-3 h-5 md:h-4 md:h-3 sm:w-3.5 sm:h-3.5" />
                      </button>
                      <span className="text-[6px] sm:text-[7px] md:text-[8px] lg:text-[10px] text-slate-400 hidden sm:block mt-0.5">{pay}</span>
                    </div>
                  </div>

                  {/* Desktop address */}
                  <div className="hidden md:block mt-0.5 sm:mt-1 text-[7px] sm:text-[8px] md:text-[10px] lg:text-xs text-slate-400 truncate pl-[52px] sm:pl-[60px] md:pl-[84px] lg:pl-[100px]">
                    <span className="font-medium text-slate-500">Delivery:</span> {addr}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ErrorSnackbar open={openSnackbar} message={error?.message || 'Failed to load orders.'} onClose={() => setOpenSnackbar(false)} />
      <style>{`.hide-scrollbar::-webkit-scrollbar{display:none}.hide-scrollbar{-ms-overflow-style:none;scrollbar-width:none}`}</style>
    </div>
  );
};

export default OrderTracker;