import React, { useEffect, useState } from "react";
import { Trash2, Edit, Search, Plus } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import Loader from "../vendor/layout/Loader";
import {
  fetchAllCoupons,
  createCoupon,
  deleteCoupon,
  updateCoupon,
} from "@/redux/slices/couponSlice";
import { vendorGetAllProducts } from "@/redux/slices/productSlice";
import {
  fetchCategories,
  fetchSubcategories,
  fetchSubSubcategories,
} from "@/redux/slices/categorySlice";
import { DataTable } from "@/components/ui/data-table";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Ticket } from "lucide-react";

const AllCoupons = () => {
  const dispatch = useDispatch();
  const { vendorInfo } = useSelector((state) => state.vendors);
  const { coupons, loading } = useSelector((state) => state.coupons);
  const { vendorProducts } = useSelector((state) => state.products);
  const { categories, subcategories, subSubcategories } = useSelector(
    (state) => state.categories
  );

  const [openDialog, setOpenDialog] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [filteredCoupons, setFilteredCoupons] = useState([]);

  const [editMode, setEditMode] = useState(false);
  const [editCouponId, setEditCouponId] = useState(null);

  const [name, setName] = useState("");
  const [value, setValue] = useState("");
  const [type, setType] = useState("Purchase");
  const [status, setStatus] = useState("active");
  const [validityStart, setValidityStart] = useState(new Date());
  const [validityEnd, setValidityEnd] = useState(new Date());

  const [mainCategory, setMainCategory] = useState("");
  const [subCategory, setSubCategory] = useState("");
  const [subSubCategory, setSubSubCategory] = useState("");
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [deleteTargetId, setDeleteTargetId] = useState(null);

  useEffect(() => {
    if (vendorInfo?._id) {
      dispatch(fetchAllCoupons(vendorInfo._id));
      dispatch(vendorGetAllProducts(vendorInfo._id));
    }
    dispatch(fetchCategories());
  }, [dispatch, vendorInfo]);

  useEffect(() => {
    if (mainCategory) {
      dispatch(fetchSubcategories(mainCategory));
      setSubCategory("");
      setSubSubCategory("");
    }
  }, [dispatch, mainCategory]);

  useEffect(() => {
    if (subCategory) {
      dispatch(fetchSubSubcategories(subCategory));
      setSubSubCategory("");
    }
  }, [dispatch, subCategory]);

  useEffect(() => {
    if (subSubCategory) {
      const filtered = vendorProducts.filter(
        (product) => product.subSubCategory === subSubCategory
      );
      setFilteredProducts(filtered);
    } else {
      setFilteredProducts([]);
    }
  }, [subSubCategory, vendorProducts]);

  useEffect(() => {
    const q = searchQuery.toLowerCase();
    setFilteredCoupons(
      coupons.filter(
        (c) =>
          c.name?.toLowerCase().includes(q) || c._id?.toLowerCase().includes(q)
      )
    );
  }, [searchQuery, coupons]);

  const resetForm = () => {
    setName("");
    setValue("");
    setType("Purchase");
    setStatus("active");
    setValidityStart(new Date());
    setValidityEnd(new Date());
    setMainCategory("");
    setSubCategory("");
    setSubSubCategory("");
    setSelectedProducts([]);
    setEditMode(false);
    setEditCouponId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const couponData = {
      name,
      value,
      type,
      validityStart,
      validityEnd,
      status,
      selectedProducts,
      vendorId: vendorInfo._id,
      mainCategory,
      subCategory,
      subSubCategory,
    };
    const action = editMode
      ? updateCoupon({ couponId: editCouponId, couponData })
      : createCoupon(couponData);
    const result = await dispatch(action);
    if (
      result.type ===
      (editMode
        ? "coupons/updateCoupon/fulfilled"
        : "coupons/createCoupon/fulfilled")
    ) {
      toast.success(editMode ? "Coupon updated!" : "Coupon created!");
      dispatch(fetchAllCoupons(vendorInfo._id));
      setOpenDialog(false);
      resetForm();
    } else {
      toast.error("Operation failed.");
    }
  };

  const handleEdit = (coupon) => {
    setEditMode(true);
    setEditCouponId(coupon.id);
    setName(coupon.name);
    setValue(coupon.value ?? "");
    setType(coupon.type);
    setStatus(coupon.status);
    setValidityStart(new Date(coupon.validity?.start || coupon.validityStart));
    setValidityEnd(new Date(coupon.validity?.end || coupon.validityEnd));
    setSelectedProducts(coupon.selectedProducts);
    setMainCategory(coupon.mainCategory || "");
    setSubCategory(coupon.subCategory || "");
    setSubSubCategory(coupon.subSubCategory || "");
    setOpenDialog(true);
  };

  const handleDelete = async () => {
    const result = await dispatch(deleteCoupon(deleteTargetId));
    if (result.type === "coupons/deleteCoupon/fulfilled") {
      toast.success("Deleted.");
      dispatch(fetchAllCoupons(vendorInfo._id));
    } else {
      toast.error("Delete failed.");
    }
    setDeleteDialog(false);
  };

  const handleStatusToggle = async (id, currentStatus) => {
    const newStatus = currentStatus === "active" ? "inactive" : "active";
    const currentCoupon = coupons.find((c) => c._id === id);
    const updated = { ...currentCoupon, status: newStatus };
    const result = await dispatch(
      updateCoupon({ couponId: id, couponData: updated })
    );
    if (result.type === "coupons/updateCoupon/fulfilled") {
      toast.success("Status updated.");
      dispatch(fetchAllCoupons(vendorInfo._id));
    } else {
      toast.error("Status update failed.");
    }
  };

  const handleProductSelection = (e) => {
    const { options } = e.target;
    const selected = [];
    for (const option of options) {
      if (option.selected) selected.push(option.value);
    }
    setSelectedProducts(selected);
  };

  // Desktop columns for DataTable
  const columns = [
    { accessorKey: "name", header: "Name" },
    {
      accessorKey: "valueDisplay",
      header: "Value",
    },
    {
      accessorKey: "type",
      header: "Type",
      cell: ({ row }) => {
        const type = row.getValue("type");
        return (
          <Badge className={type === "Purchase" ? "bg-green-100 text-green-800 hover:bg-green-100 border-none" : "bg-blue-100 text-blue-800 hover:bg-blue-100 border-none"}>
            {type}
          </Badge>
        );
      },
    },
    {
      accessorKey: "validity",
      header: "Validity",
      cell: ({ row }) => {
        const validity = row.getValue("validity");
        const start = validity.start
          ? new Date(validity.start).toLocaleDateString()
          : "N/A";
        const end = validity.end
          ? new Date(validity.end).toLocaleDateString()
          : "N/A";
        return `${start} – ${end}`;
      },
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        const status = row.getValue("status");
        const isActive = status === "active";
        return (
          <Switch
            checked={isActive}
            onCheckedChange={() => handleStatusToggle(row.original.id, status)}
          />
        );
      },
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => (
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
            title="Edit"
            onClick={() => handleEdit(row.original)}
          >
            <Edit size={14} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 text-red-600 hover:text-red-700 hover:bg-red-50"
            title="Delete"
            onClick={() => {
              setDeleteTargetId(row.original.id);
              setDeleteDialog(true);
            }}
          >
            <Trash2 size={14} />
          </Button>
        </div>
      ),
    },
  ];

  const data = filteredCoupons.map((coupon, index) => ({
    id: coupon._id ?? index,
    name: coupon.name ?? "N/A",
    valueDisplay: coupon.value ? `${coupon.value}%` : "0%",
    value: coupon.value || "0",
    type: coupon.type === "Purchase" ? "Purchase" : "Delivery",
    validity: {
      start: coupon.validityStart,
      end: coupon.validityEnd,
    },
    status: coupon.status ?? "active",
    selectedProducts: coupon.selectedProducts ?? [],
    mainCategory: coupon.mainCategory,
    subCategory: coupon.subCategory,
    subSubCategory: coupon.subSubCategory,
  }));

  if (loading) return <Loader />;

  return (
    <div className="p-1.5 sm:p-2 bg-gray-50/30 min-h-screen space-y-1.5">
      {/* Header card – ultra compact */}
      <Card className="shadow-sm border-gray-200">
        <CardContent className="p-2 flex flex-wrap items-center justify-between gap-1">
          <div className="flex items-center gap-1.5">
            <div className="w-8 h-8 rounded-lg bg-orange-50 flex items-center justify-center border border-orange-100">
              <Ticket className="text-orange-600" size={16} />
            </div>
            <div>
              <div className="flex items-center gap-1">
                <h1 className="text-sm md:text-xs font-bold tracking-tight text-gray-900">Coupons</h1>
                <Badge variant="secondary" className="bg-orange-100 text-orange-800 text-[9px] px-2 md:px-1.5 py-0">
                  {coupons?.length || 0}
                </Badge>
              </div>
              <p className="text-[8px] text-gray-500">Manage promotions</p>
            </div>
          </div>
          <Button size="sm" className="h-6 text-[9px] px-2" onClick={() => setOpenDialog(true)}>
            <Plus size={12} className="mr-0.5" /> Create
          </Button>
        </CardContent>
      </Card>

      {/* Search – compact */}
      <Card className="shadow-sm border-gray-200">
        <CardContent className="p-1.5">
          <div className="relative max-w-sm">
            <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-5 md:h-4 md:h-3 w-5 md:w-4 md:w-3 text-gray-400" />
            <Input
              className="pl-6 h-6 text-[9px] bg-gray-50/50 border-gray-200 rounded-lg"
              placeholder="Search by name or ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {/* ── Mobile Card View (visible on small screens) ── */}
      <div className="block sm:hidden space-y-1.5">
        {data.length === 0 ? (
          <div className="text-center py-6 text-gray-500 text-[9px]">No coupons found.</div>
        ) : (
          data.map((coupon) => (
            <Card key={coupon.id} className="border-gray-200 shadow-sm">
              <CardContent className="p-2 space-y-1.5">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-sm md:text-xs font-bold text-gray-900">{coupon.name}</h3>
                    <div className="flex items-center gap-1 mt-0.5">
                      <Badge className="text-[8px] px-2 md:px-1 py-0 bg-green-100 text-green-800 border-none">
                        {coupon.type}
                      </Badge>
                      <span className="text-[9px] font-semibold text-gray-700">{coupon.valueDisplay}</span>
                    </div>
                  </div>
                  <Switch
                    checked={coupon.status === "active"}
                    onCheckedChange={() => handleStatusToggle(coupon.id, coupon.status)}
                  />
                </div>
                <div className="text-[8px] text-gray-500">
                  {coupon.validity.start ? new Date(coupon.validity.start).toLocaleDateString() : "N/A"} – {coupon.validity.end ? new Date(coupon.validity.end).toLocaleDateString() : "N/A"}
                </div>
                <div className="flex justify-end gap-1 pt-1">
                  <Button variant="ghost" size="icon" className="h-5 w-5 text-blue-600" onClick={() => handleEdit(coupon)}>
                    <Edit size={12} />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-5 w-5 text-red-600" onClick={() => { setDeleteTargetId(coupon.id); setDeleteDialog(true); }}>
                    <Trash2 size={12} />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* ── Desktop Table (hidden on small screens) ── */}
      <div className="hidden sm:block">
        <Card className="shadow-sm border-gray-200 overflow-hidden">
          <DataTable columns={columns} data={data} searchKey="name" />
        </Card>
      </div>

      {/* Create/Edit Dialog */}
      <Dialog open={openDialog} onOpenChange={setOpenDialog}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto p-4 sm:p-6 bg-white shadow-2xl rounded-xl border-none">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">{editMode ? "Update Coupon" : "New Coupon"}</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <form id="couponForm" onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Coupon Name</label>
                <Input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="h-10 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Discount (%)</label>
                <Input
                  type="number"
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  required
                  className="h-10 text-sm"
                />
              </div>
              <div className="flex gap-4">
                <div className="flex-1">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                  <select className="text-base"
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    className="w-full h-10 text-sm border border-gray-200 rounded-md px-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="Purchase">Purchase</option>
                    <option value="Delivery">Delivery</option>
                  </select>
                </div>
                <div className="flex-1">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                  <select className="text-base"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full h-10 text-sm border border-gray-200 rounded-md px-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div>
                <h3 className="text-[9px] font-semibold text-gray-700 mb-0.5">Validity</h3>
                <div className="flex gap-2">
                  <div className="flex-1">
                    <DatePicker
                      selected={validityStart}
                      onChange={setValidityStart}
                      className="w-full h-7 text-sm md:text-xs border border-gray-200 rounded-md px-2 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div className="flex-1">
                    <DatePicker
                      selected={validityEnd}
                      onChange={setValidityEnd}
                      className="w-full h-7 text-sm md:text-xs border border-gray-200 rounded-md px-2 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>

              <hr className="border-gray-100" />

              <div>
                <h3 className="text-[9px] font-semibold text-gray-700 mb-0.5">Product Eligibility</h3>
                <div className="flex gap-2">
                  <div className="flex-1">
                    <label className="block text-[8px] text-gray-500">Main Category</label>
                    <select className="text-base"
                      value={mainCategory}
                      onChange={(e) => setMainCategory(e.target.value)}
                      className="w-full h-7 text-sm md:text-xs border border-gray-200 rounded-md px-2 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    >
                      <option value="">Select</option>
                      {categories.map((c) => (
                        <option key={c._id} value={c.slug}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex-1">
                    <label className="block text-[8px] text-gray-500">Sub Category</label>
                    <select className="text-base"
                      value={subCategory}
                      onChange={(e) => setSubCategory(e.target.value)}
                      disabled={!mainCategory}
                      className="w-full h-7 text-sm md:text-xs border border-gray-200 rounded-md px-2 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:bg-gray-100"
                    >
                      <option value="">Select</option>
                      {subcategories.map((c) => (
                        <option key={c._id} value={c.slug}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="mt-1">
                  <label className="block text-[8px] text-gray-500">Sub-Sub Category</label>
                  <select className="text-base"
                    value={subSubCategory}
                    onChange={(e) => setSubSubCategory(e.target.value)}
                    disabled={!subCategory}
                    className="w-full h-7 text-sm md:text-xs border border-gray-200 rounded-md px-2 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:bg-gray-100"
                  >
                    <option value="">Select</option>
                    {subSubcategories.map((c) => (
                      <option key={c._id} value={c.slug}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div className="mt-1">
                  <label className="block text-[8px] text-gray-500">Specific Products</label>
                  <select
                    multiple
                    value={selectedProducts}
                    onChange={handleProductSelection}
                    disabled={!subSubCategory && filteredProducts.length === 0}
                    className="w-full px-2 py-1.5 md:py-1 h-16 border border-gray-200 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:bg-gray-100 text-base md:text-xs"
                  >
                    {filteredProducts.map((product) => (
                      <option key={product._id} value={product._id}>{product.name}</option>
                    ))}
                  </select>
                  {!subSubCategory && filteredProducts.length === 0 && (
                    <p className="text-sm md:text-xs text-gray-400 mt-1">Select sub-sub to see products.</p>
                  )}
                </div>
              </div>
            </form>
          </div>
          <DialogFooter className="mt-4 gap-2">
            <Button variant="outline" onClick={() => setOpenDialog(false)}>
              Cancel
            </Button>
            <Button type="submit" form="couponForm">
              {editMode ? "Update" : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation – compact */}
      <Dialog open={deleteDialog} onOpenChange={setDeleteDialog}>
        <DialogContent className="max-w-xs p-3">
          <DialogHeader>
            <DialogTitle className="text-sm">Delete Coupon?</DialogTitle>
          </DialogHeader>
          <div className="py-2">
            <p className="text-sm md:text-xs text-gray-700">This action cannot be undone.</p>
          </div>
          <DialogFooter className="gap-1">
            <Button variant="outline" size="sm" className="h-7 text-[9px]" onClick={() => setDeleteDialog(false)}>
              Cancel
            </Button>
            <Button variant="destructive" size="sm" className="h-7 text-[9px]" onClick={handleDelete}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AllCoupons;