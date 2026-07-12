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

  const columns = [
    {
      accessorKey: "id",
      header: "Order ID",
      cell: ({ row }) => <span className="font-mono text-xs">{row.original.id.slice(-8)}</span>,
    },
    {
      accessorKey: "customerName",
      header: "Customer Name",
      cell: ({ row }) => <span className="font-medium">{row.original.customerName}</span>,
    },
    {
      accessorKey: "totalAmount",
      header: "Total Amount",
      cell: ({ row }) => <span className="font-semibold text-emerald-600">{formatNaira(row.original.totalAmount)}</span>,
    },
    {
      accessorKey: "paymentMethod",
      header: "Payment",
      cell: ({ row }) => <span className="uppercase text-xs font-bold text-muted-foreground">{row.original.paymentMethod}</span>,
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
            <SelectTrigger className="w-[140px] h-8 text-xs">
              <SelectValue placeholder="Select Status" />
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
                <SelectItem key={s} value={s}>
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
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" className="h-8 w-8 text-blue-500" onClick={() => handleOrderEdit(row.original)}>
            <Edit className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDeleteConfirmation(row.original.id)}>
            <Trash2 className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="icon" className="h-8 w-8 text-emerald-500" onClick={() => handleViewOrder(row.original.id)}>
            <Eye className="h-4 w-4" />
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
    <div className="flex-1 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">Orders</h2>
      </div>

      <div className="bg-background rounded-lg border shadow-sm p-4">
        <DataTable
          columns={columns}
          data={data}
          searchKey="customerName"
          searchPlaceholder="Search by customer name..."
        />
      </div>

      {/* View Order Modal */}
      <Dialog open={openViewModal} onOpenChange={setOpenViewModal}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">Order Details</DialogTitle>
          </DialogHeader>

          {!singleOrder ? (
            <div className="p-8 text-center text-muted-foreground">Loading details...</div>
          ) : (
            <div className="space-y-6">
              <div className="flex justify-between items-center bg-muted p-4 rounded-lg">
                <div>
                  <p className="text-xs text-muted-foreground">Order ID</p>
                  <p className="font-mono font-semibold">{singleOrder._id}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-muted-foreground">Date</p>
                  <p className="font-medium text-sm">
                    {new Date(singleOrder.createdAt).toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Card>
                  <CardContent className="p-4">
                    <h4 className="font-semibold mb-2">Customer</h4>
                    <Separator className="mb-2" />
                    <p className="text-sm font-medium">
                      {singleOrder.shippingAddress?.fullName || singleOrder.user?.name}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {singleOrder.shippingAddress?.address}, {singleOrder.shippingAddress?.city}
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <h4 className="font-semibold mb-2">Payment</h4>
                    <Separator className="mb-2" />
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-semibold uppercase px-2 py-1 bg-primary/10 text-primary rounded">
                        {singleOrder.paymentInfo?.method || "N/A"}
                      </span>
                      <Badge variant={singleOrder.paymentStatus === "Paid" ? "default" : "secondary"}>
                        {singleOrder.paymentStatus || singleOrder.paymentInfo?.status || "Pending"}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardContent className="p-4">
                  <h4 className="font-semibold mb-2">Order Items</h4>
                  <Separator className="mb-4" />
                  
                  {singleOrder.subOrders?.length > 0 ? (
                    singleOrder.subOrders.map((sub, i) => (
                      <div key={i} className="mb-4 last:mb-0">
                        <p className="text-xs font-bold text-primary mb-2">
                          Vendor: {sub.vendorId?.name || sub.vendorName}
                        </p>
                        {sub.items.map((item, idx) => (
                          <div key={idx} className="flex justify-between items-center mb-2 pl-2">
                            <span className="text-sm">
                              {item.name} <span className="text-muted-foreground">x{item.quantity}</span>
                            </span>
                            <span className="font-medium text-sm">{formatNaira(item.price)}</span>
                          </div>
                        ))}
                      </div>
                    ))
                  ) : (
                    singleOrder.items?.map((item, idx) => (
                      <div key={idx} className="flex justify-between items-center mb-2">
                        <span className="text-sm">
                          {item.name} <span className="text-muted-foreground">x{item.quantity}</span>
                        </span>
                        <span className="font-medium text-sm">{formatNaira(item.price)}</span>
                      </div>
                    ))
                  )}

                  <Separator className="my-4" />
                  <div className="flex justify-between items-center">
                    <span className="font-bold">Total</span>
                    <span className="font-bold text-lg text-emerald-600">
                      {formatNaira(singleOrder.totalPrice)}
                    </span>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <Dialog open={openDeleteDialog} onOpenChange={setOpenDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Deletion</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p>Are you sure you want to delete this order? This action cannot be undone.</p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenDeleteDialog(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDeleteOrder}>Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Order Modal (Legacy) */}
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