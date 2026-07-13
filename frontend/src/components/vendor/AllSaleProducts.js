import React, { useEffect, useState, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  Trash2,
  Eye,
  Edit,
  Search,
  Percent,
  Loader2
} from "lucide-react";
import { toast } from "react-toastify";
import Image from "next/image";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

import { vendorDeleteSale, vendorGetAllSales, fetchSingleSaleByVendor, vendorUpdateSale } from "@/redux/slices/saleSlice";
import { fetchCategories, fetchSubcategories, fetchSubSubcategories } from "@/redux/slices/categorySlice";
import { fetchAllBrands } from "@/redux/slices/brandSlice";

import Loader from "./layout/Loader";
import EditProductModal from "../common/ProductEditModal";
import FilterProducts from "../common/FilterProducts";
import ConfirmationModal from "../common/ConfirmationModal";
import { DataTable } from "@/components/ui/data-table";

// Nigerian Naira formatter
const formatNaira = (amount) => {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 2,
  }).format(amount);
};

const AllSaleProducts = () => {
  const dispatch = useDispatch();

  const { vendorInfo } = useSelector((state) => state.vendors);
  const { sales, singleSale, isLoading } = useSelector((state) => state.sales);
  const { brands } = useSelector((state) => state.brands);
  const { categories, subcategories, subSubcategories } = useSelector((state) => state.categories);

  const [searchQuery, setSearchQuery] = useState("");
  const [mainCategory, setMainCategory] = useState("");
  const [subCategory, setSubCategory] = useState("");
  const [subSubCategory, setSubSubCategory] = useState("");
  const [selectedBrand, setSelectedBrand] = useState("");

  const [openEditModal, setOpenEditModal] = useState(false);
  const [openViewModal, setOpenViewModal] = useState(false);
  const [openDeleteModal, setOpenDeleteModal] = useState(false);
  const [isViewLoading, setIsViewLoading] = useState(false);

  const [selectedSale, setSelectedSale] = useState(null);
  const [saleToDelete, setSaleToDelete] = useState(null);

  const [updatedSale, setUpdatedSale] = useState({
    name: "",
    description: "",
    brand: "",
    mainCategory: "",
    subCategory: "",
    subSubCategory: "",
    originalPrice: "",
    discountPrice: "",
    stock: "",
  });

  const vendorId = vendorInfo?._id;

  // Data fetching
  useEffect(() => {
    if (vendorId) {
      dispatch(vendorGetAllSales(vendorId));
    }
    dispatch(fetchCategories());
    dispatch(fetchAllBrands());
  }, [dispatch, vendorId]);

  useEffect(() => {
    if (mainCategory) dispatch(fetchSubcategories(mainCategory));
  }, [dispatch, mainCategory]);

  useEffect(() => {
    if (subCategory) dispatch(fetchSubSubcategories(subCategory));
  }, [dispatch, subCategory]);

  // Filtered sales
  const filteredSales = useMemo(() => {
    let list = Array.isArray(sales) ? [...sales] : [];

    if (mainCategory) list = list.filter(s => s.mainCategory === mainCategory);
    if (subCategory) list = list.filter(s => s.subCategory === subCategory);
    if (subSubCategory) list = list.filter(s => s.subSubCategory === subSubCategory);
    if (selectedBrand) list = list.filter(s => s.brand === selectedBrand);

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      list = list.filter(s =>
        (s.name || "").toLowerCase().includes(q) ||
        (s._id || "").toLowerCase().includes(q)
      );
    }
    return list;
  }, [sales, mainCategory, subCategory, subSubCategory, selectedBrand, searchQuery]);

  // Handlers
  const handleSearchChange = (e) => setSearchQuery(e.target.value);
  const handleFilterReset = () => {
    setMainCategory("");
    setSubCategory("");
    setSubSubCategory("");
    setSelectedBrand("");
    setSearchQuery("");
  };

  const handleSaleEdit = (sale) => {
    setSelectedSale(sale);
    setUpdatedSale({
      id: sale._id,
      name: sale.name,
      description: sale.description || "",
      brand: sale.brand || "",
      mainCategory: sale.mainCategory,
      subCategory: sale.subCategory,
      subSubCategory: sale.subSubCategory,
      originalPrice: sale.originalPrice || "",
      discountPrice: sale.discountPrice,
      stock: sale.stock,
    });
    setOpenEditModal(true);
  };

  const closeEditModal = () => setOpenEditModal(false);
  const handleInputChange = (e) =>
    setUpdatedSale({ ...updatedSale, [e.target.name]: e.target.value });

  const handleUpdateSale = async () => {
    const result = await dispatch(vendorUpdateSale({
      id: updatedSale.id,
      updatedData: updatedSale,
    }));
    if (result.type.includes("fulfilled")) {
      toast.success("Sale product updated!");
      setOpenEditModal(false);
      dispatch(vendorGetAllSales(vendorId));
    } else {
      toast.error("Failed to update sale product");
    }
  };

  const openDeleteModalHandler = (id) => {
    setSaleToDelete(id);
    setOpenDeleteModal(true);
  };

  const handleDeleteSale = async () => {
    const result = await dispatch(vendorDeleteSale(saleToDelete));
    if (result.type.includes("fulfilled")) {
      toast.success("Sale product deleted!");
      dispatch(vendorGetAllSales(vendorId));
    } else {
      toast.error("Failed to delete.");
    }
    setOpenDeleteModal(false);
  };

  const handleViewSale = async (id) => {
    setIsViewLoading(true);
    await dispatch(fetchSingleSaleByVendor(id));
    setIsViewLoading(false);
    setOpenViewModal(true);
  };

  const capitalize = (s) => s?.charAt(0).toUpperCase() + s?.slice(1) || "";

  // DataTable columns
  const columns = [
    {
      accessorKey: "id",
      header: "ID",
      cell: ({ row }) => `...${row.original.id.slice(-6)}`,
    },
    {
      accessorKey: "name",
      header: "Name",
      cell: ({ row }) => {
        const name = row.original.name || "";
        return (
          <div title={name}>
            <span>{name.length > 25 ? `${name.slice(0, 25)}...` : name}</span>
          </div>
        );
      },
    },
    {
      accessorKey: "brand",
      header: "Brand",
    },
    {
      accessorKey: "discountPrice",
      header: "Sale Price",
      cell: ({ row }) => formatNaira(row.original.discountPrice),
    },
    {
      accessorKey: "stock",
      header: "Stock",
      cell: ({ row }) => {
        const stock = row.original.stock;
        let colorClass = "bg-red-100 text-red-800 hover:bg-red-100 border-none";
        if (stock > 10) colorClass = "bg-green-100 text-green-800 hover:bg-green-100 border-none";
        else if (stock > 0) colorClass = "bg-yellow-100 text-yellow-800 hover:bg-yellow-100 border-none";

        return (
          <Badge className={colorClass}>
            {stock}
          </Badge>
        );
      },
    },
    {
      accessorKey: "mainCategory",
      header: "Category",
      cell: ({ row }) => capitalize(row.original.mainCategory),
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
            onClick={() => handleSaleEdit(row.original)}
          >
            <Edit size={18} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"
            title="Delete"
            onClick={() => openDeleteModalHandler(row.original.id)}
          >
            <Trash2 size={18} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-cyan-600 hover:text-cyan-700 hover:bg-cyan-50"
            title="View"
            onClick={() => handleViewSale(row.original.id)}
          >
            <Eye size={18} />
          </Button>
        </div>
      ),
    },
  ];

  const rows = filteredSales.map((s) => ({
    ...s,
    id: s._id,
  }));

  if (isLoading) return <Loader />;

  return (
    <div className="p-2 sm:p-4 md:p-6 bg-gray-50/30 min-h-screen space-y-4">
      {/* Header */}
      <Card className="shadow-sm border-gray-200">
        <CardContent className="p-6 flex justify-between items-center flex-wrap gap-4 md:flex-row flex-col text-center md:text-left">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-purple-50 flex items-center justify-center border border-purple-100">
              <Percent className="text-purple-600" size={24} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-gray-900">Sale Products</h1>
                <Badge variant="secondary" className="bg-purple-100 text-purple-800 hover:bg-purple-100">
                  {sales?.length || 0}
                </Badge>
              </div>
              <p className="text-sm text-gray-500 mt-1">Manage your discounted products</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Filters */}
      <Card className="shadow-sm border-gray-200">
        <CardContent className="p-4">
          <FilterProducts
            mainCategory={mainCategory}
            subCategory={subCategory}
            subSubCategory={subSubCategory}
            selectedBrand={selectedBrand}
            categories={categories}
            subcategories={subcategories}
            subSubcategories={subSubcategories}
            brands={brands}
            handleFilterReset={handleFilterReset}
            handleCategoryChange={(e) => setMainCategory(e.target.value)}
            handleSubCategoryChange={(e) => setSubCategory(e.target.value)}
            handleSubSubCategoryChange={(e) => setSubSubCategory(e.target.value)}
            handleBrandChange={(e) => setSelectedBrand(e.target.value)}
          />
        </CardContent>
      </Card>

      {/* Search */}
      <Card className="shadow-sm border-gray-200">
        <CardContent className="p-4">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              className="pl-9 bg-gray-50/50 border-gray-200"
              placeholder="Search by name or ID..."
              value={searchQuery}
              onChange={handleSearchChange}
            />
          </div>
        </CardContent>
      </Card>

      {/* Content: DataTable */}
      <Card className="shadow-sm border-gray-200 overflow-hidden">
        <DataTable columns={columns} data={rows} searchKey="name" />
      </Card>

      {/* Edit Product Modal */}
      <EditProductModal
        open={openEditModal}
        onClose={closeEditModal}
        data={updatedSale}
        onInputChange={handleInputChange}
        onSave={handleUpdateSale}
        selectedBrand={selectedBrand}
        mainCategory={mainCategory}
        subCategory={subCategory}
        subSubCategory={subSubCategory}
        handleBrandChange={(e) => setSelectedBrand(e.target.value)}
        handleCategoryChange={(e) => setMainCategory(e.target.value)}
        handleSubCategoryChange={(e) => setSubCategory(e.target.value)}
        handleSubSubCategoryChange={(e) => setSubSubCategory(e.target.value)}
        brands={brands}
        categories={categories}
        subcategories={subcategories}
        subSubcategories={subSubcategories}
      />

      {/* View Sale Modal */}
      <Dialog open={openViewModal} onOpenChange={setOpenViewModal}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">Sale Details</DialogTitle>
          </DialogHeader>
          
          <div className="py-4">
            {isViewLoading ? (
              <div className="flex justify-center p-8">
                <Loader2 className="animate-spin h-8 w-8 text-blue-600" />
              </div>
            ) : singleSale ? (
              <div className="grid grid-cols-1 gap-6">
                {/* Basic Info */}
                <Card className="shadow-none border-gray-200 bg-gray-50/50">
                  <CardContent className="p-5">
                    <h3 className="font-bold text-gray-900 mb-3">{singleSale.name}</h3>
                    <div className="space-y-2 text-sm">
                      <p><span className="text-gray-500">Brand:</span> <span className="font-medium">{singleSale.brand}</span></p>
                      <p><span className="text-gray-500">Main Category:</span> {singleSale.mainCategory}</p>
                      <p><span className="text-gray-500">Sub Category:</span> {singleSale.subCategory}</p>
                      <p><span className="text-gray-500">Sub Sub Category:</span> {singleSale.subSubCategory}</p>
                      {singleSale.description && (
                        <p className="mt-2 text-gray-700"><strong>Description:</strong> {singleSale.description}</p>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Pricing & Stock */}
                <Card className="shadow-none border-gray-200 bg-gray-50/50">
                  <CardContent className="p-5">
                    <h3 className="font-bold text-gray-900 mb-3">Pricing & Stock</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                      <div>
                        <p className="text-gray-500 mb-1">Original Price</p>
                        <p className="font-medium">{formatNaira(singleSale.originalPrice)}</p>
                      </div>
                      <div>
                        <p className="text-gray-500 mb-1">Sale Price</p>
                        <p className="font-bold text-green-600">{formatNaira(singleSale.discountPrice)}</p>
                      </div>
                      <div>
                        <p className="text-gray-500 mb-1">Stock</p>
                        <Badge className="bg-gray-100 text-gray-800 hover:bg-gray-100 border-none">{singleSale.stock}</Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Vendor Info */}
                <Card className="shadow-none border-gray-200 bg-gray-50/50">
                  <CardContent className="p-5">
                    <h3 className="font-bold text-gray-900 mb-3">Vendor Information</h3>
                    <div className="flex items-center gap-4 text-sm">
                      {singleSale.vendor?.avatar?.url ? (
                        <Image
                          src={singleSale.vendor.avatar.url}
                          alt="Vendor Avatar"
                          width={50}
                          height={50}
                          className="rounded-full object-cover border border-gray-200"
                        />
                      ) : (
                        <div className="w-12 h-12 bg-gray-200 rounded-full" />
                      )}
                      <div>
                        <p className="font-medium text-gray-900">{singleSale.vendor?.name || "N/A"}</p>
                        <p className="text-gray-500">{singleSale.vendor?.address || "N/A"}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Product Images */}
                <Card className="shadow-none border-gray-200 bg-gray-50/50">
                  <CardContent className="p-5">
                    <h3 className="font-bold text-gray-900 mb-3">Sale Images</h3>
                    <div className="flex gap-4 flex-wrap">
                      {Array.isArray(singleSale.images) &&
                        singleSale.images.map((img, idx) =>
                          img?.url ? (
                            <Image
                              key={img._id || idx}
                              src={img.url}
                              alt={`Sale ${idx + 1}`}
                              width={100}
                              height={100}
                              className="object-cover rounded-lg border border-gray-200 shadow-sm"
                            />
                          ) : null
                        )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : (
              <p className="text-sm text-gray-500 text-center py-8">Sale details are not available.</p>
            )}
          </div>
          
          <DialogFooter>
            <Button onClick={() => setOpenViewModal(false)} variant="default">
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Modal */}
      <ConfirmationModal
        open={openDeleteModal}
        onClose={() => setOpenDeleteModal(false)}
        onConfirm={handleDeleteSale}
        title="Delete Sale"
        message="Are you sure you want to delete this sale product? This action cannot be undone."
      />
    </div>
  );
};

export default AllSaleProducts;