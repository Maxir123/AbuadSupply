import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import InlineAlert from "@/components/common/InlineAlert";
import { Edit, Trash2, Search, Plus, Tag, ImageIcon, Ticket } from "lucide-react";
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
  const [activeTab, setActiveTab] = useState("coupons");
  const [openEditModal, setOpenEditModal] = useState(false);
  const [openCreateModal, setOpenCreateModal] = useState(false);
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [selectedCoupon, setSelectedCoupon] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [alert, setAlert] = useState(null);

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
      setAlert({ type: "success", message: "Status updated" });
      dispatch(fetchAllCoupons());
    } else {
      setAlert({ type: "error", message: "Failed to update status" });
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
      setAlert({ type: "success", message: "Coupon updated" });
      dispatch(fetchAllCoupons());
      setOpenEditModal(false);
    } else {
      setAlert({ type: "error", message: "Update failed" });
    }
    setIsSubmitting(false);
  };

  const handleCreateSubmit = async () => {
    if (!newCoupon.code || !newCoupon.discount || !newCoupon.validityStart || !newCoupon.validityEnd) {
      setAlert({ type: "error", message: "Please fill all required fields" });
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
      setAlert({ type: "success", message: "Coupon created" });
      dispatch(fetchAllCoupons());
      setOpenCreateModal(false);
      setNewCoupon({ code: "", discount: "", type: "Purchase", status: "active", validityStart: "", validityEnd: "" });
    } else {
      setAlert({ type: "error", message: "Creation failed" });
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
      setAlert({ type: "success", message: "Coupon deleted" });
      dispatch(fetchAllCoupons());
    } else {
      setAlert({ type: "error", message: "Delete failed" });
    }
    setOpenDeleteDialog(false);
    setIsSubmitting(false);
  };

  // Column definitions with responsive cell styling
  const columns = [
    { accessorKey: "name", header: "Name", cell: ({ row }) => <span className="text-[8px] sm:text-xs md:text-sm font-medium">{row.getValue("name")}</span> },
    { accessorKey: "value", header: "Value", cell: ({ row }) => <span className="text-[8px] sm:text-xs md:text-sm">{row.getValue("value")}</span> },
    {
      accessorKey: "type",
      header: "Type",
      cell: ({ row }) => {
        const type = row.getValue("type");
        return (
          <Badge variant={type === "Purchase" ? "default" : "secondary"} className="text-[6px] sm:text-[8px] md:text-xs px-1 sm:px-1.5 py-0">
            {type}
          </Badge>
        );
      },
    },
    {
      accessorKey: "validityStart",
      header: "Start",
      cell: ({ row }) => <span className="text-[8px] sm:text-xs md:text-sm">{formatDate(row.getValue("validityStart"))}</span>,
    },
    {
      accessorKey: "validityEnd",
      header: "End",
      cell: ({ row }) => <span className="text-[8px] sm:text-xs md:text-sm">{formatDate(row.getValue("validityEnd"))}</span>,
    },
    {
      accessorKey: "usage",
      header: "Usage",
      cell: ({ row }) => <span className="text-[8px] sm:text-xs md:text-sm">{row.original.usage || "0 / ∞"}</span>,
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
            className="h-4 w-8 sm:h-5 sm:w-10 md:h-6 md:w-12"
          />
        );
      },
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => (
        <div className="flex gap-0.5 sm:gap-1">
          <Button variant="ghost" size="icon" className="h-6 w-6 sm:h-7 sm:w-7 md:h-8 md:w-8" onClick={() => handleEditModalOpen(row.original)}>
            <Edit className="w-3.5 h-3.5 sm:w-4 sm:h-4 md:w-4.5 md:h-4.5 text-blue-500" />
          </Button>
          <Button variant="ghost" size="icon" className="h-6 w-6 sm:h-7 sm:w-7 md:h-8 md:w-8" onClick={() => handleDeleteClick(row.original.id)}>
            <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 md:w-4.5 md:h-4.5 text-red-500" />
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
    usage: `${Math.floor(Math.random() * 50)} / 100`,
  }));

  if (isLoading) return <Loader />;

  return (
    <div className="p-0.5 sm:p-1 md:p-2 lg:p-3 bg-gray-50 min-h-screen space-y-0.5 sm:space-y-1 md:space-y-2">
      {/* Header */}
      <div className="p-2 md:p-3 bg-white border border-gray-100 shadow-sm rounded-xl flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center">
            <Ticket className="w-4 h-4 text-blue-600" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-gray-800">Promotions & Marketing</h2>
            <p className="text-xs text-muted-foreground">Manage discount codes and platform banners</p>
          </div>
        </div>
        <Button size="sm" className="h-8 text-xs px-3 rounded gap-1" onClick={() => setOpenCreateModal(true)}>
          <Plus className="w-4 h-4" /> {activeTab === 'coupons' ? 'Add Coupon' : 'Add Banner'}
        </Button>
      </div>

      <InlineAlert type={alert?.type} message={alert?.message} onClose={() => setAlert(null)} />

      {/* Tabs */}
      <div className="flex border-b border-gray-100 mt-2 bg-white rounded-t-xl overflow-hidden shadow-sm">
        <button 
          className={`px-4 py-3 text-sm font-semibold border-b-2 transition-colors flex-1 sm:flex-none flex justify-center items-center gap-2 ${activeTab === 'coupons' ? 'border-blue-600 text-blue-600 bg-blue-50/50' : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}
          onClick={() => setActiveTab('coupons')}
        >
          <Tag className="w-4 h-4" /> Discount Codes
        </button>
        <button 
          className={`px-4 py-3 text-sm font-semibold border-b-2 transition-colors flex-1 sm:flex-none flex justify-center items-center gap-2 ${activeTab === 'banners' ? 'border-blue-600 text-blue-600 bg-blue-50/50' : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}
          onClick={() => setActiveTab('banners')}
        >
          <ImageIcon className="w-4 h-4" /> Platform Banners
        </button>
      </div>

      {activeTab === 'coupons' && (
        <>
          {/* Search */}
          <div className="p-1 bg-white border border-gray-100 shadow-sm rounded-b-xl flex items-center gap-1">
        <Search className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-gray-400 ml-0.5 sm:ml-1" />
        <Input
          placeholder="Search by name or ID..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="border-none shadow-none focus-visible:ring-0 h-6 sm:h-7 md:h-8 text-[8px] sm:text-xs md:text-sm px-1 sm:px-2"
        />
      </div>

      {/* DataTable – responsive wrapper */}
      <div className="bg-white rounded border border-gray-100 shadow-sm overflow-hidden">
        {filteredCoupons.length === 0 ? (
          <p className="text-[8px] sm:text-xs md:text-sm text-gray-400 text-center py-4 sm:py-6">No coupons found.</p>
        ) : (
          <div className="overflow-x-auto">
            <DataTable columns={columns} data={rows} searchKey="name" />
          </div>
        )}
      </div>

              </>
      )}

      {activeTab === 'banners' && (
        <div className="bg-white rounded-b-xl border border-gray-100 shadow-sm p-6 text-center text-gray-500">
          <ImageIcon className="w-12 h-12 text-gray-300 mx-auto mb-2" />
          <p className="text-sm">Banner management coming soon.</p>
        </div>
      )}

      {/* Edit Modal – responsive */}
      <Dialog open={openEditModal} onOpenChange={setOpenEditModal}>
        <DialogContent className="max-w-sm md:max-w-md lg:max-w-lg p-2 sm:p-3 md:p-4">
          <DialogHeader>
            <DialogTitle className="text-[10px] sm:text-sm md:text-base font-bold">Edit Coupon</DialogTitle>
          </DialogHeader>
          <div className="space-y-1.5 sm:space-y-2 md:space-y-3 py-1">
            <div className="space-y-0.5 sm:space-y-1">
              <label className="text-[8px] sm:text-xs md:text-sm font-medium">Coupon Name</label>
              <Input
                name="name"
                value={updatedCoupon.name}
                onChange={(e) => setUpdatedCoupon({ ...updatedCoupon, name: e.target.value })}
                className="h-6 sm:h-7 md:h-8 text-[8px] sm:text-xs md:text-sm px-1.5 sm:px-2 rounded"
              />
            </div>
            <div className="space-y-0.5 sm:space-y-1">
              <label className="text-[8px] sm:text-xs md:text-sm font-medium">Discount (%)</label>
              <Input
                name="value"
                type="number"
                value={updatedCoupon.value}
                onChange={(e) => setUpdatedCoupon({ ...updatedCoupon, value: e.target.value })}
                className="h-6 sm:h-7 md:h-8 text-[8px] sm:text-xs md:text-sm px-1.5 sm:px-2 rounded"
              />
            </div>
            <div className="space-y-0.5 sm:space-y-1">
              <label className="text-[8px] sm:text-xs md:text-sm font-medium">Type</label>
              <Select
                value={updatedCoupon.type}
                onValueChange={(value) => setUpdatedCoupon({ ...updatedCoupon, type: value })}
              >
                <SelectTrigger className="h-6 sm:h-7 md:h-8 text-[8px] sm:text-xs md:text-sm px-1.5 sm:px-2 rounded">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Purchase" className="text-[8px] sm:text-xs md:text-sm">Purchase</SelectItem>
                  <SelectItem value="Delivery" className="text-[8px] sm:text-xs md:text-sm">Delivery</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-0.5 sm:space-y-1">
              <label className="text-[8px] sm:text-xs md:text-sm font-medium">Status</label>
              <Select
                value={updatedCoupon.status}
                onValueChange={(value) => setUpdatedCoupon({ ...updatedCoupon, status: value })}
              >
                <SelectTrigger className="h-6 sm:h-7 md:h-8 text-[8px] sm:text-xs md:text-sm px-1.5 sm:px-2 rounded">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active" className="text-[8px] sm:text-xs md:text-sm">Active</SelectItem>
                  <SelectItem value="inactive" className="text-[8px] sm:text-xs md:text-sm">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-0.5 sm:space-y-1">
              <label className="text-[8px] sm:text-xs md:text-sm font-medium">Validity Start</label>
              <Input
                type="date"
                value={updatedCoupon.validityStart}
                onChange={(e) => setUpdatedCoupon({ ...updatedCoupon, validityStart: e.target.value })}
                className="h-6 sm:h-7 md:h-8 text-[8px] sm:text-xs md:text-sm px-1.5 sm:px-2 rounded"
              />
            </div>
            <div className="space-y-0.5 sm:space-y-1">
              <label className="text-[8px] sm:text-xs md:text-sm font-medium">Validity End</label>
              <Input
                type="date"
                value={updatedCoupon.validityEnd}
                onChange={(e) => setUpdatedCoupon({ ...updatedCoupon, validityEnd: e.target.value })}
                className="h-6 sm:h-7 md:h-8 text-[8px] sm:text-xs md:text-sm px-1.5 sm:px-2 rounded"
              />
            </div>
          </div>
          <DialogFooter className="gap-1 sm:gap-2">
            <Button variant="outline" size="sm" className="h-6 sm:h-7 md:h-8 text-[8px] sm:text-xs md:text-sm px-2 sm:px-3" onClick={() => setOpenEditModal(false)}>Cancel</Button>
            <Button size="sm" className="h-6 sm:h-7 md:h-8 text-[8px] sm:text-xs md:text-sm px-2 sm:px-3" onClick={handleEditSubmit} disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create Modal – responsive */}
      <Dialog open={openCreateModal} onOpenChange={setOpenCreateModal}>
        <DialogContent className="max-w-sm md:max-w-md lg:max-w-lg p-2 sm:p-3 md:p-4">
          <DialogHeader>
            <DialogTitle className="text-[10px] sm:text-sm md:text-base font-bold">Create Coupon</DialogTitle>
          </DialogHeader>
          <div className="space-y-1.5 sm:space-y-2 md:space-y-3 py-1">
            <div className="space-y-0.5 sm:space-y-1">
              <label className="text-[8px] sm:text-xs md:text-sm font-medium">Coupon Name</label>
              <Input
                name="code"
                value={newCoupon.code}
                onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value })}
                className="h-6 sm:h-7 md:h-8 text-[8px] sm:text-xs md:text-sm px-1.5 sm:px-2 rounded"
              />
            </div>
            <div className="space-y-0.5 sm:space-y-1">
              <label className="text-[8px] sm:text-xs md:text-sm font-medium">Discount (%)</label>
              <Input
                name="discount"
                type="number"
                value={newCoupon.discount}
                onChange={(e) => setNewCoupon({ ...newCoupon, discount: e.target.value })}
                className="h-6 sm:h-7 md:h-8 text-[8px] sm:text-xs md:text-sm px-1.5 sm:px-2 rounded"
              />
            </div>
            <div className="space-y-0.5 sm:space-y-1">
              <label className="text-[8px] sm:text-xs md:text-sm font-medium">Type</label>
              <Select
                value={newCoupon.type}
                onValueChange={(value) => setNewCoupon({ ...newCoupon, type: value })}
              >
                <SelectTrigger className="h-6 sm:h-7 md:h-8 text-[8px] sm:text-xs md:text-sm px-1.5 sm:px-2 rounded">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Purchase" className="text-[8px] sm:text-xs md:text-sm">Purchase</SelectItem>
                  <SelectItem value="Delivery" className="text-[8px] sm:text-xs md:text-sm">Delivery</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-0.5 sm:space-y-1">
              <label className="text-[8px] sm:text-xs md:text-sm font-medium">Validity Start</label>
              <Input
                type="date"
                value={newCoupon.validityStart}
                onChange={(e) => setNewCoupon({ ...newCoupon, validityStart: e.target.value })}
                className="h-6 sm:h-7 md:h-8 text-[8px] sm:text-xs md:text-sm px-1.5 sm:px-2 rounded"
              />
            </div>
            <div className="space-y-0.5 sm:space-y-1">
              <label className="text-[8px] sm:text-xs md:text-sm font-medium">Validity End</label>
              <Input
                type="date"
                value={newCoupon.validityEnd}
                onChange={(e) => setNewCoupon({ ...newCoupon, validityEnd: e.target.value })}
                className="h-6 sm:h-7 md:h-8 text-[8px] sm:text-xs md:text-sm px-1.5 sm:px-2 rounded"
              />
            </div>
          </div>
          <DialogFooter className="gap-1 sm:gap-2">
            <Button variant="outline" size="sm" className="h-6 sm:h-7 md:h-8 text-[8px] sm:text-xs md:text-sm px-2 sm:px-3" onClick={() => setOpenCreateModal(false)}>Cancel</Button>
            <Button size="sm" className="h-6 sm:h-7 md:h-8 text-[8px] sm:text-xs md:text-sm px-2 sm:px-3" onClick={handleCreateSubmit} disabled={isSubmitting}>
              {isSubmitting ? "Creating..." : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog – responsive */}
      <Dialog open={openDeleteDialog} onOpenChange={setOpenDeleteDialog}>
        <DialogContent className="max-w-xs sm:max-w-sm md:max-w-md p-2 sm:p-3 md:p-4">
          <DialogHeader>
            <DialogTitle className="text-[10px] sm:text-sm md:text-base font-bold">Delete Coupon?</DialogTitle>
          </DialogHeader>
          <div className="py-1 sm:py-2">
            <p className="text-[8px] sm:text-xs md:text-sm text-gray-600">This cannot be undone.</p>
          </div>
          <DialogFooter className="gap-1 sm:gap-2">
            <Button variant="outline" size="sm" className="h-6 sm:h-7 md:h-8 text-[8px] sm:text-xs md:text-sm px-2 sm:px-3" onClick={() => setOpenDeleteDialog(false)}>Cancel</Button>
            <Button variant="destructive" size="sm" className="h-6 sm:h-7 md:h-8 text-[8px] sm:text-xs md:text-sm px-2 sm:px-3" onClick={handleDeleteConfirm} disabled={isSubmitting}>
              {isSubmitting ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AllCouponsTable;