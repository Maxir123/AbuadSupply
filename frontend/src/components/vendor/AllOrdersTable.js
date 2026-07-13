import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { useDispatch, useSelector } from "react-redux";
import { Trash2, Eye, Search, PackageOpen, AlertCircle } from "lucide-react";
import { DataTable } from "@/components/ui/data-table";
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
  DialogDescription,
} from "@/components/ui/dialog";

import {
  updateOrderStatus,
  fetchVendorOrders,
  deleteOrder,
} from "../../redux/slices/orderSlice";
import Loader from "./layout/Loader";

const formatNaira = (amount) => {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 0,
  }).format(amount || 0);
};

const getDisplayAddress = (shippingAddress) => {
  if (!shippingAddress) return "N/A";

  if (shippingAddress.deliveryType === "campus") {
    const hostel = shippingAddress.hostelName || "Campus Hostel";
    const room = shippingAddress.roomNumber ? `Room ${shippingAddress.roomNumber}` : "";
    const phone = shippingAddress.phoneNumber ? `Phone: ${shippingAddress.phoneNumber}` : "";
    return [hostel, room, phone].filter(Boolean).join(" • ");
  }

  const address = shippingAddress.address || "";
  const city = shippingAddress.city || "";
  const postalCode = shippingAddress.postalCode || "";
  const country = shippingAddress.country || "";
  return [address, city, postalCode, country].filter(Boolean).join(", ");
};

