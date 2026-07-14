import React, { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { format } from 'date-fns';
import { Route, Check, ArrowLeft, X, Loader2 } from 'lucide-react';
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
  if (['cancelled', 'canceled', 'refunded', 'returned'].includes(s)) {
    return { label: s === 'returned' || s === 'refunded' ? 'RETURNED' : 'CANCELED', cat: 'canceled-returned', badge: 'bg-rose-50 text-rose-700 border-rose-200' };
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

const getOrderThumbnail = (order) => {
  const item = order?.items?.[0];
  return item?.product?.images?.[0]?.url || item?.product?.images?.[0] || item?.image || '/images/fallbackImage.jpg';
};

const getOrderItemName = (order) => {
  const item = order?.items?.[0];
  return item?.product?.name || item?.name || 'Unknown Item';
};

const LoadingSpinner = () => (
  <div className="flex items-center justify-center min-h-[40vh]"><Loader2 className="h-6 w-6 animate-spin text-blue-600" /></div>
);

const ErrorSnackbar = ({ open, message, onClose }) => {
  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(onClose, 6000);
    return () => clearTimeout(timer);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div role="alert" className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-full max-w-sm px-2">
      <div className="bg-white border-l-4 border-red-500 text-red-700 p-2 rounded-xl shadow flex items-start gap-2">
        <X className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
        <p className="text-[10px] font-medium flex-1">{message}</p>
        <button onClick={onClose} className="text-gray-400"><X className="h-3 w-3" /></button>
      </div>
    </div>
  );
};

const TABS = [
  { key: 'ongoing-delivered', label: 'ONGOING/DELIVERED' },
  { key: 'canceled-returned', label: 'CANCELED/RETURNED' },
];

const TrackingProgress = ({ status }) => {
  const step = getTrackingStep(status);
  const steps = ['Ordered', 'Shipped', 'Delivered'];
  const isDelivered = step === 2;

  return (
    <div className="flex items-center gap-0.5 max-w-[150px]">
      {steps.map((label, index) => {
        const active = index <= step;
        const last = index === steps.length - 1;
        return (
          <React.Fragment key={index}>
            <div className="flex flex-col items-center">
              <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${active ? (isDelivered && index === 2 ? 'bg-emerald-500 border-emerald-500 text-white' : 'bg-blue-500 border-blue-500 text-white') : 'bg-white border-gray-300'}`}>
                {active && <Check className="w-2.5 h-2.5" />}
              </div>
              <span className={`text-[7px] mt-0.5 ${active ? 'text-blue-600' : 'text-gray-400'}`}>{label}</span>
            </div>
            {!last && <div className={`w-4 h-0.5 ${index < step ? 'bg-blue-500' : 'bg-gray-200'}`} />}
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
      {/* Header – ultra compact */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-2 pt-2 pb-0">
          <div className="flex items-center gap-1.5 mb-1">
            <button onClick={() => router.back()} className="p-0.5 hover:bg-slate-100 rounded-full transition">
              <ArrowLeft className="w-4 h-4 text-slate-700" />
            </button>
            <Route className="text-blue-600 w-4 h-4" />
            <h1 className="text-xs font-semibold text-slate-900">Track Orders</h1>
          </div>
          <div className="flex gap-4 overflow-x-auto hide-scrollbar">
            {TABS.map((tab) => {
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`relative pb-1.5 text-[9px] font-medium transition ${active ? 'text-blue-600' : 'text-slate-500'} whitespace-nowrap`}
                >
                  {tab.label}
                  <span className={`absolute left-0 right-0 -bottom-[1px] h-0.5 rounded-full ${active ? 'bg-blue-600' : 'bg-transparent'}`} />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Order List */}
      <div className="max-w-5xl mx-auto bg-white border-t border-slate-200">
        {filteredOrders.length === 0 ? (
          <div className="py-12 text-center text-[10px] text-slate-500">No orders to track.</div>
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
                <div key={id} className="px-2 py-1.5 hover:bg-slate-50/50 transition">
                  <div className="flex items-start gap-1.5">
                    {/* Image */}
                    <div className="w-12 h-12 shrink-0 overflow-hidden bg-slate-100 rounded-lg border border-slate-200">
                      <img src={thumb} alt={name} className="w-full h-full object-cover" onError={(e) => { e.currentTarget.src = 'https://placehold.co/80x80?text=No+Image'; }} />
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-1">
                        <h3 className="text-[10px] font-medium text-slate-900 truncate leading-4">
                          {name}
                          {extra > 0 && <span className="text-slate-400 font-normal"> +{extra}</span>}
                        </h3>
                        <span className={`text-[7px] px-1 py-0 rounded-full border ${ui.badge} font-semibold whitespace-nowrap`}>{ui.label}</span>
                      </div>

                      <div className="flex items-center gap-1 text-[8px] text-slate-400 mt-0.5">
                        <span>#{orderNum}</span>
                        <span>•</span>
                        <span>{format(new Date(order.createdAt), 'dd MMM yy')}</span>
                      </div>

                      {meta && <p className="text-[7px] text-slate-400 truncate mt-0.5">{meta}</p>}

                      {/* Tracking progress */}
                      <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                        <TrackingProgress status={order.status} />
                        <span className="text-[7px] text-slate-400">{step === 2 ? 'Delivered' : step === 1 ? 'In transit' : 'Processing'}</span>
                      </div>

                      {/* Mobile: address */}
                      <div className="text-[7px] text-slate-400 truncate mt-0.5 block md:hidden">
                        <span className="font-medium text-slate-500">Deliver:</span> {addr}
                      </div>
                    </div>

                    {/* Action */}
                    <div className="shrink-0 flex flex-col items-end gap-0.5">
                      <Link href={`/user/orders/track/${id}`} className="text-blue-600 hover:text-blue-800 text-[8px] font-medium flex items-center gap-0.5">
                        Track <Route className="w-3 h-3" />
                      </Link>
                      <span className="text-[6px] text-slate-400 hidden sm:block">{pay}</span>
                    </div>
                  </div>

                  {/* Desktop address */}
                  <div className="hidden md:block mt-0.5 text-[7px] text-slate-400 truncate pl-[52px]">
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