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

// Nigerian Naira formatter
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

  const columns = [
    {
      accessorKey: "id",
      header: "Order ID",
      cell: ({ row }) => <span className="font-medium">{row.original.id}</span>,
    },
    {
      accessorKey: "customerName",
      header: "Customer Name",
    },
    {
      accessorKey: "totalAmount",
      header: "Total Amount",
      cell: ({ row }) => formatNaira(row.original.totalAmount),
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
          <div className="w-full min-w-[150px]">
            <Select
              value={status}
              onValueChange={(value) => handleStatusChange(id, value)}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select Status" />
              </SelectTrigger>
              <SelectContent>
                {selectOptions.map((opt) => (
                  <SelectItem key={opt} value={opt}>
                    {opt === "refund_approved"
                      ? "Approve Refund"
                      : opt === "refund_rejected"
                      ? "Reject Refund"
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
          onClick={() => handleViewOrder(row.original.id)}
          title="View Order"
        >
          <Eye className="w-4 h-4 text-blue-500" />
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
    <div className="p-4 sm:p-6 md:p-8 bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="p-6 mb-6 rounded-xl bg-white border border-gray-100 shadow-sm">
        <div className="flex justify-between items-center flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-orange-100 flex items-center justify-center">
              <Undo2 className="w-5 h-5 text-orange-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-800">Refund Orders</h2>
            <div className="px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-700 text-sm font-medium">
              {orders?.length || 0}
            </div>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="p-4 mb-6 rounded-xl bg-white border border-gray-100 shadow-sm flex items-center gap-3">
        <Search className="w-5 h-5 text-gray-400" />
        <Input
          placeholder="Search by order ID, customer name, or status..."
          value={searchQuery}
          onChange={handleSearchChange}
          className="border-none shadow-none focus-visible:ring-0 text-base flex-1"
        />
      </div>

      {/* Content: DataTable */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <DataTable columns={columns} data={rows} searchKey="id" />
      </div>

      {/* View Order Modal */}
      <Dialog open={openViewModal} onOpenChange={setOpenViewModal}>
        <DialogContent className="sm:max-w-[600px] bg-white rounded-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-gray-900">Order Details</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            {isLoading ? (
              <div className="flex justify-center p-6">
                <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
              </div>
            ) : singleOrder ? (
              <div className="border border-gray-200 rounded-xl overflow-hidden bg-white">
                <div className="p-5">
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">Order #{singleOrder._id}</h3>
                  <hr className="mb-4 border-gray-100" />
                  
                  <div className="space-y-3">
                    <p className="text-sm text-gray-700">
                      <span className="font-semibold text-gray-900 mr-2">Status:</span> 
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                        {singleOrder.status}
                      </span>
                    </p>
                    <p className="text-sm text-gray-700">
                      <span className="font-semibold text-gray-900 mr-2">Total:</span> 
                      {formatNaira(singleOrder.totalPrice)}
                    </p>
                    
                    <div className="mt-6">
                      <h4 className="font-semibold text-gray-900 mb-2">Items:</h4>
                      <ul className="space-y-2">
                        {singleOrder.items?.map((item) => (
                          <li key={item._id} className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg border border-gray-100">
                            <span className="font-medium text-gray-900">{item.name}</span> (x{item.quantity}) – {formatNaira(item.price)}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-sm text-gray-500 text-center py-6">
                Order details are not available.
              </p>
            )}
          </div>
          <div className="flex justify-end pt-4 border-t border-gray-100">
            <Button onClick={handleCloseViewModal}>
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AllRefundsTable;