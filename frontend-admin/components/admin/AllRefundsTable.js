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

  // ─── Desktop columns (minimised) ──────────────────────────────
  const columns = [
    {
      accessorKey: "id",
      header: "Order ID",
      cell: ({ row }) => <span className="text-[8px] font-mono font-medium">{row.original.id}</span>,
    },
    {
      accessorKey: "customerName",
      header: "Customer",
      cell: ({ row }) => <span className="text-[8px]">{row.original.customerName}</span>,
    },
    {
      accessorKey: "totalAmount",
      header: "Total",
      cell: ({ row }) => <span className="text-[8px] font-semibold text-emerald-600">{formatNaira(row.original.totalAmount)}</span>,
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
          <div className="min-w-[100px]">
            <Select
              value={status}
              onValueChange={(value) => handleStatusChange(id, value)}
            >
              <SelectTrigger className="h-6 text-[8px] px-1.5 rounded">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                {selectOptions.map((opt) => (
                  <SelectItem key={opt} value={opt} className="text-[8px]">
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
          className="h-6 w-6 text-blue-500"
          onClick={() => handleViewOrder(row.original.id)}
          title="View Order"
        >
          <Eye className="w-3 h-3" />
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
    <div className="p-0.5 sm:p-1 bg-gray-50 min-h-screen space-y-0.5">
      {/* ── Header – ultra compact ── */}
      <div className="flex items-center justify-between gap-1 p-1 bg-white rounded border border-gray-100 shadow-sm">
        <div className="flex items-center gap-1">
          <div className="w-5 h-5 rounded bg-orange-100 flex items-center justify-center">
            <Undo2 className="w-3 h-3 text-orange-600" />
          </div>
          <h2 className="text-[9px] font-bold text-gray-800">Refund Orders</h2>
          <span className="text-[8px] bg-orange-100 text-orange-700 px-1.5 py-0 rounded-full">
            {orders?.length || 0}
          </span>
        </div>
      </div>

      {/* ── Search – compact ── */}
      <div className="flex items-center gap-0.5 p-0.5 bg-white rounded border border-gray-100 shadow-sm">
        <Search className="w-3 h-3 text-gray-400 ml-0.5" />
        <Input
          placeholder="Search by ID, customer, or status..."
          value={searchQuery}
          onChange={handleSearchChange}
          className="border-none shadow-none focus-visible:ring-0 h-6 text-[8px] px-1 flex-1"
        />
      </div>

      {/* ── DataTable – micro cells ── */}
      <div className="bg-white rounded border border-gray-100 shadow-sm overflow-hidden">
        <DataTable columns={columns} data={rows} searchKey="id" />
      </div>

      {/* ── View Order Modal – compact ── */}
      <Dialog open={openViewModal} onOpenChange={setOpenViewModal}>
        <DialogContent className="max-w-sm p-2 max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-[10px] font-bold text-gray-900">Order Details</DialogTitle>
          </DialogHeader>
          <div className="py-1">
            {isLoading ? (
              <div className="flex justify-center p-2">
                <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
              </div>
            ) : singleOrder ? (
              <div className="border border-gray-200 rounded p-1.5 bg-white">
                <div className="space-y-1">
                  <h4 className="text-[8px] font-semibold text-gray-900">#{singleOrder._id}</h4>
                  <div className="flex items-center gap-1">
                    <span className="text-[7px] font-medium text-gray-600">Status:</span>
                    <span className="text-[7px] px-1.5 py-0 rounded-full bg-gray-100 text-gray-800">
                      {singleOrder.status}
                    </span>
                  </div>
                  <p className="text-[7px] text-gray-600">
                    <span className="font-medium">Total:</span> {formatNaira(singleOrder.totalPrice)}
                  </p>
                  {singleOrder.items?.length > 0 && (
                    <div className="mt-1">
                      <p className="text-[7px] font-medium text-gray-700 mb-0.5">Items:</p>
                      <ul className="space-y-0.5">
                        {singleOrder.items.map((item) => (
                          <li key={item._id} className="text-[7px] text-gray-600 bg-gray-50 p-1 rounded border border-gray-100 flex justify-between">
                            <span>{item.name} (x{item.quantity})</span>
                            <span>{formatNaira(item.price)}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-[8px] text-gray-400 text-center py-2">No details.</p>
            )}
          </div>
          <div className="flex justify-end pt-1 border-t border-gray-100">
            <Button
              size="sm"
              className="h-6 text-[8px] px-2"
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