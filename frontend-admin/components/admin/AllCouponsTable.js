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

  useEffect(() => {
    const lower = searchQuery.toLowerCase();
    const filtered = coupons.filter((coupon) =>
      (coupon?.name?.toLowerCase() || "").includes(lower) ||
      (coupon?._id?.toLowerCase() || "").includes(lower)
    );
    setFilteredCoupons(filtered);
  }, [searchQuery, coupons]);

  const formatDate = (dateStr) => {
    if (!dateStr) return "N/A";
    return new Date(dateStr).toLocaleDateString();
  };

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
    { accessorKey: "name", header: "Name" },
    { accessorKey: "value", header: "Value" },
    {
      accessorKey: "type",
      header: "Type",
      cell: ({ row }) => {
        const type = row.getValue("type");
        return (
          <Badge variant={type === "Purchase" ? "default" : "secondary"} className="text-[8px] px-1.5 py-0">
            {type}
          </Badge>
        );
      },
    },
    {
      accessorKey: "validityStart",
      header: "Start",
      cell: ({ row }) => formatDate(row.getValue("validityStart")),
    },
    {
      accessorKey: "validityEnd",
      header: "End",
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
            className="h-4 w-8"
          />
        );
      },
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => (
        <div className="flex gap-0.5">
          <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleEditModalOpen(row.original)}>
            <Edit className="w-3.5 h-3.5 text-blue-500" />
          </Button>
          <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleDeleteClick(row.original.id)}>
            <Trash2 className="w-3.5 h-3.5 text-red-500" />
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
    <div className="p-0.5 sm:p-1 bg-gray-50 min-h-screen space-y-0.5">
      {/* Header – ultra compact */}
      <div className="p-1 bg-white border border-gray-100 shadow-sm rounded flex flex-wrap items-center justify-between gap-1">
        <div className="flex items-center gap-1">
          <div className="w-5 h-5 rounded bg-blue-50 flex items-center justify-center">
            <Tag className="w-3 h-3 text-blue-600" />
          </div>
          <h2 className="text-[9px] font-bold text-gray-800">Coupons</h2>
          <Badge variant="secondary" className="text-[8px] px-1 py-0">{coupons?.length || 0}</Badge>
        </div>
        <Button size="sm" className="h-6 text-[8px] px-1.5 rounded" onClick={() => setOpenCreateModal(true)}>
          <Plus className="w-3 h-3 mr-0.5" /> Add
        </Button>
      </div>

      {/* Search – compact */}
      <div className="p-0.5 bg-white border border-gray-100 shadow-sm rounded flex items-center gap-0.5">
        <Search className="w-3 h-3 text-gray-400 ml-0.5" />
        <Input
          placeholder="Search by name or ID..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="border-none shadow-none focus-visible:ring-0 h-6 text-[8px] px-1"
        />
      </div>

      {/* DataTable – already minimal, but we pass compact classes */}
      <div className="bg-white rounded border border-gray-100 shadow-sm overflow-hidden">
        {filteredCoupons.length === 0 ? (
          <p className="text-[8px] text-gray-400 text-center py-4">No coupons found.</p>
        ) : (
          <DataTable columns={columns} data={rows} searchKey="name" />
        )}
      </div>

      {/* Edit Modal – compact */}
      <Dialog open={openEditModal} onOpenChange={setOpenEditModal}>
        <DialogContent className="max-w-sm p-2">
          <DialogHeader>
            <DialogTitle className="text-[10px] font-bold">Edit Coupon</DialogTitle>
          </DialogHeader>
          <div className="space-y-1.5 py-1">
            <div className="space-y-0.5">
              <label className="text-[8px] font-medium">Coupon Name</label>
              <Input
                name="name"
                value={updatedCoupon.name}
                onChange={(e) => setUpdatedCoupon({ ...updatedCoupon, name: e.target.value })}
                className="h-6 text-[8px] px-1.5 rounded"
              />
            </div>
            <div className="space-y-0.5">
              <label className="text-[8px] font-medium">Discount (%)</label>
              <Input
                name="value"
                type="number"
                value={updatedCoupon.value}
                onChange={(e) => setUpdatedCoupon({ ...updatedCoupon, value: e.target.value })}
                className="h-6 text-[8px] px-1.5 rounded"
              />
            </div>
            <div className="space-y-0.5">
              <label className="text-[8px] font-medium">Type</label>
              <Select
                value={updatedCoupon.type}
                onValueChange={(value) => setUpdatedCoupon({ ...updatedCoupon, type: value })}
              >
                <SelectTrigger className="h-6 text-[8px] px-1.5 rounded">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Purchase" className="text-[8px]">Purchase</SelectItem>
                  <SelectItem value="Delivery" className="text-[8px]">Delivery</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-0.5">
              <label className="text-[8px] font-medium">Status</label>
              <Select
                value={updatedCoupon.status}
                onValueChange={(value) => setUpdatedCoupon({ ...updatedCoupon, status: value })}
              >
                <SelectTrigger className="h-6 text-[8px] px-1.5 rounded">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active" className="text-[8px]">Active</SelectItem>
                  <SelectItem value="inactive" className="text-[8px]">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-0.5">
              <label className="text-[8px] font-medium">Validity Start</label>
              <Input
                type="date"
                value={updatedCoupon.validityStart}
                onChange={(e) => setUpdatedCoupon({ ...updatedCoupon, validityStart: e.target.value })}
                className="h-6 text-[8px] px-1.5 rounded"
              />
            </div>
            <div className="space-y-0.5">
              <label className="text-[8px] font-medium">Validity End</label>
              <Input
                type="date"
                value={updatedCoupon.validityEnd}
                onChange={(e) => setUpdatedCoupon({ ...updatedCoupon, validityEnd: e.target.value })}
                className="h-6 text-[8px] px-1.5 rounded"
              />
            </div>
          </div>
          <DialogFooter className="gap-1">
            <Button variant="outline" size="sm" className="h-6 text-[8px] px-2" onClick={() => setOpenEditModal(false)}>Cancel</Button>
            <Button size="sm" className="h-6 text-[8px] px-2" onClick={handleEditSubmit} disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create Modal – compact */}
      <Dialog open={openCreateModal} onOpenChange={setOpenCreateModal}>
        <DialogContent className="max-w-sm p-2">
          <DialogHeader>
            <DialogTitle className="text-[10px] font-bold">Create Coupon</DialogTitle>
          </DialogHeader>
          <div className="space-y-1.5 py-1">
            <div className="space-y-0.5">
              <label className="text-[8px] font-medium">Coupon Name</label>
              <Input
                name="code"
                value={newCoupon.code}
                onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value })}
                className="h-6 text-[8px] px-1.5 rounded"
              />
            </div>
            <div className="space-y-0.5">
              <label className="text-[8px] font-medium">Discount (%)</label>
              <Input
                name="discount"
                type="number"
                value={newCoupon.discount}
                onChange={(e) => setNewCoupon({ ...newCoupon, discount: e.target.value })}
                className="h-6 text-[8px] px-1.5 rounded"
              />
            </div>
            <div className="space-y-0.5">
              <label className="text-[8px] font-medium">Type</label>
              <Select
                value={newCoupon.type}
                onValueChange={(value) => setNewCoupon({ ...newCoupon, type: value })}
              >
                <SelectTrigger className="h-6 text-[8px] px-1.5 rounded">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Purchase" className="text-[8px]">Purchase</SelectItem>
                  <SelectItem value="Delivery" className="text-[8px]">Delivery</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-0.5">
              <label className="text-[8px] font-medium">Validity Start</label>
              <Input
                type="date"
                value={newCoupon.validityStart}
                onChange={(e) => setNewCoupon({ ...newCoupon, validityStart: e.target.value })}
                className="h-6 text-[8px] px-1.5 rounded"
              />
            </div>
            <div className="space-y-0.5">
              <label className="text-[8px] font-medium">Validity End</label>
              <Input
                type="date"
                value={newCoupon.validityEnd}
                onChange={(e) => setNewCoupon({ ...newCoupon, validityEnd: e.target.value })}
                className="h-6 text-[8px] px-1.5 rounded"
              />
            </div>
          </div>
          <DialogFooter className="gap-1">
            <Button variant="outline" size="sm" className="h-6 text-[8px] px-2" onClick={() => setOpenCreateModal(false)}>Cancel</Button>
            <Button size="sm" className="h-6 text-[8px] px-2" onClick={handleCreateSubmit} disabled={isSubmitting}>
              {isSubmitting ? "Creating..." : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog – compact */}
      <Dialog open={openDeleteDialog} onOpenChange={setOpenDeleteDialog}>
        <DialogContent className="max-w-xs p-2">
          <DialogHeader>
            <DialogTitle className="text-[10px] font-bold">Delete Coupon?</DialogTitle>
          </DialogHeader>
          <div className="py-1">
            <p className="text-[8px] text-gray-600">This cannot be undone.</p>
          </div>
          <DialogFooter className="gap-1">
            <Button variant="outline" size="sm" className="h-6 text-[8px] px-2" onClick={() => setOpenDeleteDialog(false)}>Cancel</Button>
            <Button variant="destructive" size="sm" className="h-6 text-[8px] px-2" onClick={handleDeleteConfirm} disabled={isSubmitting}>
              {isSubmitting ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AllCouponsTable;