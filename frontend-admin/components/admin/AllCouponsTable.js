import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { Edit, Trash2, Search, Plus, Tag } from "lucide-react";
import { fetchAllCoupons, adminUpdateCoupon, deleteCoupon, createCoupon } from "@/redux/adminSlice";
import Loader from "../admin/layout/Loader";

import { DataTable } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

const AllCouponsTable = () => {
  const dispatch = useDispatch();
  const { isLoading, adminInfo, coupons } = useSelector((state) => state.admin);

  const [filteredCoupons, setFilteredCoupons] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [openEditModal, setOpenEditModal] = useState(false);
  const [openCreateModal, setOpenCreateModal] = useState(false);
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [selectedCoupon, setSelectedCoupon] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [updatedCoupon, setUpdatedCoupon] = useState({
    name: "",
    value: "",
    type: "Purchase",
    status: "active",
    validityStart: "",
    validityEnd: "",
  });

  const [newCoupon, setNewCoupon] = useState({
    code: "",
    discount: "",
    type: "Purchase",
    status: "active",
    validityStart: "",
    validityEnd: "",
  });

  useEffect(() => {
    if (adminInfo) dispatch(fetchAllCoupons());
  }, [dispatch, adminInfo]);

  // Filter coupons based on search
  useEffect(() => {
    const lower = searchQuery.toLowerCase();
    const filtered = coupons.filter((coupon) =>
      (coupon?.name?.toLowerCase() || "").includes(lower) ||
      (coupon?._id?.toLowerCase() || "").includes(lower)
    );
    setFilteredCoupons(filtered);
  }, [searchQuery, coupons]);

  // Helper: Format date for display
  const formatDate = (dateStr) => {
    if (!dateStr) return "N/A";
    return new Date(dateStr).toLocaleDateString();
  };

  // Status toggle
  const handleStatusChange = async (id, currentStatus) => {
    const newStatus = currentStatus === "active" ? "inactive" : "active";
    const coupon = coupons.find((c) => c._id === id);
    if (!coupon) return;
    const updated = { ...coupon, status: newStatus };
    const result = await dispatch(adminUpdateCoupon({ couponId: id, couponData: updated }));
    if (result.type === "admin/adminUpdateCoupon/fulfilled") {
      toast.success("Status updated");
      dispatch(fetchAllCoupons());
    } else {
      toast.error("Failed to update status");
    }
  };

  // Edit handlers
  const handleEditModalOpen = (coupon) => {
    const start = coupon.validityStart?.split("T")[0] || "";
    const end = coupon.validityEnd?.split("T")[0] || "";
    setSelectedCoupon(coupon);
    setUpdatedCoupon({
      name: coupon.name || "",
      value: coupon.value?.replace("%", "") || "",
      type: coupon.type === "Purchase" ? "Purchase" : "Delivery",
      status: coupon.status,
      validityStart: start,
      validityEnd: end,
    });
    setOpenEditModal(true);
  };

  const handleEditSubmit = async () => {
    setIsSubmitting(true);
    const payload = {
      name: updatedCoupon.name,
      value: updatedCoupon.value,
      status: updatedCoupon.status,
      type: updatedCoupon.type,
      validityStart: updatedCoupon.validityStart,
      validityEnd: updatedCoupon.validityEnd,
    };
    const result = await dispatch(adminUpdateCoupon({ couponId: selectedCoupon.id, couponData: payload }));
    if (result.type === "admin/adminUpdateCoupon/fulfilled") {
      toast.success("Coupon updated");
      dispatch(fetchAllCoupons());
      setOpenEditModal(false);
    } else {
      toast.error("Update failed");
    }
    setIsSubmitting(false);
  };

  // Create handlers
  const handleCreateSubmit = async () => {
    if (!newCoupon.code || !newCoupon.discount || !newCoupon.validityStart || !newCoupon.validityEnd) {
      toast.error("Please fill all required fields");
      return;
    }
    setIsSubmitting(true);
    const payload = {
      ...newCoupon,
      vendorId: adminInfo?._id,
      discount: Number(newCoupon.discount),
    };
    const result = await dispatch(createCoupon(payload));
    if (result.type === "admin/createCoupon/fulfilled") {
      toast.success("Coupon created");
      dispatch(fetchAllCoupons());
      setOpenCreateModal(false);
      setNewCoupon({ code: "", discount: "", type: "Purchase", status: "active", validityStart: "", validityEnd: "" });
    } else {
      toast.error("Creation failed");
    }
    setIsSubmitting(false);
  };

  // Delete handlers
  const handleDeleteClick = (id) => {
    setSelectedCoupon(id);
    setOpenDeleteDialog(true);
  };
  const handleDeleteConfirm = async () => {
    setIsSubmitting(true);
    const result = await dispatch(deleteCoupon(selectedCoupon));
    if (result.type === "admin/deleteCoupon/fulfilled") {
      toast.success("Coupon deleted");
      dispatch(fetchAllCoupons());
    } else {
      toast.error("Delete failed");
    }
    setOpenDeleteDialog(false);
    setIsSubmitting(false);
  };

  const columns = [
    { accessorKey: "name", header: "Coupon Name" },
    { accessorKey: "value", header: "Value" },
    {
      accessorKey: "type",
      header: "Type",
      cell: ({ row }) => {
        const type = row.getValue("type");
        return (
          <Badge variant={type === "Purchase" ? "default" : "secondary"}>
            {type}
          </Badge>
        );
      },
    },
    {
      accessorKey: "validityStart",
      header: "Start Date",
      cell: ({ row }) => formatDate(row.getValue("validityStart")),
    },
    {
      accessorKey: "validityEnd",
      header: "End Date",
      cell: ({ row }) => formatDate(row.getValue("validityEnd")),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        const status = row.getValue("status");
        const id = row.original.id;
        return (
          <Switch
            checked={status === "active"}
            onCheckedChange={() => handleStatusChange(id, status)}
          />
        );
      },
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => (
        <div className="flex gap-2">
          <Button variant="ghost" size="icon" onClick={() => handleEditModalOpen(row.original)}>
            <Edit className="w-4 h-4 text-blue-500" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => handleDeleteClick(row.original.id)}>
            <Trash2 className="w-4 h-4 text-red-500" />
          </Button>
        </div>
      ),
    },
  ];

  const rows = filteredCoupons.map((c) => ({
    id: c._id,
    name: c.name,
    value: `${c.value}%`,
    type: c.type,
    validityStart: c.validityStart,
    validityEnd: c.validityEnd,
    status: c.status,
  }));

  if (isLoading) return <Loader />;

  return (
    <div className="p-4 sm:p-6 md:p-8 bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="p-6 mb-6 rounded-xl bg-white border border-gray-100 shadow-sm flex justify-between items-center flex-wrap gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
            <Tag className="w-5 h-5 text-blue-600" />
          </div>
          <h2 className="text-xl font-bold text-gray-800">Coupons List</h2>
          <Badge variant="secondary">{coupons?.length || 0}</Badge>
        </div>
        <Button onClick={() => setOpenCreateModal(true)} className="rounded-lg">
          <Plus className="w-4 h-4 mr-2" />
          Add Coupon
        </Button>
      </div>

      {/* Search */}
      <div className="p-4 mb-6 rounded-xl bg-white border border-gray-100 shadow-sm flex items-center gap-2">
        <Search className="w-5 h-5 text-gray-400" />
        <Input
          placeholder="Search by name or ID..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="border-none shadow-none focus-visible:ring-0"
        />
      </div>

      {/* Data Table */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        {filteredCoupons.length === 0 ? (
          <p className="text-sm text-gray-500 text-center py-8">No coupons found.</p>
        ) : (
          <DataTable columns={columns} data={rows} searchKey="name" />
        )}
      </div>

      {/* Edit Modal */}
      <Dialog open={openEditModal} onOpenChange={setOpenEditModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Coupon</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Coupon Name</label>
              <Input
                name="name"
                value={updatedCoupon.name}
                onChange={(e) => setUpdatedCoupon({ ...updatedCoupon, name: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Discount (%)</label>
              <Input
                name="value"
                type="number"
                value={updatedCoupon.value}
                onChange={(e) => setUpdatedCoupon({ ...updatedCoupon, value: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Type</label>
              <Select
                value={updatedCoupon.type}
                onValueChange={(value) => setUpdatedCoupon({ ...updatedCoupon, type: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Purchase">Purchase</SelectItem>
                  <SelectItem value="Delivery">Delivery</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Status</label>
              <Select
                value={updatedCoupon.status}
                onValueChange={(value) => setUpdatedCoupon({ ...updatedCoupon, status: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Validity Start</label>
              <Input
                type="date"
                value={updatedCoupon.validityStart}
                onChange={(e) => setUpdatedCoupon({ ...updatedCoupon, validityStart: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Validity End</label>
              <Input
                type="date"
                value={updatedCoupon.validityEnd}
                onChange={(e) => setUpdatedCoupon({ ...updatedCoupon, validityEnd: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenEditModal(false)}>Cancel</Button>
            <Button onClick={handleEditSubmit} disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create Modal */}
      <Dialog open={openCreateModal} onOpenChange={setOpenCreateModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create Coupon</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Coupon Name</label>
              <Input
                name="code"
                value={newCoupon.code}
                onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Discount (%)</label>
              <Input
                name="discount"
                type="number"
                value={newCoupon.discount}
                onChange={(e) => setNewCoupon({ ...newCoupon, discount: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Type</label>
              <Select
                value={newCoupon.type}
                onValueChange={(value) => setNewCoupon({ ...newCoupon, type: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Purchase">Purchase</SelectItem>
                  <SelectItem value="Delivery">Delivery</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Validity Start</label>
              <Input
                type="date"
                value={newCoupon.validityStart}
                onChange={(e) => setNewCoupon({ ...newCoupon, validityStart: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Validity End</label>
              <Input
                type="date"
                value={newCoupon.validityEnd}
                onChange={(e) => setNewCoupon({ ...newCoupon, validityEnd: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenCreateModal(false)}>Cancel</Button>
            <Button onClick={handleCreateSubmit} disabled={isSubmitting}>
              {isSubmitting ? "Creating..." : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={openDeleteDialog} onOpenChange={setOpenDeleteDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Confirm Deletion</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p className="text-gray-600">Are you sure you want to delete this coupon? This action cannot be undone.</p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenDeleteDialog(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDeleteConfirm} disabled={isSubmitting}>
              {isSubmitting ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AllCouponsTable;