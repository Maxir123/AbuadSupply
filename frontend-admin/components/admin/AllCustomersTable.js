import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import InlineAlert from "@/components/common/InlineAlert";
import { format } from "date-fns";
import { Edit, Trash2, Eye, Search, Users, Loader2 , MoreVertical, Ban, Key} from 'lucide-react';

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
import { Badge } from "@/components/ui/badge";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";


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
  const [alert, setAlert] = useState(null);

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
      setAlert({ type: "success", message: result.payload?.message || "User updated" });
      dispatch(fetchAllUsers());
      setOpenEditModal(false);
    } else {
      setAlert({ type: "error", message: "User update failed" });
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
      setAlert({ type: "success", message: "User deleted" });
      dispatch(fetchAllUsers());
      setOpenDeleteDialog(false);
    } else {
      setAlert({ type: "error", message: "Delete failed" });
    }
    setIsSubmitting(false);
  };

  const handleViewOrders = (userId) => {
    dispatch(fetchUserOrders(userId));
    setOpenOrdersModal(true);
  };

  // ─── Desktop columns ──────────────────────────────────────────
  const columns = [
    {
      accessorKey: "id",
      header: "ID",
      cell: ({ row }) => (
        <span className="text-xs font-mono">…{String(row.original.id).slice(-6)}</span>
      ),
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
        <span className="text-xs" title={row.original.fullAddress}>
          {row.original.mainAddress || "No address"}
        </span>
      ),
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-muted rounded-full">
              <MoreVertical className="h-4 w-4 text-muted-foreground" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem onClick={() => handleEditModalOpen(row.original)} className="text-xs sm:text-sm py-2 cursor-pointer">
              <Edit className="mr-2 h-4 w-4 text-muted-foreground" /> Edit Info
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleViewOrders(row.original.id)} className="text-xs sm:text-sm py-2 cursor-pointer">
              <Eye className="mr-2 h-4 w-4 text-muted-foreground" /> View Orders
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => setAlert({ type: "success", message: "Password reset email sent" })} className="text-xs sm:text-sm py-2 cursor-pointer">
              <Key className="mr-2 h-4 w-4 text-muted-foreground" /> Reset Password
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setAlert({ type: "success", message: "Account suspended" })} className="text-xs sm:text-sm py-2 cursor-pointer text-orange-600 focus:bg-orange-50 focus:text-orange-600">
              <Ban className="mr-2 h-4 w-4" /> Suspend Account
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleDeleteClick(row.original.id)} className="text-xs sm:text-sm py-2 cursor-pointer text-destructive focus:bg-destructive/10 focus:text-destructive">
              <Trash2 className="mr-2 h-4 w-4" /> Delete User
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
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
    mainAddress: (() => {
      const a = user.addresses?.[0];
      if (!a) return "No address";
      if (a.deliveryType === "campus" || a.hostelName) {
        return `Campus: ${a.hostelName || "N/A"}, Rm ${a.roomNumber || "N/A"}`;
      }
      return a.street || a.city || "No address";
    })(),
    fullAddress:
      user.addresses
        ?.map((a) => {
          if (a.deliveryType === "campus" || a.hostelName) {
            return `Campus: ${a.hostelName || "N/A"}, Rm ${a.roomNumber || "N/A"}`;
          }
          const parts = [a.street, a.city, a.state, a.country].filter(Boolean);
          return parts.length > 0 ? parts.join(", ") : "No address";
        })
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
      <div className="p-2">
        <div className="bg-red-100 text-red-700 p-2 rounded text-sm">{error}</div>
      </div>
    );
  }

  if (isLoading) return <Loader />;

  return (
    <div className="p-1 sm:p-2 bg-gray-50 min-h-screen space-y-1 sm:space-y-2">
      {/* ── Header ── */}
      <div className="bg-white p-2 rounded border border-gray-100 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded bg-blue-100 flex items-center justify-center text-blue-600">
            <Users size={14} />
          </div>
          <h2 className="text-sm font-bold">Customers</h2>
          <Badge variant="secondary" className="text-xs">
            {users?.length || 0}
          </Badge>
        </div>
      </div>

      <InlineAlert type={alert?.type} message={alert?.message} onClose={() => setAlert(null)} />

      {/* ── Search ── */}
      <div className="bg-white p-1 rounded border border-gray-100">
        <div className="relative w-full">
          <div className="absolute inset-y-0 left-0 flex items-center pl-2 pointer-events-none">
            <Search className="text-gray-400" size={14} />
          </div>
          <Input
            className="pl-7 w-full rounded h-8 text-sm border-0 focus-visible:ring-0"
            placeholder="Search by name, email, or ID..."
            value={searchQuery}
            onChange={handleSearchChange}
          />
        </div>
      </div>

      {/* ─── Mobile card view (hidden on md+) ─── */}
      <div className="block md:hidden space-y-2">
        {rows.length === 0 ? (
          <p className="text-center text-sm text-gray-400 py-4">No customers found.</p>
        ) : (
          rows.map((user) => (
            <div key={user.id} className="bg-white rounded border border-gray-100 p-3 shadow-sm space-y-1.5">
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-semibold text-sm">{user.name}</p>
                  <p className="text-xs text-gray-500">{user.email}</p>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="sm" className="h-8 px-2.5 text-xs font-medium gap-1 text-muted-foreground hover:text-foreground">
                      <span>Actions</span>
                      <MoreVertical className="h-3.5 w-3.5" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    <DropdownMenuItem onClick={() => handleEditModalOpen(user)} className="text-xs sm:text-sm py-2 cursor-pointer">
                      <Edit className="mr-2 h-4 w-4 text-muted-foreground" /> Edit Info
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleViewOrders(user.id)} className="text-xs sm:text-sm py-2 cursor-pointer">
                      <Eye className="mr-2 h-4 w-4 text-muted-foreground" /> View Orders
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => setAlert({ type: "success", message: "Password reset email sent" })} className="text-xs sm:text-sm py-2 cursor-pointer">
                      <Key className="mr-2 h-4 w-4 text-muted-foreground" /> Reset Password
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setAlert({ type: "success", message: "Account suspended" })} className="text-xs sm:text-sm py-2 cursor-pointer text-orange-600 focus:bg-orange-50 focus:text-orange-600">
                      <Ban className="mr-2 h-4 w-4" /> Suspend Account
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleDeleteClick(user.id)} className="text-xs sm:text-sm py-2 cursor-pointer text-destructive focus:bg-destructive/10 focus:text-destructive">
                      <Trash2 className="mr-2 h-4 w-4" /> Delete User
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
              <div className="grid grid-cols-2 gap-1 text-xs text-gray-600">
                <span>ID: …{String(user.id).slice(-6)}</span>
                <span>Joined: {user.joiningDate ? format(new Date(user.joiningDate), "MMM dd, yyyy") : "N/A"}</span>
                <span>Phone: {user.phone || "—"}</span>
                <span>Address: {user.mainAddress || "No address"}</span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* ─── Desktop table (hidden on mobile) ─── */}
      <div className="hidden md:block bg-white rounded border border-gray-100 overflow-hidden">
        <DataTable columns={columns} data={rows} searchKey="name" />
      </div>

      {/* ─── Modals (unchanged) ──────────────────────────────────── */}
      <EditProductModal
        open={openEditModal}
        onClose={handleEditModalClose}
        data={updatedUser}
        onInputChange={handleInputChange}
        onSave={handleEditSubmit}
        isCustomerEdit={true}
      />

      <Dialog open={openDeleteDialog} onOpenChange={setOpenDeleteDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold">Delete User?</DialogTitle>
          </DialogHeader>
          <div className="py-2">
            <p className="text-sm text-gray-600">This action cannot be undone.</p>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" size="sm" onClick={() => setOpenDeleteDialog(false)}>
              Cancel
            </Button>
            <Button variant="destructive" size="sm" onClick={handleDeleteConfirm} disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-1 h-3 w-3 animate-spin" />}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={openOrdersModal} onOpenChange={setOpenOrdersModal}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold">
              Orders by{" "}
              {userOrders?.[0]?.user?.name || selectedUser?.name || "Customer"}
            </DialogTitle>
          </DialogHeader>
          <div className="py-2 overflow-x-auto">
            {!userOrders ? (
              <div className="flex justify-center p-4">
                <Loader2 className="animate-spin text-gray-400 h-5 w-5" />
              </div>
            ) : userOrders.length === 0 ? (
              <p className="text-center text-sm text-gray-500 py-4">No orders found.</p>
            ) : (
              <DataTable columns={ordersColumns} data={ordersRows} searchKey="orderId" />
            )}
          </div>
          <DialogFooter>
            <Button size="sm" onClick={() => setOpenOrdersModal(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AllCustomersTable;