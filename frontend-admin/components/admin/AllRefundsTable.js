// AllRefundsTable.js
import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { Eye, Search, Undo2, Loader2 } from "lucide-react";

import { fetchOrders, fetchSingleOrder, updateOrderStatus, adminRefundOrder } from "@/redux/adminSlice";
import Loader from "../admin/layout/Loader";
import { DataTable } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const formatNaira = (amount) => {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 2,
  }).format(amount);
};

const AllRefundsTable = () => {
  const dispatch = useDispatch();
  const { orders, singleOrder, isLoading } = useSelector((state) => state.admin);

  const [filteredOrders, setFilteredOrders] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [openViewModal, setOpenViewModal] = useState(false);

  useEffect(() => {
    dispatch(fetchOrders());
  }, [dispatch]);

  useEffect(() => {
    if (!orders?.length) {
      setFilteredOrders([]);
      return;
    }
    const lower = searchQuery.toLowerCase();
    const filtered = orders.filter(
      (order) =>
        order._id.toLowerCase().includes(lower) ||
        order.status.toLowerCase().includes(lower) ||
        order.shippingAddress.fullName.toLowerCase().includes(lower)
    );
    setFilteredOrders(filtered);
  }, [orders, searchQuery]);

  const handleSearchChange = (e) => setSearchQuery(e.target.value);

  const handleViewOrder = async (orderId) => {
    try {
      await dispatch(fetchSingleOrder(orderId));
      setOpenViewModal(true);
    } catch {
      toast.error("Failed to fetch order details.");
    }
  };

  const handleCloseViewModal = () => setOpenViewModal(false);

  const handleStatusChange = async (orderId, newStatus) => {
    try {
      if (newStatus === "refund_approved" || newStatus === "refund_rejected") {
        const result = await dispatch(adminRefundOrder({ orderId, status: newStatus }));
        if (result.type === "admin/adminRefundOrder/fulfilled") {
          toast.success("Refund status updated");
          dispatch(fetchOrders());
        } else {
          toast.error("Failed to update refund status");
        }
      } else {
        const result = await dispatch(updateOrderStatus({ id: orderId, status: newStatus }));
        if (result.type === "admin/updateOrderStatus/fulfilled") {
          toast.success(result.payload?.message || "Status updated");
          dispatch(fetchOrders());
        } else {
          toast.error("Failed to update order status");
        }
      }
    } catch (error) {
      toast.error("An error occurred while updating the order status.");
    }
  };

  // ─── Desktop columns ──────────────────────────────────────────
  const columns = [
    {
      accessorKey: "id",
      header: "Order ID",
      cell: ({ row }) => <span className="font-mono text-sm font-medium">{row.original.id}</span>,
    },
    {
      accessorKey: "customerName",
      header: "Customer",
      cell: ({ row }) => <span className="text-sm">{row.original.customerName}</span>,
    },
    {
      accessorKey: "totalAmount",
      header: "Total",
      cell: ({ row }) => <span className="font-semibold text-emerald-600 text-sm">{formatNaira(row.original.totalAmount)}</span>,
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        const status = row.original.status;
        const id = row.original.id;
        const isRefundPending = status === "Processing refund";
        const selectOptions = isRefundPending
          ? ["Processing refund", "refund_approved", "refund_rejected"]
          : ["processing", "shipped", "delivered", "cancelled", "Processing refund"];

        return (
          <div className="min-w-[120px]">
            <Select
              value={status}
              onValueChange={(value) => handleStatusChange(id, value)}
            >
              <SelectTrigger className="h-7 text-sm">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                {selectOptions.map((opt) => (
                  <SelectItem key={opt} value={opt} className="text-sm">
                    {opt === "refund_approved"
                      ? "Approve"
                      : opt === "refund_rejected"
                      ? "Reject"
                      : opt}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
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
          className="h-7 w-7 text-blue-500"
          onClick={() => handleViewOrder(row.original.id)}
          title="View Order"
        >
          <Eye className="w-4 h-4" />
        </Button>
      ),
    },
  ];

  const rows = filteredOrders.map((order) => ({
    id: order._id,
    customerName: order.shippingAddress.fullName,
    totalAmount: order.totalPrice,
    status: order.status,
  }));

  if (isLoading) return <Loader />;

  return (
    <div className="p-1 sm:p-2 md:p-3 bg-gray-50 min-h-screen space-y-1 sm:space-y-2">
      {/* ── Header ── */}
      <div className="flex items-center justify-between gap-2 p-2 bg-white rounded border border-gray-100 shadow-sm">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded bg-orange-100 flex items-center justify-center">
            <Undo2 className="w-4 h-4 text-orange-600" />
          </div>
          <h2 className="text-sm font-bold text-gray-800">Refund Orders</h2>
          <Badge variant="secondary" className="text-xs">
            {orders?.length || 0}
          </Badge>
        </div>
      </div>

      {/* ── Search ── */}
      <div className="flex items-center gap-1 p-1 bg-white rounded border border-gray-100 shadow-sm">
        <Search className="w-4 h-4 text-gray-400 ml-1" />
        <Input
          placeholder="Search by ID, customer, or status..."
          value={searchQuery}
          onChange={handleSearchChange}
          className="border-none shadow-none focus-visible:ring-0 h-7 text-sm px-2 flex-1"
        />
      </div>

      {/* ─── MOBILE CARD VIEW (hidden on md+) ─── */}
      <div className="block md:hidden space-y-2">
        {rows.length === 0 ? (
          <p className="text-center text-sm text-gray-400 py-4">No refund orders found.</p>
        ) : (
          rows.map((order) => {
            const isRefundPending = order.status === "Processing refund";
            const selectOptions = isRefundPending
              ? ["Processing refund", "refund_approved", "refund_rejected"]
              : ["processing", "shipped", "delivered", "cancelled", "Processing refund"];

            return (
              <div key={order.id} className="bg-white rounded border border-gray-100 p-3 shadow-sm space-y-1.5">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-semibold text-sm">#{order.id}</p>
                    <p className="text-xs text-gray-500">{order.customerName}</p>
                  </div>
                  <span className="font-bold text-emerald-600 text-sm">{formatNaira(order.totalAmount)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-600">Status:</span>
                  <Select
                    value={order.status}
                    onValueChange={(value) => handleStatusChange(order.id, value)}
                  >
                    <SelectTrigger className="h-6 text-xs w-[120px]">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      {selectOptions.map((opt) => (
                        <SelectItem key={opt} value={opt} className="text-xs">
                          {opt === "refund_approved"
                            ? "Approve"
                            : opt === "refund_rejected"
                            ? "Reject"
                            : opt}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex justify-end pt-1 border-t border-gray-50">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 text-blue-500"
                    onClick={() => handleViewOrder(order.id)}
                    title="View Order"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* ─── DESKTOP TABLE (hidden on mobile) ─── */}
      <div className="hidden md:block bg-white rounded border border-gray-100 shadow-sm overflow-hidden">
        <DataTable columns={columns} data={rows} searchKey="id" />
      </div>

      {/* ── View Order Modal – responsive ── */}
      <Dialog open={openViewModal} onOpenChange={setOpenViewModal}>
        <DialogContent className="max-w-sm sm:max-w-md md:max-w-lg p-3 md:p-4 max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold text-gray-900">Order Details</DialogTitle>
          </DialogHeader>
          <div className="py-2">
            {isLoading ? (
              <div className="flex justify-center p-4">
                <Loader2 className="w-5 h-5 animate-spin text-blue-500" />
              </div>
            ) : singleOrder ? (
              <div className="border border-gray-200 rounded p-3 bg-white space-y-2">
                <div className="flex justify-between items-start">
                  <h4 className="font-mono font-bold text-sm">#{singleOrder._id}</h4>
                  <Badge variant="outline" className="text-xs">
                    {singleOrder.status}
                  </Badge>
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <p className="text-xs text-gray-500">Customer</p>
                    <p className="font-medium">{singleOrder.shippingAddress?.fullName || "N/A"}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Total</p>
                    <p className="font-bold text-emerald-600">{formatNaira(singleOrder.totalPrice)}</p>
                  </div>
                </div>
                {singleOrder.items?.length > 0 && (
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Items</p>
                    <ul className="space-y-0.5">
                      {singleOrder.items.map((item) => (
                        <li key={item._id} className="text-sm bg-gray-50 p-1.5 rounded border border-gray-100 flex justify-between">
                          <span>{item.name} (x{item.quantity})</span>
                          <span>{formatNaira(item.price)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-gray-400 text-center py-4">No details available.</p>
            )}
          </div>
          <div className="flex justify-end pt-2 border-t border-gray-100">
            <Button
              size="sm"
              className="h-7 text-sm px-3"
              onClick={handleCloseViewModal}
            >
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AllRefundsTable;