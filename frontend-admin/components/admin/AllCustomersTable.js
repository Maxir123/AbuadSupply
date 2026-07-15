import React, { useEffect, useState } from "react";
import { useDispatch, useSelector }from "react-redux";
import { toast } from "react-toastify";
import { format } from "date-fns";
import { Edit, Trash2, Eye, Search, Users, Loader2 } from "lucide-react";

import {
  fetchAllUsers,
  updateUser,
  deleteUser,
  fetchUserOrders,
} from "@/redux/adminSlice";
import EditProductModal from "../common/ProductEditModal";
import Loader from "./layout/Loader";

import { DataTable } from "@/components/ui/data-table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const formatNaira = (amount) => {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 2,
  }).format(amount);
};

const AllCustomersTable = () => {
  const dispatch = useDispatch();
  const { isLoading, error, adminInfo, users, userOrders } = useSelector(
    (state) => state.admin
  );

  const [filteredUsers, setFilteredUsers] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [openEditModal, setOpenEditModal] = useState(false);
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [updatedUser, setUpdatedUser] = useState({
    name: "",
    email: "",
    phoneNumber: "",
    addresses: [],
  });
  const [openOrdersModal, setOpenOrdersModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (adminInfo) {
      dispatch(fetchAllUsers());
    }
  }, [dispatch, adminInfo]);

  useEffect(() => {
    const lower = searchQuery.toLowerCase();
    const filtered = (users || []).filter(
      (user) =>
        (user?.name?.toLowerCase() || "").includes(lower) ||
        (user?._id?.toLowerCase() || "").includes(lower) ||
        (user?.email?.toLowerCase() || "").includes(lower)
    );
    setFilteredUsers(filtered);
  }, [searchQuery, users]);

  const handleSearchChange = (e) => setSearchQuery(e.target.value);

  const handleEditModalOpen = (user) => {
    setSelectedUser(user);
    setUpdatedUser({
      name: user.name,
      email: user.email,
      phoneNumber: user.phoneNumber,
      addresses: user.addresses || [],
    });
    setOpenEditModal(true);
  };

  const handleEditModalClose = () => setOpenEditModal(false);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setUpdatedUser((prev) => ({ ...prev, [name]: value }));
  };

  const handleEditSubmit = async () => {
    setIsSubmitting(true);
    const result = await dispatch(
      updateUser({ id: selectedUser._id || selectedUser.id, updatedUser })
    );
    if (result.type === "admin/updateUser/fulfilled") {
      toast.success(result.payload?.message || "User updated");
      dispatch(fetchAllUsers());
      setOpenEditModal(false);
    } else {
      toast.error("User update failed");
    }
    setIsSubmitting(false);
  };

  const handleDeleteClick = (userId) => {
    setSelectedUser(userId);
    setOpenDeleteDialog(true);
  };

  const handleDeleteConfirm = async () => {
    setIsSubmitting(true);
    const result = await dispatch(deleteUser(selectedUser));
    if (result.type === "admin/deleteUser/fulfilled") {
      toast.success("User deleted");
      dispatch(fetchAllUsers());
      setOpenDeleteDialog(false);
    } else {
      toast.error("Delete failed");
    }
    setIsSubmitting(false);
  };

  const handleViewOrders = (userId) => {
    dispatch(fetchUserOrders(userId));
    setOpenOrdersModal(true);
  };

  // ─── Desktop columns (minimised) ──────────────────────────────
  const columns = [
    {
      accessorKey: "id",
      header: "ID",
      cell: ({ row }) => `…${String(row.original.id).slice(-6)}`,
    },
    {
      accessorKey: "joiningDate",
      header: "Joined",
      cell: ({ row }) =>
        row.original.joiningDate
          ? format(new Date(row.original.joiningDate), "MMM dd, yyyy")
          : "N/A",
    },
    { accessorKey: "name", header: "Name" },
    { accessorKey: "email", header: "Email" },
    { accessorKey: "phone", header: "Phone" },
    {
      accessorKey: "addresses",
      header: "Address",
      cell: ({ row }) => (
        <span className="text-[8px]" title={row.original.fullAddress}>
          {row.original.mainAddress || "No address"}
        </span>
      ),
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => (
        <div className="flex gap-0.5">
          <button
            title="Edit"
            className="p-0.5 text-blue-600 hover:bg-blue-100 rounded"
            onClick={() => handleEditModalOpen(row.original)}
          >
            <Edit size={12} />
          </button>
          <button
            title="Delete"
            className="p-0.5 text-red-600 hover:bg-red-100 rounded"
            onClick={() => handleDeleteClick(row.original.id)}
          >
            <Trash2 size={12} />
          </button>
          <button
            title="View Orders"
            className="p-0.5 text-teal-600 hover:bg-teal-100 rounded"
            onClick={() => handleViewOrders(row.original.id)}
          >
            <Eye size={12} />
          </button>
        </div>
      ),
    },
  ];

  const rows = filteredUsers.map((user) => ({
    id: user._id,
    _id: user._id,
    joiningDate: user.createdAt,
    name: user.name,
    email: user.email,
    phone: user.phoneNumber,
    phoneNumber: user.phoneNumber,
    addresses: user.addresses,
    mainAddress: user.addresses?.[0]?.street || "No address",
    fullAddress:
      user.addresses
        ?.map((a) => `${a.street}, ${a.city}, ${a.country}`)
        .join("; ") || "No address",
  }));

  // ─── Orders modal columns ──────────────────────────────────────
  const ordersColumns = [
    { accessorKey: "orderId", header: "Order ID" },
    {
      accessorKey: "orderDate",
      header: "Order Date",
      cell: ({ row }) =>
        row.original.orderDate
          ? format(new Date(row.original.orderDate), "MMM dd, yyyy")
          : "N/A",
    },
    { accessorKey: "status", header: "Status" },
    {
      accessorKey: "total",
      header: "Total",
      cell: ({ row }) => formatNaira(row.original.total),
    },
  ];

  const ordersRows = (userOrders || []).map((order) => ({
    id: order._id,
    orderId: order._id,
    orderDate: order.createdAt,
    status: order.status,
    total: order.totalPrice,
  }));

  if (error) {
    return (
      <div className="p-1">
        <div className="bg-red-100 text-red-700 p-1.5 rounded text-[8px]">
          {error}
        </div>
      </div>
    );
  }

  if (isLoading) return <Loader />;

  return (
    <div className="p-0.5 sm:p-1 bg-gray-50 min-h-screen space-y-0.5">
      {/* ── Header – ultra compact ── */}
      <div className="bg-white p-1 rounded border border-gray-100 flex flex-wrap items-center justify-between gap-1">
        <div className="flex items-center gap-1">
          <div className="w-5 h-5 rounded bg-blue-100 flex items-center justify-center text-blue-600">
            <Users size={12} />
          </div>
          <h2 className="text-[9px] font-bold">Customers</h2>
          <span className="bg-blue-100 text-blue-800 text-[8px] font-medium px-1.5 py-0 rounded-full">
            {users?.length || 0}
          </span>
        </div>
      </div>

      {/* ── Search – compact ── */}
      <div className="bg-white p-0.5 rounded border border-gray-100">
        <div className="relative w-full">
          <div className="absolute inset-y-0 left-0 flex items-center pl-1.5 pointer-events-none">
            <Search className="text-gray-400" size={12} />
          </div>
          <Input
            className="pl-6 w-full rounded h-6 text-[8px] px-1.5 border-0 focus-visible:ring-0"
            placeholder="Search by name, email, or ID..."
            value={searchQuery}
            onChange={handleSearchChange}
          />
        </div>
      </div>

      {/* ── DataTable – micro cells ── */}
      <div className="bg-white rounded border border-gray-100 overflow-hidden">
        <DataTable columns={columns} data={rows} searchKey="name" />
      </div>

      {/* ── Edit Modal (reuses EditProductModal, but we can pass compact props if needed) ── */}
      <EditProductModal
        open={openEditModal}
        onClose={handleEditModalClose}
        data={updatedUser}
        onInputChange={handleInputChange}
        onSave={handleEditSubmit}
        isCustomerEdit={true}
      />

      {/* ── Delete Dialog – compact ── */}
      <Dialog open={openDeleteDialog} onOpenChange={setOpenDeleteDialog}>
        <DialogContent className="max-w-xs p-2">
          <DialogHeader>
            <DialogTitle className="text-[10px] font-bold">Delete User?</DialogTitle>
          </DialogHeader>
          <div className="py-1">
            <p className="text-[8px] text-gray-600">This action cannot be undone.</p>
          </div>
          <DialogFooter className="gap-1">
            <Button
              variant="outline"
              size="sm"
              className="h-6 text-[8px] px-2"
              onClick={() => setOpenDeleteDialog(false)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              className="h-6 text-[8px] px-2"
              onClick={handleDeleteConfirm}
              disabled={isSubmitting}
            >
              {isSubmitting && <Loader2 className="mr-0.5 h-3 w-3 animate-spin" />}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Orders Modal – compact ── */}
      <Dialog open={openOrdersModal} onOpenChange={setOpenOrdersModal}>
        <DialogContent className="max-w-2xl p-2">
          <DialogHeader>
            <DialogTitle className="text-[10px] font-bold">
              Orders by{" "}
              {userOrders?.[0]?.user?.name || selectedUser?.name || "Customer"}
            </DialogTitle>
          </DialogHeader>
          <div className="py-1 overflow-x-auto">
            {!userOrders ? (
              <div className="flex justify-center p-2">
                <Loader2 className="animate-spin text-gray-400" size={16} />
              </div>
            ) : userOrders.length === 0 ? (
              <p className="text-center text-[8px] text-gray-500 py-4">
                No orders found.
              </p>
            ) : (
              <DataTable
                columns={ordersColumns}
                data={ordersRows}
                searchKey="orderId"
              />
            )}
          </div>
          <DialogFooter>
            <Button
              size="sm"
              className="h-6 text-[8px] px-2"
              onClick={() => setOpenOrdersModal(false)}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AllCustomersTable;