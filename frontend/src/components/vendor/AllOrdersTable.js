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

  // Desktop columns for DataTable
  const columns = [
    { 
      accessorKey: "image", 
      header: "Item", 
      cell: ({ row }) => (
        <div className="flex items-center justify-center w-8">
          {row.original.image ? (
            <img src={row.original.image} alt="Item" className="w-7 h-7 object-cover rounded border border-gray-100" />
          ) : (
            <div className="w-7 h-7 bg-gray-100 border border-gray-200 rounded" />
          )}
        </div>
      ),
    },
    { accessorKey: "customerName", header: "Customer" },
    {
      accessorKey: "totalAmount",
      header: "Total",
      cell: ({ row }) => (
        <span className="font-semibold text-gray-900 text-xs">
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
          className="border border-gray-200 rounded-md px-1 py-0.5 text-[9px] font-medium focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white h-6"
        >
          <option value="pending_acceptance">Pending</option>
          <option value="accepted">Accepted</option>
          <option value="processing">Processing</option>
          <option value="out_for_delivery">Out for</option>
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
        <div className="flex gap-1 justify-end items-center pr-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
            onClick={() => handlePreviewClick(row.original._id)}
          >
            <Eye size={12} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 text-red-500 hover:text-red-600 hover:bg-red-50"
            onClick={() => handleDeleteConfirmation(row.original._id)}
          >
            <Trash2 size={12} />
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
    <div className="p-1.5 sm:p-2 bg-gray-50/30 min-h-screen space-y-1.5">
      {/* Header card – ultra compact */}
      <Card className="shadow-sm border-gray-200">
        <CardContent className="p-2 flex justify-between items-center flex-wrap gap-1">
          <div className="flex items-center gap-1.5">
            <div className="w-7 h-7 rounded-lg bg-blue-50 flex items-center justify-center border border-blue-100">
              <PackageOpen className="text-blue-600" size={14} />
            </div>
            <div>
              <div className="flex items-center gap-1">
                <h1 className="text-xs font-bold tracking-tight text-gray-900">Orders</h1>
                <Badge variant="secondary" className="bg-blue-100 text-blue-800 text-[9px] px-1.5 py-0">
                  {orders?.length || 0}
                </Badge>
              </div>
              <p className="text-[8px] text-gray-500">Manage orders</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Search – compact */}
      <Card className="shadow-sm border-gray-200">
        <CardContent className="p-1.5">
          <div className="relative max-w-sm">
            <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3 w-3 text-gray-400" />
            <Input
              className="pl-6 h-6 text-[9px] bg-gray-50/50 border-gray-200 rounded-lg"
              placeholder="Search by ID, name, status..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {/* ── Mobile Card View (visible on small screens) ── */}
      <div className="block sm:hidden space-y-1.5">
        {rows.length === 0 ? (
          <div className="text-center py-6 text-gray-500 text-[9px]">No orders found.</div>
        ) : (
          rows.map((order) => (
            <Card key={order._id} className="border-gray-200 shadow-sm">
              <CardContent className="p-2 space-y-1.5">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-1.5">
                    <div className="w-8 h-8 rounded border border-gray-100 overflow-hidden bg-gray-50 flex-shrink-0">
                      {order.image ? (
                        <img src={order.image} alt="item" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full bg-gray-100" />
                      )}
                    </div>
                    <div>
                      <div className="text-xs font-medium text-gray-900 truncate max-w-[140px]">
                        {order.customerName}
                      </div>
                      <div className="text-[9px] font-semibold text-gray-700">
                        {formatNaira(order.totalAmount)}
                      </div>
                    </div>
                  </div>
                  <Badge variant="outline" className="text-[8px] px-1.5 py-0">
                    {order.status?.replace('_', ' ')}
                  </Badge>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={order.status}
                    onChange={(e) => handleStatusChange(order._id, e.target.value)}
                    className="flex-1 border border-gray-200 rounded-md px-1 py-0.5 text-[9px] font-medium focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white h-6"
                  >
                    <option value="pending_acceptance">Pending</option>
                    <option value="accepted">Accepted</option>
                    <option value="processing">Processing</option>
                    <option value="out_for_delivery">Out for</option>
                    <option value="delivered">Delivered</option>
                    <option value="completed">Completed</option>
                    <option value="rejected_by_vendor">Rejected</option>
                    <option value="cancelled">Cancelled</option>
                    <option value="returned">Returned</option>
                    <option value="refunded">Refunded</option>
                  </select>

                  <div className="flex gap-0.5">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                      onClick={() => handlePreviewClick(order._id)}
                    >
                      <Eye size={12} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 text-red-500 hover:text-red-600 hover:bg-red-50"
                      onClick={() => handleDeleteConfirmation(order._id)}
                    >
                      <Trash2 size={12} />
                    </Button>
                  </div>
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

      {/* View Order Modal – compact (same as before) */}
      <Dialog open={openModal} onOpenChange={setOpenModal}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto p-3">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold">Order Details</DialogTitle>
          </DialogHeader>
          
          {selectedOrderData && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-2">
              <Card className="shadow-none border-gray-200 bg-gray-50/50">
                <CardContent className="p-2">
                  <h3 className="text-[9px] font-bold text-gray-900 mb-1">General</h3>
                  <div className="space-y-0.5 text-[8px]">
                    <p><span className="text-gray-500">ID:</span> <span className="font-medium text-gray-900 break-all">{selectedOrderData._id}</span></p>
                    <div className="flex items-center gap-1 pt-0.5">
                      <span className="text-gray-500">Status:</span>
                      {getStatusBadge(selectedOrderData.status)}
                    </div>
                    <p><span className="text-gray-500">Total:</span> <span className="font-semibold">{formatNaira(selectedOrderData.subtotal || 0)}</span></p>
                    <p><span className="text-gray-500">Created:</span> {selectedOrderData.createdAt ? new Date(selectedOrderData.createdAt).toLocaleDateString() : "N/A"}</p>
                  </div>
                </CardContent>
              </Card>

              <Card className="shadow-none border-gray-200 bg-gray-50/50">
                <CardContent className="p-2">
                  <h3 className="text-[9px] font-bold text-gray-900 mb-1">Shipping</h3>
                  <div className="space-y-0.5 text-[8px]">
                    <p><span className="text-gray-500">Name:</span> <span className="font-medium">{selectedOrderData.shippingAddress?.fullName || "N/A"}</span></p>
                    <p><span className="text-gray-500">Type:</span> <Badge variant="outline" className="text-[7px] px-1 py-0">{selectedOrderData.shippingAddress?.deliveryType === "campus" ? "On Campus" : "Off Campus"}</Badge></p>
                    {selectedOrderData.shippingAddress?.deliveryType === "campus" ? (
                      <><p><span className="text-gray-500">Hostel:</span> {selectedOrderData.shippingAddress?.hostelName || "N/A"}</p>
                       <p><span className="text-gray-500">Room:</span> {selectedOrderData.shippingAddress?.roomNumber || "N/A"}</p>
                       <p><span className="text-gray-500">Phone:</span> {selectedOrderData.shippingAddress?.phoneNumber || "N/A"}</p></>
                    ) : (
                      <><p><span className="text-gray-500">Address:</span> {selectedOrderData.shippingAddress?.address || "N/A"}</p>
                       <p><span className="text-gray-500">City:</span> {selectedOrderData.shippingAddress?.city || "N/A"}</p></>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card className="shadow-none border-gray-200 bg-gray-50/50 md:col-span-2">
                <CardContent className="p-2">
                  <h3 className="text-[9px] font-bold text-gray-900 mb-1">Items</h3>
                  <div className="space-y-0 divide-y divide-gray-200">
                    {selectedOrderData.items?.map((item, index) => (
                      <div key={index} className="flex justify-between items-center py-1.5">
                        <div className="flex items-center gap-1.5">
                          {item.image ? (
                            <img src={item.image} alt={item.name} className="w-6 h-6 rounded border border-gray-200 object-cover" />
                          ) : (
                            <div className="w-6 h-6 rounded border border-gray-200 bg-white" />
                          )}
                          <div>
                            <p className="text-[8px] font-medium text-gray-900">{item.name}</p>
                            <p className="text-[7px] text-gray-500">Qty: {item.quantity}</p>
                          </div>
                        </div>
                        <p className="text-[8px] font-semibold text-gray-900">{formatNaira(item.price)}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card className="shadow-none border-gray-200 bg-gray-50/50 md:col-span-2">
                <CardContent className="p-2 flex flex-wrap justify-between gap-1">
                  <div>
                    <p className="text-[7px] text-gray-500 uppercase">Transaction</p>
                    <p className="text-[8px] font-mono bg-white px-1.5 py-0.5 rounded border inline-block">{selectedOrderData.paymentInfo?.transactionId || "N/A"}</p>
                  </div>
                  <div>
                    <p className="text-[7px] text-gray-500 uppercase">Method</p>
                    <Badge variant="outline" className="text-[7px] px-1 py-0 bg-white">{selectedOrderData.paymentInfo?.method || "N/A"}</Badge>
                  </div>
                  <div>
                    <p className="text-[7px] text-gray-500 uppercase">Status</p>
                    <Badge className={selectedOrderData.paymentInfo?.status?.toLowerCase() === 'completed' || selectedOrderData.paymentInfo?.status?.toLowerCase() === 'success' ? 'bg-green-100 text-green-800 text-[7px] px-1 py-0 border-none' : 'bg-yellow-100 text-yellow-800 text-[7px] px-1 py-0 border-none'}>
                      {selectedOrderData.paymentInfo?.status || "N/A"}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
          
          <DialogFooter className="mt-2">
            <Button size="sm" className="h-6 text-[9px]" onClick={() => setOpenModal(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation – compact */}
      <Dialog open={openDeleteDialog} onOpenChange={setOpenDeleteDialog}>
        <DialogContent className="max-w-xs p-3">
          <DialogHeader>
            <DialogTitle className="text-sm text-red-600 flex items-center gap-1"><AlertCircle size={14} /> Confirm</DialogTitle>
            <DialogDescription className="text-[10px]">This action cannot be undone.</DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-2 gap-1">
            <Button variant="outline" size="sm" className="h-6 text-[9px]" onClick={() => setOpenDeleteDialog(false)}>Cancel</Button>
            <Button variant="destructive" size="sm" className="h-6 text-[9px]" onClick={handleDeleteOrder}>Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AllOrdersTable;