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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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

  // State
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

  // Effects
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

  // Helpers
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

  const columns = [
    {
      accessorKey: "name",
      header: "Name",
    },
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
        <div className="flex gap-2">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
            title="Edit"
            onClick={() => handleEdit(row.original)}
          >
            <Edit size={18} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"
            title="Delete"
            onClick={() => {
              setDeleteTargetId(row.original.id);
              setDeleteDialog(true);
            }}
          >
            <Trash2 size={18} />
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
    <div className="p-4 sm:p-6 md:p-8 bg-gray-50/30 min-h-screen space-y-4">
      <Card className="shadow-sm border-gray-200">
        <CardContent className="p-6 flex justify-between items-center flex-wrap gap-4 flex-col sm:flex-row text-center sm:text-left">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-orange-50 flex items-center justify-center border border-orange-100">
              <Ticket className="text-orange-600" size={24} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-gray-900">My Coupons</h1>
                <Badge variant="secondary" className="bg-orange-100 text-orange-800 hover:bg-orange-100">
                  {coupons?.length || 0}
                </Badge>
              </div>
              <p className="text-sm text-gray-500 mt-1">Manage your promotional coupons</p>
            </div>
          </div>
          <Button
            onClick={() => setOpenDialog(true)}
            className="w-full sm:w-auto"
          >
            <Plus size={20} className="mr-2" />
            Create Coupon
          </Button>
        </CardContent>
      </Card>

      <Card className="shadow-sm border-gray-200">
        <CardContent className="p-4">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              className="pl-9 bg-gray-50/50 border-gray-200"
              placeholder="Search by name or ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-sm border-gray-200 overflow-hidden">
        <DataTable columns={columns} data={data} searchKey="name" />
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={openDialog} onOpenChange={setOpenDialog}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">{editMode ? "Update Coupon" : "Create New Coupon"}</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <form id="couponForm" onSubmit={handleSubmit} noValidate>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Coupon Name</label>
                <Input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Discount (%)</label>
                <Input
                  type="number"
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  required
                />
              </div>
              
              <div className="flex flex-col sm:flex-row gap-4 mb-4">
                <div className="flex-1">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="Purchase">Purchase</option>
                    <option value="Delivery">Delivery</option>
                  </select>
                </div>
                <div className="flex-1">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <h3 className="text-sm font-medium text-gray-700 mb-2 mt-6">Validity Period</h3>
              <div className="flex flex-col sm:flex-row gap-4 mb-6">
                <div className="flex-1">
                  <label className="block text-xs text-gray-500 mb-1">Start Date</label>
                  <DatePicker
                    selected={validityStart}
                    onChange={setValidityStart}
                    className="w-full px-3 py-2 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="flex-1">
                  <label className="block text-xs text-gray-500 mb-1">End Date</label>
                  <DatePicker
                    selected={validityEnd}
                    onChange={setValidityEnd}
                    className="w-full px-3 py-2 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <hr className="my-6 border-gray-200" />

              <h3 className="text-sm font-medium text-gray-700 mb-2">Product Eligibility (Optional)</h3>
              <div className="flex flex-col sm:flex-row gap-4 mb-4">
                <div className="flex-1">
                  <label className="block text-xs text-gray-500 mb-1">Main Category</label>
                  <select
                    value={mainCategory}
                    onChange={(e) => setMainCategory(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select</option>
                    {categories.map((c) => (
                      <option key={c._id} value={c.slug}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div className="flex-1">
                  <label className="block text-xs text-gray-500 mb-1">Sub Category</label>
                  <select
                    value={subCategory}
                    onChange={(e) => setSubCategory(e.target.value)}
                    disabled={!mainCategory}
                    className="w-full px-3 py-2 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
                  >
                    <option value="">Select</option>
                    {subcategories.map((c) => (
                      <option key={c._id} value={c.slug}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mb-4">
                <label className="block text-xs text-gray-500 mb-1">Sub-Sub Category</label>
                <select
                  value={subSubCategory}
                  onChange={(e) => setSubSubCategory(e.target.value)}
                  disabled={!subCategory}
                  className="w-full px-3 py-2 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
                >
                  <option value="">Select</option>
                  {subSubcategories.map((c) => (
                    <option key={c._id} value={c.slug}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div className="mb-4">
                <label className="block text-xs text-gray-500 mb-1">Specific Products</label>
                <select
                  multiple
                  value={selectedProducts}
                  onChange={handleProductSelection}
                  disabled={!subSubCategory && filteredProducts.length === 0}
                  className="w-full px-3 py-2 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 min-h-[100px] disabled:bg-gray-100"
                >
                  {filteredProducts.map((product) => (
                    <option key={product._id} value={product._id}>
                      {product.name}
                    </option>
                  ))}
                </select>
                {!subSubCategory && filteredProducts.length === 0 && (
                  <p className="text-xs text-gray-500 mt-1">Select a sub-sub category to see products.</p>
                )}
              </div>
            </form>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenDialog(false)}>
              Cancel
            </Button>
            <Button type="submit" form="couponForm">
              {editMode ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialog} onOpenChange={setDeleteDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Confirm Deletion</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p className="text-gray-700">Are you sure you want to delete this coupon? This action cannot be undone.</p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialog(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AllCoupons;