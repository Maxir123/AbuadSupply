import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import Link from "next/link";
import Image from "next/image";
import {
  MdTrackChanges,
  MdSearch,
  MdLocalShipping,
  MdReceiptLong,
} from "react-icons/md";
import {
  Alert,
  Card,
  CardContent,
  CircularProgress,
  InputBase,
  Paper,
  Typography,
} from "@mui/material";

import { getUserAllOrders } from "@/redux/slices/orderSlice";

// Format Nigerian Naira
const formatNaira = (amount) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 0,
  }).format(amount || 0);

// Status config
const statusConfig = {
  processing: { label: "Processing", bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-200" },
  shipped: { label: "Shipped", bg: "bg-sky-50", text: "text-sky-700", border: "border-sky-200" },
  delivered: { label: "Delivered", bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200" },
  cancelled: { label: "Cancelled", bg: "bg-rose-50", text: "text-rose-700", border: "border-rose-200" },
  refunded: { label: "Refunded", bg: "bg-zinc-50", text: "text-zinc-700", border: "border-zinc-200" },
  "processing refund": { label: "Refund Processing", bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-200" },
  refund_approved: { label: "Refund Approved", bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200" },
  refund_rejected: { label: "Refund Rejected", bg: "bg-rose-50", text: "text-rose-700", border: "border-rose-200" },
};

// Helpers
const getOrderStatus = (order) => (order?.status || "processing").toLowerCase();
const getOrderImage = (order) => {
  const item = order?.items?.[0];
  return item?.product?.images?.[0]?.url || item?.product?.images?.[0] || item?.image || "/images/fallbackImage.jpg";
};
const getVendorName = (order) => {
  const item = order?.items?.[0];
  return item?.product?.vendor?.name || item?.product?.brand?.name || item?.vendorName || "Campus Merchant";
};

const OrderTracker = () => {
  const dispatch = useDispatch();
  const { userInfo } = useSelector((state) => state.user);
  const { orders = [], isLoading, error } = useSelector((state) => state.orders || {});

  const [isClient, setIsClient] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [sortBy, setSortBy] = useState("newest");

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (userInfo?._id) {
      dispatch(getUserAllOrders(userInfo._id));
    }
  }, [dispatch, userInfo?._id]);

  const orderStats = useMemo(() => {
    const safeOrders = Array.isArray(orders) ? orders : [];
    return {
      total: safeOrders.length,
      delivered: safeOrders.filter((o) => getOrderStatus(o) === "delivered").length,
      active: safeOrders.filter((o) => ["processing", "shipped"].includes(getOrderStatus(o))).length,
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    let list = Array.isArray(orders) ? [...orders] : [];
    if (filter !== "all") {
      list = list.filter((o) => getOrderStatus(o) === filter);
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter((o) => {
        const id = String(o?._id || "").toLowerCase();
        const vendor = getVendorName(o).toLowerCase();
        return id.includes(q) || vendor.includes(q);
      });
    }
    list.sort((a, b) => {
      const da = new Date(a?.createdAt || a?.updatedAt || 0).getTime();
      const db = new Date(b?.createdAt || b?.updatedAt || 0).getTime();
      return sortBy === "newest" ? db - da : da - db;
    });
    return list;
  }, [orders, filter, search, sortBy]);

  if (!isClient || isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] bg-slate-50 gap-2">
        <CircularProgress color="primary" size={40} />
        <span className="text-xs text-slate-400 font-medium tracking-wide">Loading...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <Alert severity="error" variant="filled" className="rounded-2xl">
          {error || "An error occurred."}
        </Alert>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white px-3 py-3 sm:px-4 font-sans">
      <div className="mx-auto max-w-7xl">
        {/* Minimal header */}
        <div className="mb-4 rounded-2xl border border-white/60 bg-white/80 p-3 shadow-sm backdrop-blur sm:p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
                Your Orders
              </h1>
              <p className="text-xs text-slate-500">Track and manage</p>
            </div>
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              <StatCard label="Total" value={orderStats.total} icon={<MdReceiptLong />} />
              <StatCard label="Active" value={orderStats.active} icon={<MdLocalShipping />} />
              <StatCard label="Delivered" value={orderStats.delivered} icon={<MdTrackChanges />} />
            </div>
          </div>

          {/* Search & filters - compact */}
          <div className="mt-3 grid gap-2 lg:grid-cols-[1fr_auto_auto]">
            <Paper
              elevation={0}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1 focus-within:border-slate-400"
            >
              <MdSearch className="text-slate-400 shrink-0" size={16} />
              <InputBase
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search ID or vendor..."
                className="w-full text-xs"
              />
            </Paper>

            <Paper elevation={0} className="rounded-xl border border-slate-200 px-2 py-1 flex items-center bg-white">
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="h-8 rounded-lg bg-transparent px-2 text-xs font-medium text-slate-700 outline-none cursor-pointer appearance-none pr-5 bg-[url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%2364748B%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.5-12.8z%22%2F%3E%3C%2Fsvg%3E')] bg-[length:8px_auto] bg-[right_8px_center] bg-no-repeat"
              >
                <option value="all">All</option>
                <option value="processing">Processing</option>
                <option value="shipped">Shipped</option>
                <option value="delivered">Delivered</option>
                <option value="cancelled">Cancelled</option>
                <option value="refunded">Refunded</option>
              </select>
            </Paper>

            <Paper elevation={0} className="rounded-xl border border-slate-200 px-2 py-1 flex items-center bg-white">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="h-8 rounded-lg bg-transparent px-2 text-xs font-medium text-slate-700 outline-none cursor-pointer appearance-none pr-5 bg-[url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%2364748B%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.5-12.8z%22%2F%3E%3C%2Fsvg%3E')] bg-[length:8px_auto] bg-[right_8px_center] bg-no-repeat"
              >
                <option value="newest">Newest</option>
                <option value="oldest">Oldest</option>
              </select>
            </Paper>
          </div>
        </div>

        {/* Compact order list */}
        <div className="space-y-1.5">
          {filteredOrders.length > 0 ? (
            filteredOrders.map((order) => {
              const statusKey = getOrderStatus(order);
              const config = statusConfig[statusKey] || statusConfig.processing;
              const orderId = order?._id || "";
              const total = order?.totalPrice || 0;
              const orderDate = order?.createdAt
                ? new Date(order.createdAt).toLocaleDateString("en-NG", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })
                : "Recent";
              const vendorName = getVendorName(order);
              const imageUrl = getOrderImage(order);

              return (
                <Link href={`/user/orders/track/${orderId}`} key={orderId} passHref legacyBehavior>
                  <a className="block transition-transform duration-150 hover:scale-[1.005]">
                    <Card
                      sx={{
                        borderRadius: 3,
                        border: "1px solid",
                        borderColor: "slate.100",
                        boxShadow: "0 1px 4px rgba(15, 23, 42, 0.04)",
                        overflow: "hidden",
                        cursor: "pointer",
                        "&:hover": {
                          boxShadow: "0 4px 12px rgba(15, 23, 42, 0.06)",
                        },
                      }}
                    >
                      <CardContent sx={{ p: { xs: 1.5, sm: 2 } }}>
                        <div className="flex items-center gap-3">
                          {/* Image */}
                          <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-slate-50 border border-slate-100 sm:h-16 sm:w-16">
                            <Image
                              src={imageUrl}
                              alt="Order item"
                              fill
                              sizes="(max-width: 640px) 56px, 64px"
                              unoptimized
                              className="object-cover"
                            />
                          </div>

                          {/* Info */}
                          <div className="flex flex-1 flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5 min-w-0">
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <Typography variant="body2" sx={{ fontWeight: 700, fontSize: "0.75rem", letterSpacing: "-0.01em" }}>
                                  #{orderId.slice(-8).toUpperCase()}
                                </Typography>
                                <span className={`text-[8px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded border ${config.bg} ${config.text} ${config.border}`}>
                                  {config.label}
                                </span>
                              </div>
                              <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500, fontSize: "0.65rem" }}>
                                {vendorName}
                              </Typography>
                              <Typography variant="caption" color="text.secondary" sx={{ display: "block", fontSize: "0.55rem" }}>
                                {orderDate}
                              </Typography>
                            </div>

                            <div className="flex items-center gap-2 sm:flex-col sm:items-end">
                              <Typography variant="h6" sx={{ fontWeight: 800, fontSize: "0.85rem", color: "slate.900" }}>
                                {formatNaira(total)}
                              </Typography>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </a>
                </Link>
              );
            })
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center shadow-xs">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-50 border border-slate-100 text-slate-400">
                <MdTrackChanges size={22} />
              </div>
              <h3 className="text-sm font-bold text-slate-900">No orders found</h3>
              <p className="mx-auto mt-1 text-xs text-slate-400">Try adjusting search or filter.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Compact stats card
const StatCard = ({ label, value, icon }) => (
  <div className="rounded-xl border border-slate-100 bg-white p-2 shadow-xs flex items-center justify-between transition-all hover:border-slate-200">
    <div>
      <p className="text-[8px] font-bold uppercase tracking-wider text-slate-400">{label}</p>
      <p className="mt-0.5 text-lg font-black text-slate-900 tracking-tight">{value}</p>
    </div>
    <div className="rounded-lg bg-slate-50 border border-slate-100 p-1.5 text-slate-500 shrink-0">{icon}</div>
  </div>
);

export default OrderTracker;