const AllOrdersTable = () => {
  const dispatch = useDispatch();
  const { orders, isLoading } = useSelector((state) => state.orders);
  const { vendorInfo } = useSelector((state) => state.vendors);

  const [filteredOrders, setFilteredOrders] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [openModal, setOpenModal] = useState(false);
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [selectedOrderData, setSelectedOrderData] = useState(null);

  useEffect(() => {
    if (vendorInfo?._id) {
      dispatch(fetchVendorOrders(vendorInfo._id));
    }
  }, [dispatch, vendorInfo]);

  useEffect(() => {
    let filtered = [...(orders || [])];

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter((order) => {
        const customerName = order?.shippingAddress?.fullName?.toLowerCase() || "";
        const orderId = order?._id?.toLowerCase() || "";
        const status = order?.status?.toLowerCase() || "";
        const address = getDisplayAddress(order?.shippingAddress).toLowerCase();
        return (
          customerName.includes(q) ||
          orderId.includes(q) ||
          status.includes(q) ||
          address.includes(q)
        );
      });
    }

    setFilteredOrders(filtered);
  }, [orders, searchQuery]);

  const handleStatusChange = async (orderId, status) => {
    try {
      const result = await dispatch(
        updateOrderStatus({
          orderId,
          status,
          vendorId: vendorInfo?._id,
        })
      );

      if (result.type === "orders/updateOrderStatus/fulfilled") {
        toast.success(result.payload?.message || "Order status updated");
        dispatch(fetchVendorOrders(vendorInfo._id));
      } else {
        toast.error(result.payload?.message || "Failed to update order status");
      }
    } catch (error) {
      toast.error("An error occurred while updating the order status.");
    }
  };

  const handleDeleteConfirmation = (orderId) => {
    setSelectedOrderId(orderId);
    setOpenDeleteDialog(true);
  };

  const handleDeleteOrder = async () => {
    if (!selectedOrderId) return;
    try {
      const result = await dispatch(
        deleteOrder({ orderId: selectedOrderId, vendorId: vendorInfo?._id })
      );
      if (result.type === "orders/deleteOrder/fulfilled") {
        toast.success("Order deleted!");
        dispatch(fetchVendorOrders(vendorInfo._id));
      } else {
        toast.error(result.payload?.message || "Failed to delete order.");
      }
    } catch (error) {
      toast.error("An error occurred while deleting the order.");
    }
    setOpenDeleteDialog(false);
  };

  const handlePreviewClick = (orderId) => {
    const orderData = orders.find(o => o._id === orderId);
    setSelectedOrderData(orderData);
    setOpenModal(true);
  };

  const getStatusBadge = (status) => {
    switch(status) {
      case "delivered": return <Badge className="bg-green-100 text-green-800 hover:bg-green-100 border-none">Delivered</Badge>;
      case "cancelled": return <Badge variant="destructive" className="border-none">Cancelled</Badge>;
      case "returned": return <Badge variant="outline" className="text-orange-600 border-orange-200 bg-orange-50">Returned</Badge>;
      case "processing": return <Badge variant="outline" className="text-blue-600 border-blue-200 bg-blue-50">Processing</Badge>;
      case "out_for_delivery": return <Badge variant="outline" className="text-indigo-600 border-indigo-200 bg-indigo-50">Out for Delivery</Badge>;
      default: return <Badge variant="outline" className="text-yellow-600 border-yellow-200 bg-yellow-50">{status?.replace('_', ' ')}</Badge>;
    }
  };

  const columns = [
    { 
      accessorKey: "image", 
      header: "Item", 
      cell: ({ row }) => (
        <div className="flex items-center justify-center w-10">
          {row.original.image ? (
            <img src={row.original.image} alt="Item" className="w-9 h-9 object-cover rounded-md shadow-sm border border-gray-100" />
          ) : (
            <div className="w-9 h-9 bg-gray-100 border border-gray-200 rounded-md" />
          )}
        </div>
      ),
    },
    { accessorKey: "customerName", header: "Customer Name" },
    {
      accessorKey: "totalAmount",
      header: "Total Amount",
      cell: ({ row }) => (
        <span className="font-semibold text-gray-900">
          {formatNaira(row.original.totalAmount)}
        </span>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <select
          value={row.original.status}
          onChange={(e) => handleStatusChange(row.original._id, e.target.value)}
          className="border border-gray-200 rounded-md px-2 py-1.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
        >
          <option value="pending_acceptance">Pending Acceptance</option>
          <option value="accepted">Accepted</option>
          <option value="processing">Processing</option>
          <option value="out_for_delivery">Out for Delivery</option>
          <option value="delivered">Delivered</option>
          <option value="completed">Completed</option>
          <option value="rejected_by_vendor">Rejected</option>
          <option value="cancelled">Cancelled</option>
          <option value="returned">Returned</option>
          <option value="refunded">Refunded</option>
        </select>
      ),
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => (
        <div className="flex gap-2 justify-end items-center pr-4">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
            onClick={() => handlePreviewClick(row.original._id)}
          >
            <Eye size={16} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-red-500 hover:text-red-600 hover:bg-red-50"
            onClick={() => handleDeleteConfirmation(row.original._id)}
          >
            <Trash2 size={16} />
          </Button>
        </div>
      ),
    },
  ];

  const rows = filteredOrders.map((order) => ({
    _id: order._id,
    image: order.items && order.items.length > 0 ? order.items[0].image : "",
    customerName: order.shippingAddress?.fullName || "N/A",
    totalAmount: order.subtotal || 0,
    subtotal: order.subtotal || 0,
    address: getDisplayAddress(order.shippingAddress),
    status: order.status,
  }));

  if (isLoading) return <Loader />;

  return (
    <div className="p-4 sm:p-6 md:p-8 bg-gray-50/30 min-h-screen space-y-6">
      
      <Card className="shadow-sm border-gray-200">
        <CardContent className="p-6 flex justify-between items-center flex-col sm:flex-row gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center border border-blue-100">
              <PackageOpen className="text-blue-600" size={24} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-gray-900">Orders</h1>
                <Badge variant="secondary" className="bg-blue-100 text-blue-800 hover:bg-blue-100">
                  {orders?.length || 0}
                </Badge>
              </div>
              <p className="text-sm text-gray-500 mt-1">Manage and track all customer orders</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-sm border-gray-200">
        <CardContent className="p-4">
          <div className="relative max-w-md w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              className="pl-9 bg-gray-50/50 border-gray-200"
              placeholder="Search by order ID, customer name, status..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-sm border-gray-200 overflow-hidden">
        <DataTable columns={columns} data={rows} searchKey="_id" />
      </Card>

      {/* View Order Modal */}
      <Dialog open={openModal} onOpenChange={setOpenModal}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-center">Order Details</DialogTitle>
          </DialogHeader>
          
          {selectedOrderData && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
              <Card className="shadow-none border-gray-200 bg-gray-50/50">
                <CardContent className="p-5">
                  <h3 className="font-bold text-gray-900 mb-3">General Information</h3>
                  <div className="space-y-2 text-sm">
                    <p><span className="text-gray-500">Order ID:</span> <span className="font-medium text-gray-900 break-all">{selectedOrderData._id}</span></p>
                    <div className="flex items-center gap-2 pt-1">
                      <span className="text-gray-500">Status:</span>
                      {getStatusBadge(selectedOrderData.status)}
                    </div>
                    <p className="pt-1"><span className="text-gray-500">Total Amount:</span> <span className="font-semibold text-gray-900">{formatNaira(selectedOrderData.subtotal || 0)}</span></p>
                    <p><span className="text-gray-500">Created:</span> {selectedOrderData.createdAt ? new Date(selectedOrderData.createdAt).toLocaleString() : "N/A"}</p>
                  </div>
                </CardContent>
              </Card>

              <Card className="shadow-none border-gray-200 bg-gray-50/50">
                <CardContent className="p-5">
                  <h3 className="font-bold text-gray-900 mb-3">Shipping Details</h3>
                  <div className="space-y-2 text-sm">
                    <p><span className="text-gray-500">Name:</span> <span className="font-medium text-gray-900">{selectedOrderData.shippingAddress?.fullName || "N/A"}</span></p>
                    <p>
                      <span className="text-gray-500">Delivery:</span>{" "}
                      <Badge variant="outline" className="bg-white">{selectedOrderData.shippingAddress?.deliveryType === "campus" ? "On Campus" : "Off Campus"}</Badge>
                    </p>
                    
                    {selectedOrderData.shippingAddress?.deliveryType === "campus" ? (
                      <div className="pt-2 space-y-2 border-t border-gray-200 mt-2">
                        <p><span className="text-gray-500">Hostel:</span> {selectedOrderData.shippingAddress?.hostelName || "N/A"}</p>
                        <p><span className="text-gray-500">Room:</span> {selectedOrderData.shippingAddress?.roomNumber || "N/A"}</p>
                        <p><span className="text-gray-500">Phone:</span> {selectedOrderData.shippingAddress?.phoneNumber || "N/A"}</p>
                      </div>
                    ) : (
                      <div className="pt-2 space-y-2 border-t border-gray-200 mt-2">
                        <p><span className="text-gray-500">Address:</span> {selectedOrderData.shippingAddress?.address || "N/A"}</p>
                        <p><span className="text-gray-500">City:</span> {selectedOrderData.shippingAddress?.city || "N/A"}</p>
                        <p><span className="text-gray-500">Postal Code:</span> {selectedOrderData.shippingAddress?.postalCode || "N/A"}</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card className="shadow-none border-gray-200 bg-gray-50/50 md:col-span-2">
                <CardContent className="p-5">
                  <h3 className="font-bold text-gray-900 mb-4">Order Items</h3>
                  <div className="space-y-0 divide-y divide-gray-200">
                    {selectedOrderData.items?.map((item, index) => (
                      <div key={index} className="flex justify-between items-center py-3">
                        <div className="flex items-center gap-3">
                          {item.image ? (
                            <img src={item.image} alt={item.name} className="w-10 h-10 rounded border border-gray-200 object-cover" />
                          ) : (
                            <div className="w-10 h-10 rounded border border-gray-200 bg-white" />
                          )}
                          <div>
                            <p className="text-sm font-medium text-gray-900">{item.name}</p>
                            <p className="text-xs text-gray-500">Qty: {item.quantity}</p>
                          </div>
                        </div>
                        <p className="font-semibold text-gray-900">{formatNaira(item.price)}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card className="shadow-none border-gray-200 bg-gray-50/50 md:col-span-2">
                <CardContent className="p-5 flex flex-col sm:flex-row justify-between gap-4">
                  <div>
                    <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Transaction ID</p>
                    <p className="text-sm font-mono text-gray-900 bg-white px-2 py-1 rounded border inline-block">{selectedOrderData.paymentInfo?.transactionId || "N/A"}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Payment Method</p>
                    <Badge variant="outline" className="bg-white">{selectedOrderData.paymentInfo?.method || "N/A"}</Badge>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Payment Status</p>
                    <Badge className={selectedOrderData.paymentInfo?.status?.toLowerCase() === 'completed' || selectedOrderData.paymentInfo?.status?.toLowerCase() === 'success' ? 'bg-green-100 text-green-800 border-none' : 'bg-yellow-100 text-yellow-800 border-none'}>
                      {selectedOrderData.paymentInfo?.status || "N/A"}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
          
          <DialogFooter className="mt-6">
            <Button onClick={() => setOpenModal(false)} variant="default">Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Modal */}
      <Dialog open={openDeleteDialog} onOpenChange={setOpenDeleteDialog}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle className="text-red-600 flex items-center gap-2">
              <AlertCircle size={20} />
              Confirm Deletion
            </DialogTitle>
            <DialogDescription className="pt-2">
              Are you sure you want to delete this order? This action cannot be undone and will completely remove the order record.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4 flex gap-2">
            <Button variant="outline" onClick={() => setOpenDeleteDialog(false)} className="w-full sm:w-auto">
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteOrder} className="w-full sm:w-auto">
              Delete Order
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AllOrdersTable;