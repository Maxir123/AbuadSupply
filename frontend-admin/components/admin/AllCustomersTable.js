import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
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

// Nigerian Naira formatter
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

  // Fetch users on mount
  useEffect(() => {
    if (adminInfo) {
      dispatch(fetchAllUsers());
    }
  }, [dispatch, adminInfo]);

  // Filter users based on search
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

  // Edit handlers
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

  // Delete handlers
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

  // View orders
  const handleViewOrders = (userId) => {
    dispatch(fetchUserOrders(userId));
    setOpenOrdersModal(true);
  };

  // DataGrid columns (desktop)
  const columns = [
    {
      accessorKey: "id",
      header: "ID",
      cell: ({ row }) => `...${String(row.original.id).slice(-6)}`,
    },
    {
      accessorKey: "joiningDate",
      header: "Joining Date",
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
        <span title={row.original.fullAddress}>
          {row.original.mainAddress || "No address"}
        </span>
      ),
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => (
        <div className="flex gap-2">
          <button
            title="Edit"
            className="p-1 text-blue-600 hover:bg-blue-100 rounded"
            onClick={() => handleEditModalOpen(row.original)}
          >
            <Edit size={18} />
          </button>
          <button
            title="Delete"
            className="p-1 text-red-600 hover:bg-red-100 rounded"
            onClick={() => handleDeleteClick(row.original.id)}
          >
            <Trash2 size={18} />
          </button>
          <button
            title="View Orders"
            className="p-1 text-teal-600 hover:bg-teal-100 rounded"
            onClick={() => handleViewOrders(row.original.id)}
          >
            <Eye size={18} />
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

  // Orders modal columns (desktop)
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
      <div className="p-6">
        <div className="bg-red-100 text-red-700 p-4 rounded-md">
          {error}
        </div>
      </div>
    );
  }

  if (isLoading) return <Loader />;

  return (
    <div className="p-4 md:p-8 bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="bg-white p-6 mb-6 rounded-xl border border-gray-100 flex flex-wrap justify-between items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600">
            <Users size={20} />
          </div>
          <h2 className="text-xl font-bold">Customers List</h2>
          <span className="bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-0.5 rounded-full">
            {users?.length || 0}
          </span>
        </div>
      </div>

      {/* Search */}
      <div className="bg-white p-4 mb-6 rounded-xl border border-gray-100">
        <div className="relative w-full">
          <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
            <Search className="text-gray-400" size={20} />
          </div>
          <Input
            className="pl-10 w-full rounded-lg"
            placeholder="Search by name, email, or ID..."
            value={searchQuery}
            onChange={handleSearchChange}
          />
        </div>
      </div>

      {/* Content: DataTable */}
      <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
        <DataTable columns={columns} data={rows} searchKey="name" />
      </div>

      {/* Edit User Modal */}
      <EditProductModal
        open={openEditModal}
        onClose={handleEditModalClose}
        data={updatedUser}
        onInputChange={handleInputChange}
        onSave={handleEditSubmit}
        isCustomerEdit={true}
      />

      {/* Delete Confirmation Dialog */}
      <Dialog open={openDeleteDialog} onOpenChange={setOpenDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Deletion</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p className="text-gray-700">
              Are you sure you want to delete this user? This action cannot be undone.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenDeleteDialog(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteConfirm}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <Loader2 className="animate-spin mr-2" size={16} />
              ) : null}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Orders Modal */}
      <Dialog open={openOrdersModal} onOpenChange={setOpenOrdersModal}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>
              Orders by{" "}
              {userOrders?.[0]?.user?.name || selectedUser?.name || "Customer"}
            </DialogTitle>
          </DialogHeader>
          <div className="py-4 overflow-x-auto">
            {!userOrders ? (
              <div className="flex justify-center p-6">
                <Loader2 className="animate-spin text-gray-500" size={32} />
              </div>
            ) : userOrders.length === 0 ? (
              <p className="text-center text-gray-500 py-8">
                No orders found for this customer.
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
            <Button onClick={() => setOpenOrdersModal(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AllCustomersTable;