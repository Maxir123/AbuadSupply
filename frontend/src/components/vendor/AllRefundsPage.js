import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchSingleOrder, fetchVendorRefundedOrders } from "@/redux/slices/orderSlice";
import Loader from "./layout/Loader";
import { DataTable } from "@/components/ui/data-table";
import { Eye, Search, Undo2, Loader2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

const formatNaira = (amount) => {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 2,
  }).format(amount);
};

const AllRefundsPage = () => {
  const dispatch = useDispatch();
  const { vendorInfo } = useSelector((state) => state.vendors);
  const { orders, singleOrder, isLoading } = useSelector((state) => state.orders);

  const [searchQuery, setSearchQuery] = useState("");
  const [filteredOrders, setFilteredOrders] = useState([]);
  const [openModal, setOpenModal] = useState(false);
  const [isModalLoading, setIsModalLoading] = useState(false);

  useEffect(() => {
    if (vendorInfo?._id) {
      dispatch(fetchVendorRefundedOrders(vendorInfo._id));
    }
  }, [dispatch, vendorInfo?._id]);

  useEffect(() => {
    if (!searchQuery) {
      setFilteredOrders(orders || []);
    } else {
      const lower = searchQuery.toLowerCase();
      const filtered = (orders || []).filter((order) =>
        order._id.toLowerCase().includes(lower) ||
        order.shippingAddress?.fullName?.toLowerCase().includes(lower)
      );
      setFilteredOrders(filtered);
    }
  }, [orders, searchQuery]);

  const handleViewClick = async (orderId) => {
    setIsModalLoading(true);
    await dispatch(fetchSingleOrder(orderId));
    setIsModalLoading(false);
    setOpenModal(true);
  };

  // ─── Desktop columns ──────────────────────────────────────────
  const columns = [
    { accessorKey: "id", header: "Order ID" },
    { accessorKey: "customerName", header: "Customer" },
    {
      accessorKey: "total",
      header: "Total",
      cell: ({ row }) => formatNaira(row.original.total),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        const status = row.original.status;
        let colorClass = "bg-gray-100 text-gray-800 hover:bg-gray-100 border-none";
        if (status === "refund_approved") colorClass = "bg-green-100 text-green-800 hover:bg-green-100 border-none";
        else if (status === "refund_rejected") colorClass = "bg-red-100 text-red-800 hover:bg-red-100 border-none";
        else if (status === "Processing refund") colorClass = "bg-yellow-100 text-yellow-800 hover:bg-yellow-100 border-none";

        const label = status
          ?.replace(/_/g, " ")
          ?.replace(/\b\w/g, (l) => l.toUpperCase());
        return (
          <Badge className={`${colorClass} text-[8px] px-1.5 py-0`}>
            {label}
          </Badge>
        );
      },
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => (
        <Button
          variant="ghost"
          size="icon"
          className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 h-6 w-6"
          onClick={() => handleViewClick(row.original.id)}
          title="View Refund"
        >
          <Eye className="w-5 md:w-4 h-5 md:h-4" />
        </Button>
      ),
    },
  ];

  const rows = filteredOrders.map((order) => ({
    _id: order._id,
    id: order._id,
    customerName: order.shippingAddress?.fullName || "N/A",
    total: order.totalPrice,
    status: order.status,
  }));

  if (isLoading) return <Loader />;

  return (
    <div className="p-1.5 sm:p-2 bg-gray-50/30 min-h-screen space-y-1.5">
      {/* ── Header – ultra compact ── */}
      <Card className="shadow-sm border-gray-200">
        <CardContent className="p-2 flex justify-between items-center flex-wrap gap-1">
          <div className="flex items-center gap-1.5">
            <div className="w-7 h-7 rounded-lg bg-red-50 flex items-center justify-center border border-red-100">
              <Undo2 className="text-red-600" size={14} />
            </div>
            <div>
              <div className="flex items-center gap-1">
                <h1 className="text-sm md:text-xs font-bold tracking-tight text-gray-900">Refunds</h1>
                <Badge variant="secondary" className="bg-red-100 text-red-800 text-[9px] px-2 md:px-1.5 py-0">
                  {orders?.length || 0}
                </Badge>
              </div>
              <p className="text-[8px] text-gray-500">Manage refund requests</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ── Search – compact ── */}
      <Card className="shadow-sm border-gray-200">
        <CardContent className="p-1.5">
          <div className="relative max-w-sm">
            <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-5 md:h-4 md:h-3 w-5 md:w-4 md:w-3 text-gray-400" />
            <Input
              className="pl-6 h-6 text-[9px] bg-gray-50/50 border-gray-200 rounded-lg"
              placeholder="Search by ID or customer..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {/* ── Mobile Card View (visible on small screens) ── */}
      <div className="block sm:hidden space-y-1.5">
        {rows.length === 0 ? (
          <div className="text-center py-6 text-gray-500 text-[9px]">No refund orders found.</div>
        ) : (
          rows.map((order) => (
            <Card key={order._id} className="border-gray-200 shadow-sm">
              <CardContent className="p-2 space-y-1.5">
                <div className="flex justify-between items-start">
                  <div>
                    <div className="text-sm md:text-xs font-mono font-medium text-gray-900 truncate max-w-[140px]">
                      {order.id}
                    </div>
                    <div className="text-[8px] text-gray-500 truncate max-w-[140px]">
                      {order.customerName}
                    </div>
                  </div>
                  <Badge className={`text-[8px] px-1.5 py-0 ${
                    order.status === "refund_approved" ? "bg-green-100 text-green-800" :
                    order.status === "refund_rejected" ? "bg-red-100 text-red-800" :
                    "bg-yellow-100 text-yellow-800"
                  }`}>
                    {order.status?.replace(/_/g, " ")?.replace(/\b\w/g, (l) => l.toUpperCase())}
                  </Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[9px] font-semibold text-gray-900">
                    {formatNaira(order.total)}
                  </span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                    onClick={() => handleViewClick(order._id)}
                  >
                    <Eye className="w-5 md:w-4 md:w-3.5 h-5 md:h-4 md:h-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* ── Desktop Table (hidden on small screens) ── */}
      <div className="hidden sm:block">
        <Card className="shadow-sm border-gray-200 overflow-hidden">
          <DataTable columns={columns} data={rows} searchKey="_id" />
        </Card>
      </div>

      {/* ── Refund Details Modal – compact ── */}
      <Dialog open={openModal} onOpenChange={setOpenModal}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto p-4 sm:p-6 bg-white shadow-2xl rounded-xl border-none">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">Refund Details</DialogTitle>
          </DialogHeader>
          
          <div className="py-4">
            {isModalLoading ? (
              <div className="flex justify-center p-6"><Loader2 className="w-6 h-6 animate-spin text-blue-600" /></div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Order Summary */}
                <Card className="shadow-sm border-gray-200 bg-gray-50/50 md:col-span-2">
                  <CardContent className="p-4">
                    <h3 className="text-sm font-bold text-gray-900 mb-2">Summary</h3>
                    <div className="space-y-2 text-sm md:text-xs">
                      <p><span className="text-gray-500 font-medium">ID:</span> <span className="font-semibold break-all text-gray-900">{singleOrder?._id}</span></p>
                      <div className="flex items-center gap-2 pt-1">
                        <span className="text-gray-500 font-medium">Status:</span>
                        <Badge className={
                          singleOrder?.status === "refund_approved"
                            ? "bg-green-100 text-green-800 text-xs px-2 py-0.5 border-none"
                            : singleOrder?.status === "refund_rejected"
                            ? "bg-red-100 text-red-800 text-xs px-2 py-0.5 border-none"
                            : "bg-yellow-100 text-yellow-800 text-xs px-2 py-0.5 border-none"
                        }>
                          {singleOrder?.status?.replace(/_/g, " ")?.replace(/\b\w/g, (l) => l.toUpperCase())}
                        </Badge>
                      </div>
                      <p><span className="text-gray-500 font-medium">Total:</span> <span className="font-bold text-sm text-gray-900">{singleOrder?.totalPrice ? formatNaira(singleOrder.totalPrice) : "N/A"}</span></p>
                      <p><span className="text-gray-500 font-medium">Created:</span> <span className="text-gray-800">{singleOrder?.createdAt ? new Date(singleOrder.createdAt).toLocaleDateString() : "N/A"}</span></p>
                    </div>
                  </CardContent>
                </Card>

                {/* Shipping Address */}
                <Card className="shadow-sm border-gray-200 bg-gray-50/50">
                  <CardContent className="p-4">
                    <h3 className="text-sm font-bold text-gray-900 mb-2">Shipping</h3>
                    <div className="space-y-2 text-sm md:text-xs text-gray-800">
                      <p className="font-semibold text-gray-900">{singleOrder?.shippingAddress?.fullName}</p>
                      <p>{singleOrder?.shippingAddress?.address}</p>
                      <p>{singleOrder?.shippingAddress?.city}, {singleOrder?.shippingAddress?.postalCode}</p>
                    </div>
                  </CardContent>
                </Card>

                {/* Order Items */}
                <Card className="shadow-sm border-gray-200 bg-gray-50/50">
                  <CardContent className="p-4">
                    <h3 className="text-sm font-bold text-gray-900 mb-2">Items</h3>
                    <div className="space-y-1 divide-y divide-gray-200">
                      {singleOrder?.items?.map((item, idx) => (
                        <div key={idx} className="flex justify-between items-center py-1.5 md:py-1">
                          <p className="text-sm md:text-xs text-gray-700">{item.name} <span className="text-gray-400">x{item.quantity}</span></p>
                          <p className="text-sm md:text-xs font-semibold text-gray-900">{item.price ? formatNaira(item.price) : "N/A"}</p>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Payment Info */}
                <Card className="shadow-none border-gray-200 bg-gray-50/50 md:col-span-2">
                  <CardContent className="p-2 flex flex-wrap justify-between gap-1">
                    <div>
                      <p className="text-[7px] text-gray-500 uppercase">Transaction</p>
                      <p className="text-[8px] font-mono bg-white px-2 md:px-1.5 py-0.5 rounded border inline-block">{singleOrder?.paymentInfo?.transactionId || "N/A"}</p>
                    </div>
                    <div>
                      <p className="text-[7px] text-gray-500 uppercase">Method</p>
                      <Badge variant="outline" className="text-[7px] px-2 md:px-1 py-0 bg-white">{singleOrder?.paymentInfo?.method || "N/A"}</Badge>
                    </div>
                    <div>
                      <p className="text-[7px] text-gray-500 uppercase">Status</p>
                      <Badge className={singleOrder?.paymentInfo?.status?.toLowerCase() === 'completed' || singleOrder?.paymentInfo?.status?.toLowerCase() === 'success' ? 'bg-green-100 text-green-800 text-[7px] px-1 py-0 border-none' : 'bg-yellow-100 text-yellow-800 text-[7px] px-1 py-0 border-none'}>
                        {singleOrder?.paymentInfo?.status || "N/A"}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
          
          <DialogFooter>
            <Button size="sm" className="h-6 text-[9px]" onClick={() => setOpenModal(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AllRefundsPage;
