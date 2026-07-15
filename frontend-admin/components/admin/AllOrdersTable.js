"use client";

import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { ShoppingCart, Eye, Edit, Trash2, CheckCircle, XCircle } from "lucide-react";

import {
  deleteOrder,
  fetchOrders,
  fetchSingleOrder,
  updateOrder,
  updateOrderStatus,
} from "@/redux/adminSlice";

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

import Loader from "./layout/Loader";
import EditProductModal from "../common/ProductEditModal";

const formatNaira = (amount) => {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 2,
  }).format(amount || 0);
};

const AllOrdersTable = () => {
  const dispatch = useDispatch();
  const { singleOrder, orders, isLoading } = useSelector((state) => state.admin);

  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [openEditModal, setOpenEditModal] = useState(false);
  const [openViewModal, setOpenViewModal] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [updatedOrder, setUpdatedOrder] = useState({
    status: "",
    shippingAddress: { fullName: "", address: "", city: "", postalCode: "", country: "" },
    totalAmount: 0,
    paymentInfo: { method: "", status: "" },
  });

  useEffect(() => {
    dispatch(fetchOrders());
  }, [dispatch]);

  const handleStatusChange = async (orderId, status) => {
    try {
      const result = await dispatch(updateOrderStatus({ id: orderId, status }));
      if (result.type === "admin/updateOrderStatus/fulfilled") {
        toast.success(result.payload?.message || "Order status updated");
        dispatch(fetchOrders());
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
      const result = await dispatch(deleteOrder({ id: selectedOrderId }));
      if (result.type === "admin/deleteOrder/fulfilled") {
        toast.success("Order deleted!");
        dispatch(fetchOrders());
      } else {
        toast.error("Failed to delete order.");
      }
      setOpenDeleteDialog(false);
    } catch (error) {
      toast.error("An error occurred while deleting the order.");
    }
  };

  const handleOrderEdit = (order) => {
    setSelectedOrderId(order.id);
    setUpdatedOrder({
      status: order.status,
      shippingAddress: order.shippingAddress,
      totalAmount: order.totalAmount,
      paymentInfo: order.paymentInfo,
    });
    setOpenEditModal(true);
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
        toast.success("Order updated successfully!");
        dispatch(fetchOrders());
        setOpenEditModal(false);
      } else {
        toast.error("Failed to update the order.");
      }
    } catch (error) {
      toast.error("An unexpected error occurred.");
    }
  };

  const handleViewOrder = async (orderId) => {
    try {
      await dispatch(fetchSingleOrder(orderId));
      setOpenViewModal(true);
    } catch (error) {
      toast.error("Failed to fetch order details.");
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

  // ─── Desktop columns (minimised) ──────────────────────────────
  const columns = [
    {
      accessorKey: "id",
      header: "ID",
      cell: ({ row }) => <span className="font-mono text-[8px]">{row.original.id.slice(-8)}</span>,
    },
    {
      accessorKey: "customerName",
      header: "Customer",
      cell: ({ row }) => <span className="text-[8px] font-medium">{row.original.customerName}</span>,
    },
    {
      accessorKey: "totalAmount",
      header: "Total",
      cell: ({ row }) => <span className="text-[8px] font-semibold text-emerald-600">{formatNaira(row.original.totalAmount)}</span>,
    },
    {
      accessorKey: "paymentMethod",
      header: "Payment",
      cell: ({ row }) => <span className="text-[7px] uppercase font-bold text-muted-foreground">{row.original.paymentMethod}</span>,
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
            <SelectTrigger className="w-[100px] h-6 text-[8px] px-1.5 rounded">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              {[
                "pending",
                "processing",
                "shipped",
                "delivered",
                "cancelled",
                "Processing refund",
                "refund_approved",
                "refund_rejected",
              ].map((s) => (
                <SelectItem key={s} value={s} className="text-[8px]">
                  <span className="capitalize">{s.replace("_", " ")}</span>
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
        <div className="flex items-center gap-0.5">
          <Button variant="outline" size="icon" className="h-6 w-6 text-blue-500" onClick={() => handleOrderEdit(row.original)}>
            <Edit className="h-3 w-3" />
          </Button>
          <Button variant="outline" size="icon" className="h-6 w-6 text-destructive" onClick={() => handleDeleteConfirmation(row.original.id)}>
            <Trash2 className="h-3 w-3" />
          </Button>
          <Button variant="outline" size="icon" className="h-6 w-6 text-emerald-500" onClick={() => handleViewOrder(row.original.id)}>
            <Eye className="h-3 w-3" />
          </Button>
        </div>
      ),
    },
  ];

  const data = orders?.map((order) => ({
    id: order._id,
    customerName: order.shippingAddress?.fullName || order.user?.name || "Unknown",
    totalAmount: order.totalPrice || order.subtotal || 0,
    status: order.status || "pending",
    shippingAddress: order.shippingAddress || {},
    paymentInfo: order.paymentInfo || {},
    paymentMethod: order.paymentInfo?.method || "N/A",
  })) || [];

  if (isLoading && data.length === 0) return <Loader />;

  return (
    <div className="flex-1 space-y-0.5 p-0.5">
      {/* ── Header – ultra compact ── */}
      <div className="flex items-center justify-between p-1 bg-white rounded border border-gray-100">
        <h2 className="text-[9px] font-bold tracking-tight">Orders</h2>
        <span className="text-[7px] text-gray-400">{data.length}</span>
      </div>

      {/* ── DataTable – micro cells ── */}
      <div className="bg-white rounded border border-gray-100 shadow-sm p-0.5">
        <DataTable
          columns={columns}
          data={data}
          searchKey="customerName"
          searchPlaceholder="Search by customer..."
        />
      </div>

      {/* ── View Order Modal – compact ── */}
      <Dialog open={openViewModal} onOpenChange={setOpenViewModal}>
        <DialogContent className="max-w-sm p-2 max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-[10px] font-bold">Order Details</DialogTitle>
          </DialogHeader>

          {!singleOrder ? (
            <div className="p-4 text-center text-[8px] text-muted-foreground">Loading...</div>
          ) : (
            <div className="space-y-2">
              <div className="flex justify-between items-center bg-muted p-1.5 rounded">
                <div>
                  <p className="text-[6px] text-muted-foreground">Order ID</p>
                  <p className="font-mono font-semibold text-[8px]">{singleOrder._id}</p>
                </div>
                <div className="text-right">
                  <p className="text-[6px] text-muted-foreground">Date</p>
                  <p className="text-[7px] font-medium">
                    {new Date(singleOrder.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <Card className="border-0 shadow-none">
                  <CardContent className="p-1.5">
                    <h4 className="text-[7px] font-semibold mb-0.5">Customer</h4>
                    <Separator className="mb-0.5" />
                    <p className="text-[7px] font-medium">
                      {singleOrder.shippingAddress?.fullName || singleOrder.user?.name}
                    </p>
                    <p className="text-[6px] text-muted-foreground">
                      {singleOrder.shippingAddress?.address}, {singleOrder.shippingAddress?.city}
                    </p>
                  </CardContent>
                </Card>
                <Card className="border-0 shadow-none">
                  <CardContent className="p-1.5">
                    <h4 className="text-[7px] font-semibold mb-0.5">Payment</h4>
                    <Separator className="mb-0.5" />
                    <div className="flex items-center gap-1">
                      <span className="text-[6px] font-semibold uppercase px-1 py-0 bg-primary/10 text-primary rounded">
                        {singleOrder.paymentInfo?.method || "N/A"}
                      </span>
                      <Badge variant={singleOrder.paymentStatus === "Paid" ? "default" : "secondary"} className="text-[6px] px-1 py-0">
                        {singleOrder.paymentStatus || singleOrder.paymentInfo?.status || "Pending"}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Card className="border-0 shadow-none">
                <CardContent className="p-1.5">
                  <h4 className="text-[7px] font-semibold mb-0.5">Items</h4>
                  <Separator className="mb-1" />
                  {singleOrder.subOrders?.length > 0 ? (
                    singleOrder.subOrders.map((sub, i) => (
                      <div key={i} className="mb-1 last:mb-0">
                        <p className="text-[6px] font-bold text-primary mb-0.5">
                          {sub.vendorId?.name || sub.vendorName}
                        </p>
                        {sub.items.map((item, idx) => (
                          <div key={idx} className="flex justify-between items-center mb-0.5 pl-1">
                            <span className="text-[7px]">
                              {item.name} <span className="text-muted-foreground">x{item.quantity}</span>
                            </span>
                            <span className="text-[7px] font-medium">{formatNaira(item.price)}</span>
                          </div>
                        ))}
                      </div>
                    ))
                  ) : (
                    singleOrder.items?.map((item, idx) => (
                      <div key={idx} className="flex justify-between items-center mb-0.5">
                        <span className="text-[7px]">
                          {item.name} <span className="text-muted-foreground">x{item.quantity}</span>
                        </span>
                        <span className="text-[7px] font-medium">{formatNaira(item.price)}</span>
                      </div>
                    ))
                  )}
                  <Separator className="my-1" />
                  <div className="flex justify-between items-center">
                    <span className="text-[8px] font-bold">Total</span>
                    <span className="text-[8px] font-bold text-emerald-600">
                      {formatNaira(singleOrder.totalPrice)}
                    </span>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ── Delete Dialog – compact ── */}
      <Dialog open={openDeleteDialog} onOpenChange={setOpenDeleteDialog}>
        <DialogContent className="max-w-xs p-2">
          <DialogHeader>
            <DialogTitle className="text-[10px] font-bold">Delete Order?</DialogTitle>
          </DialogHeader>
          <div className="py-1">
            <p className="text-[8px] text-gray-600">This action cannot be undone.</p>
          </div>
          <DialogFooter className="gap-1">
            <Button variant="outline" size="sm" className="h-6 text-[8px] px-2" onClick={() => setOpenDeleteDialog(false)}>Cancel</Button>
            <Button variant="destructive" size="sm" className="h-6 text-[8px] px-2" onClick={handleDeleteOrder}>Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Edit Order Modal (reuses EditProductModal) ── */}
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