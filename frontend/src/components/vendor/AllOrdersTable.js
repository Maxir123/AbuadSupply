/* eslint-disable @next/next/no-img-element */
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
import { formatOrderStatus, getOrderStatusColor } from "@/utils/statusUtils";
import { formatNaira } from "@/utils/format";

const getDisplayAddress = (shippingAddress) => {
  if (!shippingAddress) return "N/A";

  if (shippingAddress.deliveryType === "pickup") {
    return "Pickup";
  }

  const address = shippingAddress.address || "";
  const city = shippingAddress.city || "";
  const state = shippingAddress.state || "";
  const country = shippingAddress.country || "";
  return [address, city, state, country].filter(Boolean).join(", ") || "N/A";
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
  }, [dispatch, vendorInfo?._id]);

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
        setSelectedOrderData((prev) => (prev && prev._id === orderId ? { ...prev, status } : prev));
        dispatch(fetchVendorOrders(vendorInfo._id));
      } else {
        toast.error(typeof result.payload === "string" ? result.payload : result.payload?.message || "Failed to update order status");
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
    const formattedStatus = formatOrderStatus(status);
    const badgeColor = getOrderStatusColor(status);
    return (
      <Badge className={`${badgeColor}`}>
        {formattedStatus}
      </Badge>
    );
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
        <span className="font-semibold text-gray-900 text-sm md:text-xs">
          {formatNaira(row.original.totalAmount)}
        </span>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => getStatusBadge(row.original.status),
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
                <h1 className="text-sm md:text-xs font-bold tracking-tight text-gray-900">Orders</h1>
                <Badge variant="secondary" className="bg-blue-100 text-blue-800 text-[9px] px-2 md:px-1.5 py-0">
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
            <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-5 md:h-4 md:h-3 w-5 md:w-4 md:w-3 text-gray-400" />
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
                      <div className="text-sm md:text-xs font-medium text-gray-900 truncate max-w-[140px]">
                        {order.customerName}
                      </div>
                      <div className="text-[9px] font-semibold text-gray-700">
                        {formatNaira(order.totalAmount)}
                      </div>
                    </div>
                  </div>
                  {getStatusBadge(order.status)}
                </div>

                <div className="flex justify-end gap-0.5">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                      onClick={() => handlePreviewClick(order._id)}
                    >
                      <Eye size={12} />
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

      {/* View Order Modal */}
      <Dialog open={openModal} onOpenChange={setOpenModal}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto p-4 sm:p-6 bg-white shadow-2xl rounded-xl border-none">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">Order Details</DialogTitle>
          </DialogHeader>
          
          {selectedOrderData && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              <Card className="shadow-sm border-gray-200 bg-gray-50/50">
                <CardContent className="p-4">
                  <h3 className="text-sm font-bold text-gray-900 mb-2">General</h3>
                  <div className="space-y-2 text-sm md:text-xs">
                    <p><span className="text-gray-500 font-medium">ID:</span> <span className="font-semibold text-gray-900 break-all">{selectedOrderData._id}</span></p>
                    <div className="flex items-center gap-2 pt-1">
                      <span className="text-gray-500 font-medium">Status:</span>
                      {getStatusBadge(selectedOrderData.status)}
                    </div>
                    <p><span className="text-gray-500 font-medium">Total:</span> <span className="font-bold text-sm text-gray-900">{formatNaira(selectedOrderData.subtotal || 0)}</span></p>
                    <p><span className="text-gray-500 font-medium">Created:</span> <span className="text-gray-800">{selectedOrderData.createdAt ? new Date(selectedOrderData.createdAt).toLocaleDateString() : "N/A"}</span></p>
                  </div>
                </CardContent>
              </Card>

              <Card className="shadow-sm border-gray-200 bg-gray-50/50">
                <CardContent className="p-4">
                  <h3 className="text-sm font-bold text-gray-900 mb-2">Shipping</h3>
                  <div className="space-y-2 text-sm md:text-xs text-gray-800">
                    <p><span className="text-gray-500 font-medium">Name:</span> <span className="font-semibold">{selectedOrderData.shippingAddress?.fullName || "N/A"}</span></p>
                    <p><span className="text-gray-500 font-medium">Type:</span> <Badge variant="outline" className="text-[10px] px-2 py-0.5 ml-1">{selectedOrderData.shippingAddress?.deliveryType === "pickup" ? "Pickup" : "Delivery"}</Badge></p>
                    <p><span className="text-gray-500 font-medium">Address:</span> {selectedOrderData.shippingAddress?.address || "N/A"}</p>
                    <p><span className="text-gray-500 font-medium">City / State:</span> {[selectedOrderData.shippingAddress?.city, selectedOrderData.shippingAddress?.state].filter(Boolean).join(", ") || "N/A"}</p>
                    {selectedOrderData.shippingAddress?.phoneNumber && (
                      <p><span className="text-gray-500 font-medium">Phone:</span> {selectedOrderData.shippingAddress.phoneNumber}</p>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card className="shadow-sm border-gray-200 bg-gray-50/50 md:col-span-2">
                <CardContent className="p-4">
                  <h3 className="text-sm font-bold text-gray-900 mb-3">Items</h3>
                  <div className="space-y-3 divide-y divide-gray-200">
                    {selectedOrderData.items?.map((item, index) => (
                      <div key={index} className="flex justify-between items-center py-2 first:pt-0 last:pb-0">
                        <div className="flex items-center gap-3">
                          {item.image ? (
                            <img src={item.image} alt={item.name} className="w-12 h-12 rounded border border-gray-200 object-cover bg-white" />
                          ) : (
                            <div className="w-12 h-12 rounded border border-gray-200 bg-white" />
                          )}
                          <div>
                            <p className="text-sm md:text-xs sm:text-sm font-semibold text-gray-900">{item.name}</p>
                            {(item.size || item.color) && (
                              <p className="text-[10px] text-gray-500 mt-0.5 flex gap-2">
                                {item.size && <span>Size: {item.size}</span>}
                                {item.color && <span>Color: {item.color}</span>}
                              </p>
                            )}
                            <p className="text-sm md:text-xs text-gray-500 mt-0.5">Qty: {item.quantity}</p>
                          </div>
                        </div>
                        <p className="text-sm font-bold text-gray-900">{formatNaira(item.price)}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card className="shadow-sm border-gray-200 bg-gray-50/50 md:col-span-2">
                <CardContent className="p-4 flex flex-col sm:flex-row sm:flex-wrap justify-between gap-4">
                  <div>
                    <p className="text-[10px] text-gray-500 uppercase font-semibold mb-1">Transaction</p>
                    <p className="text-sm md:text-xs font-mono bg-white px-2 py-1.5 md:py-1 rounded border inline-block text-gray-700">{selectedOrderData.paymentInfo?.transactionId || "N/A"}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-gray-500 uppercase font-semibold mb-1">Method</p>
                    <Badge variant="outline" className="text-sm md:text-xs px-2 py-0.5 bg-white">{selectedOrderData.paymentInfo?.method || "N/A"}</Badge>
                  </div>
                  <div>
                    <p className="text-[10px] text-gray-500 uppercase font-semibold mb-1">Status</p>
                    <Badge className={selectedOrderData.paymentInfo?.status?.toLowerCase() === 'completed' || selectedOrderData.paymentInfo?.status?.toLowerCase() === 'success' ? 'bg-green-100 text-green-800 text-xs px-2 py-0.5 border-none' : 'bg-yellow-100 text-yellow-800 text-xs px-2 py-0.5 border-none'}>
                      {selectedOrderData.paymentInfo?.status || "N/A"}
                    </Badge>
                  </div>
                </CardContent>
              </Card>

              <Card className="shadow-sm border-gray-200 bg-white md:col-span-2">
                <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-gray-900">Fulfillment Progress</p>
                    <p className="text-[11px] text-gray-500">Advance this sub-order along the fulfillment workflow.</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(() => {
                      const nextMap = {
                        pending: ["accepted", "processing", "cancelled"],
                        pending_acceptance: ["accepted", "processing", "rejected_by_vendor"],
                        accepted: ["processing", "out_for_delivery", "cancelled"],
                        processing: ["out_for_delivery", "delivered", "cancelled"],
                        out_for_delivery: ["delivered"],
                        shipped: ["delivered"],
                      };
                      const options = nextMap[String(selectedOrderData.status || "").toLowerCase()] || [];
                      if (options.length === 0) {
                        return (
                          <span className="text-xs text-gray-400 italic">
                            Status is terminal ({formatOrderStatus(selectedOrderData.status)})
                          </span>
                        );
                      }
                      return options.map((nextSt) => (
                        <Button
                          key={nextSt}
                          size="sm"
                          variant={["cancelled", "rejected_by_vendor"].includes(nextSt) ? "destructive" : "outline"}
                          className="h-7 text-xs"
                          onClick={() => handleStatusChange(selectedOrderData._id, nextSt)}
                        >
                          Mark {formatOrderStatus(nextSt)}
                        </Button>
                      ));
                    })()}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
          
          <DialogFooter className="mt-4">
            <Button size="sm" onClick={() => setOpenModal(false)}>Close</Button>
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
