"use client";

import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import InlineAlert from "@/components/common/InlineAlert";
import {Filter, Calendar, Clock, AlertCircle,  ShoppingCart, Eye, Edit, Trash2, CheckCircle, XCircle } from 'lucide-react';

import {
  assignOrderDeliveryPerson,
  deleteOrder,
  fetchOrders,
  fetchSingleOrder,
  updateOrder,
  updateOrderStatus,
} from "@/redux/adminSlice";
import axiosInstance from "@/utils/axiosInstance";

import { DataTable } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { isAfter, subDays, subHours } from "date-fns";
import { formatOrderStatus } from "@/utils/statusUtils";


import Loader from "./layout/Loader";
import EditProductModal from "../common/ProductEditModal";
import { formatNaira } from "@/utils/format";

const AllOrdersTable = () => {
  const dispatch = useDispatch();
  const { singleOrder, orders, isLoading } = useSelector((state) => state.admin);

  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [openEditModal, setOpenEditModal] = useState(false);
  const [openViewModal, setOpenViewModal] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState(null);

  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("all");
  const [stuckOrdersOnly, setStuckOrdersOnly] = useState(false);
  const [alert, setAlert] = useState(null);
  const [deliveryList, setDeliveryList] = useState([]);
  const [assigningDriver, setAssigningDriver] = useState(false);

  const [updatedOrder, setUpdatedOrder] = useState({
    status: "",
    shippingAddress: { fullName: "", address: "", city: "", postalCode: "", country: "" },
    totalAmount: 0,
    paymentInfo: { method: "", status: "" },
  });

  useEffect(() => {
    dispatch(fetchOrders());
    axiosInstance
      .get("/api/delivery-personnel")
      .then((res) => setDeliveryList(res?.data?.deliveryPersonnel || []))
      .catch(() => {});
  }, [dispatch]);

  const handleAssignDelivery = async (orderId, deliveryPersonId) => {
    if (!deliveryPersonId) return;
    setAssigningDriver(true);
    try {
      const res = await dispatch(assignOrderDeliveryPerson({ id: orderId, deliveryPersonId }));
      if (res.type === "admin/assignOrderDeliveryPerson/fulfilled") {
        setAlert({ type: "success", message: res.payload?.message || "Delivery personnel assigned" });
        dispatch(fetchSingleOrder(orderId));
      } else {
        setAlert({ type: "error", message: res.payload || "Failed to assign delivery personnel" });
      }
    } finally {
      setAssigningDriver(false);
    }
  };

  const handleStatusChange = async (orderId, status) => {
    try {
      const result = await dispatch(updateOrderStatus({ id: orderId, status }));
      if (result.type === "admin/updateOrderStatus/fulfilled") {
        setAlert({ type: "success", message: result.payload?.message || "Order status updated" });
        dispatch(fetchOrders());
      } else {
        setAlert({ type: "error", message: result.payload?.message || "Failed to update order status" });
      }
    } catch (error) {
      setAlert({ type: "error", message: "An error occurred while updating the order status." });
    }
  };

  const handleDeleteConfirmation = (orderId) => {
    setSelectedOrderId(orderId);
    setOpenDeleteDialog(true);
  };

  const handleDeleteOrder = async () => {
    if (!selectedOrderId) return;
    try {
      const result = await dispatch(deleteOrder({ id: selectedOrderId }));
      if (result.type === "admin/deleteOrder/fulfilled") {
        setAlert({ type: "success", message: "Order deleted!" });
        dispatch(fetchOrders());
      } else {
        setAlert({ type: "error", message: "Failed to delete order." });
      }
      setOpenDeleteDialog(false);
    } catch (error) {
      setAlert({ type: "error", message: "An error occurred while deleting the order." });
    }
  };

  const handleOrderEdit = async (order) => {
    try {
      await dispatch(fetchSingleOrder(order.id));
      setOpenViewModal(true);
    } catch (error) {
      setAlert({ type: "error", message: "Failed to fetch order details." });
    }
  };

  const handleUpdateOrder = async () => {
    try {
      const result = await dispatch(
        updateOrder({
          id: selectedOrderId,
          status: updatedOrder.status,
          updatedOrder,
        })
      );
      if (result.type === "admin/updateOrder/fulfilled") {
        setAlert({ type: "success", message: "Order updated successfully!" });
        dispatch(fetchOrders());
        setOpenEditModal(false);
      } else {
        setAlert({ type: "error", message: "Failed to update the order." });
      }
    } catch (error) {
      setAlert({ type: "error", message: "An unexpected error occurred." });
    }
  };

  const handleViewOrder = async (orderId) => {
    try {
      await dispatch(fetchSingleOrder(orderId));
      setOpenViewModal(true);
    } catch (error) {
      setAlert({ type: "error", message: "Failed to fetch order details." });
    }
  };

  const handleUpdateSuborderStatus = async (orderId, subOrderId, newStatus) => {
    try {
      const result = await dispatch(
        updateOrderStatus({
          id: orderId,
          subOrderId,
          status: newStatus,
        })
      );
      if (result.type === "admin/updateOrderStatus/fulfilled") {
        setAlert({ type: "success", message: "Suborder status updated successfully!" });
        dispatch(fetchSingleOrder(orderId)); // Refresh modal details
        dispatch(fetchOrders()); // Refresh table
      } else {
        setAlert({ type: "error", message: "Failed to update suborder status." });
      }
    } catch (error) {
      setAlert({ type: "error", message: "An unexpected error occurred." });
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    if (name.includes(".")) {
      const keys = name.split(".");
      setUpdatedOrder((prev) => ({
        ...prev,
        [keys[0]]: { ...prev[keys[0]], [keys[1]]: value },
      }));
    } else {
      setUpdatedOrder((prev) => ({ ...prev, [name]: value }));
    }
  };

  // ─── Desktop columns ──────────────────────────────────────────
  const columns = [
    {
      accessorKey: "image",
      header: "Items",
      cell: ({ row }) => (
        <img
          src={row.original.image}
          alt="Order Item"
          className="w-10 h-10 object-cover rounded shadow-sm border border-gray-100 bg-white"
        />
      ),
    },
    {
      accessorKey: "customerName",
      header: "Customer",
      cell: ({ row }) => <span className="font-medium text-sm">{row.original.customerName}</span>,
    },
    {
      accessorKey: "totalAmount",
      header: "Total",
      cell: ({ row }) => <span className="font-semibold text-emerald-600">{formatNaira(row.original.totalAmount)}</span>,
    },
    {
      accessorKey: "paymentMethod",
      header: "Payment",
      cell: ({ row }) => <span className="uppercase font-bold text-muted-foreground text-xs">{row.original.paymentMethod}</span>,
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        return (
          <Select
            value={row.original.status}
            onValueChange={(val) => handleStatusChange(row.original.id, val)}
          >
            <SelectTrigger className="w-[110px] h-7 text-xs">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              {[
                "pending",
                "processing",
                "shipped",
                "delivered",
                "cancelled",

              ].map((s) => (
                <SelectItem key={s} value={s} className="text-xs">
                  <span className="whitespace-nowrap">{formatOrderStatus(s)}</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );
      },
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          <Button variant="outline" size="icon" className="h-7 w-7 text-blue-500" onClick={() => handleOrderEdit(row.original)}>
            <Edit className="h-3.5 w-3.5" />
          </Button>
          <Button variant="outline" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleDeleteConfirmation(row.original.id)}>
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
          <Button variant="outline" size="icon" className="h-7 w-7 text-emerald-500" onClick={() => handleViewOrder(row.original.id)}>
            <Eye className="h-3.5 w-3.5" />
          </Button>
        </div>
      ),
    },
  ];

  let filteredData = orders?.map((order) => ({
    id: order._id,
    image: order.items?.[0]?.image || order.subOrders?.[0]?.items?.[0]?.image || "/images/product-placeholder.jpg",
    customerName: order.shippingAddress?.fullName || order.user?.name || "Unknown",
    totalAmount: order.totalPrice || order.subtotal || 0,
    status: order.status || "pending",
    shippingAddress: order.shippingAddress || {},
    paymentInfo: order.paymentInfo || {},
    paymentMethod: order.paymentInfo?.method || "N/A",
    createdAt: order.createdAt,
  })) || [];

  if (statusFilter !== "all") {
    filteredData = filteredData.filter((o) => o.status === statusFilter);
  }

  if (dateFilter === "today") {
    filteredData = filteredData.filter((o) => isAfter(new Date(o.createdAt), subDays(new Date(), 1)));
  } else if (dateFilter === "week") {
    filteredData = filteredData.filter((o) => isAfter(new Date(o.createdAt), subDays(new Date(), 7)));
  }

  if (stuckOrdersOnly) {
    // Stuck orders: Pending status AND older than 2 hours
    filteredData = filteredData.filter((o) => 
      o.status === "pending" && new Date(o.createdAt) < subHours(new Date(), 2)
    );
  }


  if (isLoading && filteredData.length === 0) return <Loader />;

  return (
    <div className="flex-1 space-y-1 p-1 sm:p-2">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-white rounded-xl border border-border shadow-sm">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded bg-blue-100 flex items-center justify-center">
            <ShoppingCart className="w-4 h-4 text-blue-600" />
          </div>
          <div>
            <h2 className="text-base font-bold tracking-tight">Orders Management</h2>
            <p className="text-[10px] text-muted-foreground">Monitor and update customer orders</p>
          </div>
          <Badge variant="secondary" className="text-xs ml-2">{filteredData.length}</Badge>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button 
            variant={stuckOrdersOnly ? "destructive" : "outline"} 
            size="sm" 
            className="h-8 text-xs gap-1"
            onClick={() => setStuckOrdersOnly(!stuckOrdersOnly)}
          >
            <AlertCircle className="h-3.5 w-3.5" />
            {stuckOrdersOnly ? "Clear Stuck Filter" : "Handle Stuck Orders"}
          </Button>

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[120px] h-8 text-xs">
              <Filter className="h-3 w-3 mr-1" />
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="processing">Processing</SelectItem>
              <SelectItem value="shipped">Shipped</SelectItem>
              <SelectItem value="delivered">Delivered</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>

          <Select value={dateFilter} onValueChange={setDateFilter}>
            <SelectTrigger className="w-[120px] h-8 text-xs">
              <Calendar className="h-3 w-3 mr-1" />
              <SelectValue placeholder="Date" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Time</SelectItem>
              <SelectItem value="today">Today</SelectItem>
              <SelectItem value="week">This Week</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <InlineAlert type={alert?.type} message={alert?.message} onClose={() => setAlert(null)} />

      {/* ─── MOBILE CARD VIEW (hidden on md+) ─── */}
      <div className="block md:hidden space-y-2">
        {filteredData.length === 0 ? (
          <p className="text-center text-sm text-gray-400 py-4">No orders found.</p>
        ) : (
          filteredData.map((order) => (
            <div key={order.id} className="bg-white rounded border border-gray-100 p-3 shadow-sm space-y-1.5">
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-semibold text-sm">{order.customerName}</p>
                  <p className="text-xs text-gray-500">#{order.id.slice(-8)}</p>
                </div>
                <span className="font-bold text-emerald-600 text-sm">{formatNaira(order.totalAmount)}</span>
              </div>
              <div className="grid grid-cols-2 gap-1 text-xs text-gray-600">
                <span>Payment: <span className="uppercase font-medium">{order.paymentMethod}</span></span>
                <span>Status: 
                  <Select
                    value={order.status}
                    onValueChange={(val) => handleStatusChange(order.id, val)}
                  >
                    <SelectTrigger className="h-6 text-xs inline-flex w-auto border-0 p-0 focus:ring-0">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      {[
                        "pending",
                        "processing",
                        "shipped",
                        "delivered",
                        "cancelled",

                      ].map((s) => (
                        <SelectItem key={s} value={s} className="text-xs">
                          <span className="whitespace-nowrap">{formatOrderStatus(s)}</span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </span>
              </div>
              <div className="flex justify-end gap-1 pt-1 border-t border-gray-50">
                <Button variant="outline" size="icon" className="h-6 w-6 text-blue-500" onClick={() => handleOrderEdit(order)}>
                  <Edit className="h-3 w-3" />
                </Button>
                <Button variant="outline" size="icon" className="h-6 w-6 text-destructive" onClick={() => handleDeleteConfirmation(order.id)}>
                  <Trash2 className="h-3 w-3" />
                </Button>
                <Button variant="outline" size="icon" className="h-6 w-6 text-emerald-500" onClick={() => handleViewOrder(order.id)}>
                  <Eye className="h-3 w-3" />
                </Button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* ─── DESKTOP TABLE (hidden on mobile) ─── */}
      <div className="hidden md:block bg-white rounded border border-gray-100 shadow-sm overflow-hidden">
        <DataTable
          columns={columns}
          data={filteredData}
          searchKey="customerName"
          searchPlaceholder="Search by customer..."
        />
      </div>

      {/* ─── View Order Modal – responsive ─── */}
      <Dialog open={openViewModal} onOpenChange={setOpenViewModal}>
        <DialogContent className="max-w-sm sm:max-w-md md:max-w-lg p-3 md:p-4 max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold">Order Details</DialogTitle>
          </DialogHeader>

          {!singleOrder ? (
            <div className="p-4 text-center text-sm text-muted-foreground">Loading...</div>
          ) : (
            <div className="space-y-3">
              <div className="flex justify-between items-center bg-muted p-2 rounded">
                <div>
                  <p className="text-xs text-muted-foreground">Order ID</p>
                  <p className="font-mono font-semibold text-sm">{singleOrder._id}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-muted-foreground">Date</p>
                  <p className="text-sm font-medium">
                    {new Date(singleOrder.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <Card className="border-0 shadow-none bg-slate-50 rounded-xl">
                  <CardContent className="p-3">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Customer</h4>
                    <Separator className="mb-2" />
                    <p className="text-sm font-semibold text-slate-800">
                      {singleOrder.user?.name || singleOrder.shippingAddress?.fullName || "—"}
                    </p>
                    {(singleOrder.user?.email || singleOrder.shippingAddress?.email) && (
                      <p className="text-xs text-slate-500 mt-0.5">
                        ✉️ {singleOrder.user?.email || singleOrder.shippingAddress?.email}
                      </p>
                    )}
                    {(singleOrder.user?.phoneNumber || singleOrder.shippingAddress?.phone) && (
                      <p className="text-xs text-slate-500 mt-0.5">
                        📞 {singleOrder.user?.phoneNumber || singleOrder.shippingAddress?.phone}
                      </p>
                    )}
                    {singleOrder.shippingAddress?.address ? (
                      <p className="text-xs text-slate-500 mt-0.5">
                        📍 {[singleOrder.shippingAddress.address, singleOrder.shippingAddress.city, singleOrder.shippingAddress.state].filter(Boolean).join(", ")}
                      </p>
                    ) : null}
                  </CardContent>
                </Card>
                <Card className="border-0 shadow-none bg-slate-50 rounded-xl">
                  <CardContent className="p-3">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Payment</h4>
                    <Separator className="mb-2" />
                    <div className="flex items-center gap-1 flex-wrap">
                      <span className="text-xs font-semibold uppercase px-2 py-0.5 bg-primary/10 text-primary rounded">
                        {singleOrder.paymentInfo?.method || "N/A"}
                      </span>
                      <Badge variant={singleOrder.paymentStatus === "paid" || singleOrder.paymentStatus === "Paid" ? "default" : "secondary"} className="text-xs">
                        {singleOrder.paymentStatus || singleOrder.paymentInfo?.status || "Pending"}
                      </Badge>
                    </div>
                    <div className="mt-3 pt-2 border-t border-slate-200 space-y-1.5">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Assigned Delivery Rider</p>
                      <select
                        className="w-full text-xs p-1.5 border rounded bg-white"
                        disabled={assigningDriver}
                        value={singleOrder.deliveryPerson?._id || singleOrder.deliveryPerson || ""}
                        onChange={(e) => handleAssignDelivery(singleOrder._id, e.target.value)}
                      >
                        <option value="">Select delivery rider...</option>
                        {deliveryList
                          .filter((d) => d.status === "Active" || d._id === (singleOrder.deliveryPerson?._id || singleOrder.deliveryPerson))
                          .map((driver) => (
                            <option key={driver._id} value={driver._id}>
                              {driver.name} ({driver.vehicleType}) — {driver.phoneNumber}
                            </option>
                          ))}
                      </select>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Card className="border-0 shadow-none">
                <CardContent className="p-2">
                  <h4 className="text-xs font-semibold mb-1">Items</h4>
                  <Separator className="mb-1" />
                  {singleOrder.subOrders?.length > 0 ? (
                    singleOrder.subOrders.map((sub, i) => {
                      const vendor = sub.vendorId; // now populated with contact fields
                      const vendorName = vendor?.businessName || vendor?.name || sub.vendorName || "Vendor";
                      return (
                      <div key={i} className="mb-4 last:mb-0 border border-gray-100 rounded-md p-2 bg-gray-50/50">
                        {/* Vendor contact header */}
                        <div className="mb-2 border-b border-gray-100 pb-2">
                          <div className="flex justify-between items-start">
                            <div>
                              <p className="text-xs font-bold text-primary">{vendorName}</p>
                              {vendor?.email && (
                                <p className="text-[10px] text-slate-500">✉️ {vendor.email}</p>
                              )}
                              {vendor?.phoneNumber && (
                                <p className="text-[10px] text-slate-500">📞 {vendor.phoneNumber}</p>
                              )}
                              {(vendor?.city || vendor?.state) && (
                                <p className="text-[10px] text-slate-500">📍 {[vendor.city, vendor.state].filter(Boolean).join(", ")}</p>
                              )}
                            </div>
                            <div className="flex items-center gap-2 flex-col items-end">
                              <Badge variant="outline" className="text-[10px]">{sub.status}</Badge>
                              <select
                                className="text-xs p-1 border rounded"
                                value={sub.status}
                                onChange={(e) => handleUpdateSuborderStatus(singleOrder._id, sub._id, e.target.value)}
                              >
                                <option value="pending_acceptance">Pending Acceptance</option>
                                <option value="accepted">Accepted</option>
                                <option value="processing">Processing</option>
                                <option value="out_for_delivery">Out for Delivery</option>
                                <option value="delivered">Delivered</option>
                                <option value="completed">Completed</option>
                                <option value="cancelled">Cancelled</option>
                              </select>
                            </div>
                          </div>
                        </div>
                        {sub.items.map((item, idx) => (
                          <div key={idx} className="flex justify-between items-center mb-0.5 pl-2">
                            <span className="text-sm flex items-center gap-2">
                              {item.image && (
                                <img src={item.image} alt={item.name} className="w-8 h-8 rounded object-cover" />
                              )}
                              {item.name} <span className="text-muted-foreground">x{item.quantity}</span>
                            </span>
                            <span className="text-sm font-medium">{formatNaira(item.price)}</span>
                          </div>
                        ))}
                      </div>
                      );
                    })
                  ) : (
                    singleOrder.items?.map((item, idx) => (
                      <div key={idx} className="flex justify-between items-center mb-0.5">
                        <span className="text-sm flex items-center gap-2">
                          {item.image && (
                            <img src={item.image} alt={item.name} className="w-8 h-8 rounded object-cover" />
                          )}
                          {item.name} <span className="text-muted-foreground">x{item.quantity}</span>
                        </span>
                        <span className="text-sm font-medium">{formatNaira(item.price)}</span>
                      </div>
                    ))
                  )}
                  <Separator className="my-1" />
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-bold">Total</span>
                    <span className="text-sm font-bold text-emerald-600">
                      {formatNaira(singleOrder.totalPrice)}
                    </span>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ─── Delete Dialog – responsive ─── */}
      <Dialog open={openDeleteDialog} onOpenChange={setOpenDeleteDialog}>
        <DialogContent className="max-w-sm p-3">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold">Delete Order?</DialogTitle>
          </DialogHeader>
          <div className="py-2">
            <p className="text-sm text-gray-600">This action cannot be undone.</p>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" size="sm" onClick={() => setOpenDeleteDialog(false)}>Cancel</Button>
            <Button variant="destructive" size="sm" onClick={handleDeleteOrder}>Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── Edit Order Modal ─── */}
      <EditProductModal
        open={openEditModal}
        onClose={() => setOpenEditModal(false)}
        data={updatedOrder}
        onInputChange={handleInputChange}
        onSave={handleUpdateOrder}
        isOrderEdit={true}
      />
    </div>
  );
};

export default AllOrdersTable;