import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchSingleOrder, fetchVendorRefundedOrders } from "@/redux/slices/orderSlice";
import Loader from "./layout/Loader";
import { DataTable } from "@/components/ui/data-table";
import { Eye, Search, Undo2, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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

// Nigerian Naira formatter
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
  }, [dispatch, vendorInfo]);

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
          <Badge className={colorClass}>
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
          className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 h-8 w-8"
          onClick={() => handleViewClick(row.original.id)}
          title="View Refund"
        >
          <Eye className="w-5 h-5" />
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
    <div className="p-4 sm:p-6 md:p-8 bg-gray-50/30 min-h-screen space-y-6">
      {/* Header Section */}
      <Card className="shadow-sm border-gray-200">
        <CardContent className="p-6 flex justify-between items-center flex-col sm:flex-row gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-red-50 flex items-center justify-center border border-red-100">
              <Undo2 className="text-red-600" size={24} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-gray-900">Refunded Orders</h1>
                <Badge variant="secondary" className="bg-red-100 text-red-800 hover:bg-red-100">
                  {orders?.length || 0}
                </Badge>
              </div>
              <p className="text-sm text-gray-500 mt-1">View and manage refund requests</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Search Section */}
      <Card className="shadow-sm border-gray-200">
        <CardContent className="p-4">
          <div className="relative max-w-md w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              className="pl-9 bg-gray-50/50 border-gray-200"
              placeholder="Search by order ID or customer name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Content: DataTable */}
      <Card className="shadow-sm border-gray-200 overflow-hidden">
        <DataTable columns={columns} data={rows} searchKey="_id" />
      </Card>

      {/* Refund Details Modal */}
      <Dialog open={openModal} onOpenChange={setOpenModal}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">Refund Order Details</DialogTitle>
          </DialogHeader>
          
          <div className="py-4">
            {isModalLoading ? (
              <div className="flex justify-center p-8">
                <Loader2 className="animate-spin h-8 w-8 text-blue-600" />
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6">
                {/* Order Summary */}
                <Card className="shadow-none border-gray-200 bg-gray-50/50">
                  <CardContent className="p-5">
                    <h3 className="font-bold text-gray-900 mb-3">Order Summary</h3>
                    <div className="space-y-2 text-sm">
                      <p><span className="text-gray-500">Order ID:</span> <span className="font-medium">{singleOrder?._id}</span></p>
                      <div className="flex items-center gap-2 pt-1">
                        <span className="text-gray-500">Status:</span>
                        <Badge className={
                          singleOrder?.status === "refund_approved"
                            ? "bg-green-100 text-green-800 hover:bg-green-100 border-none"
                            : singleOrder?.status === "refund_rejected"
                            ? "bg-red-100 text-red-800 hover:bg-red-100 border-none"
                            : "bg-yellow-100 text-yellow-800 hover:bg-yellow-100 border-none"
                        }>
                          {singleOrder?.status?.replace(/_/g, " ")?.replace(/\b\w/g, (char) => char.toUpperCase())}
                        </Badge>
                      </div>
                      <p className="pt-1"><span className="text-gray-500">Total Price:</span> <span className="font-semibold">{singleOrder?.totalPrice ? formatNaira(singleOrder.totalPrice) : "N/A"}</span></p>
                      <p><span className="text-gray-500">Created At:</span> {singleOrder?.createdAt ? new Date(singleOrder.createdAt).toLocaleString() : "N/A"}</p>
                    </div>
                  </CardContent>
                </Card>

                {/* Shipping Address */}
                <Card className="shadow-none border-gray-200 bg-gray-50/50">
                  <CardContent className="p-5">
                    <h3 className="font-bold text-gray-900 mb-3">Shipping Address</h3>
                    <div className="space-y-1 text-sm text-gray-700">
                      <p className="font-medium text-gray-900">{singleOrder?.shippingAddress?.fullName}</p>
                      <p>{singleOrder?.shippingAddress?.address}</p>
                      <p>{singleOrder?.shippingAddress?.city}, {singleOrder?.shippingAddress?.postalCode}</p>
                      <p>{singleOrder?.shippingAddress?.country}</p>
                    </div>
                  </CardContent>
                </Card>

                {/* Order Items */}
                <Card className="shadow-none border-gray-200 bg-gray-50/50">
                  <CardContent className="p-5">
                    <h3 className="font-bold text-gray-900 mb-3">Order Items</h3>
                    <div className="space-y-0 divide-y divide-gray-200">
                      {singleOrder?.items?.map((item, index) => (
                        <div key={index} className="flex justify-between items-center py-3">
                          <p className="text-sm font-medium text-gray-900">
                            {item.name} <span className="text-gray-500 ml-1 font-normal">(x{item.quantity})</span>
                          </p>
                          <p className="text-sm font-semibold text-gray-900">{item.price ? formatNaira(item.price) : "N/A"}</p>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Payment Info */}
                <Card className="shadow-none border-gray-200 bg-gray-50/50">
                  <CardContent className="p-5 flex flex-col sm:flex-row justify-between gap-4">
                    <div>
                      <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Transaction ID</p>
                      <p className="text-sm font-mono text-gray-900 bg-white px-2 py-1 rounded border inline-block">{singleOrder?.paymentInfo?.transactionId || "N/A"}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Method</p>
                      <Badge variant="outline" className="bg-white">{singleOrder?.paymentInfo?.method || "N/A"}</Badge>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Status</p>
                      <Badge className={singleOrder?.paymentInfo?.status?.toLowerCase() === 'completed' || singleOrder?.paymentInfo?.status?.toLowerCase() === 'success' ? 'bg-green-100 text-green-800 border-none' : 'bg-yellow-100 text-yellow-800 border-none'}>
                        {singleOrder?.paymentInfo?.status || "N/A"}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
          
          <DialogFooter>
            <Button onClick={() => setOpenModal(false)} variant="default">
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AllRefundsPage;