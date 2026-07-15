import React, { useEffect, useState, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Edit, Trash2, Eye, Search, Percent } from "lucide-react";
import { toast } from "react-toastify";
import Image from "next/image";

import { fetchAllSales, fetchSingleSale, updateSale, deleteSale, createSale, fetchAllVendors } from "@/redux/adminSlice";
import { fetchCategories, fetchSubcategories, fetchSubSubcategories } from "@/redux/categorySlice";
import { fetchAllBrands } from "@/redux/brandSlice";

import EditProductModal from "../common/ProductEditModal";
import FilterProducts from "../common/FilterProducts";
import Loader from "../admin/layout/Loader";
import ConfirmationModal from "../common/ConfirmationModal";
import CreateItemModal from "../common/CreateItemModal";

import { DataTable } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const formatNaira = (amount) => {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 2,
  }).format(amount);
};

const AllSaleProductsTable = () => {
  const dispatch = useDispatch();

  const { sales, singleSale, vendors, isLoading } = useSelector((state) => state.admin);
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
  const [openCreateModal, setOpenCreateModal] = useState(false);

  const [selectedSale, setSelectedSale] = useState(null);
  const [saleToDelete, setSaleToDelete] = useState(null);

  const [updatedSale, setUpdatedSale] = useState({
    id: "",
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

  const [newSale, setNewSale] = useState({
    name: "",
    description: "",
    mainCategory: "",
    subCategory: "",
    subSubCategory: "",
    brand: "",
    originalPrice: 0,
    discountPrice: 0,
    stock: 0,
    vendorId: "",
    isFeatured: false,
    images: [],
    attributes: {},
    saleStart: "",
    saleEnd: "",
  });

  useEffect(() => {
    dispatch(fetchAllSales());
    dispatch(fetchCategories());
    dispatch(fetchAllBrands());
    dispatch(fetchAllVendors());
  }, [dispatch]);

  useEffect(() => {
    if (mainCategory) dispatch(fetchSubcategories(mainCategory));
  }, [dispatch, mainCategory]);

  useEffect(() => {
    if (subCategory) dispatch(fetchSubSubcategories(subCategory));
  }, [dispatch, subCategory]);

  const filteredSales = useMemo(() => {
    let list = Array.isArray(sales) ? [...sales] : [];
    if (mainCategory) list = list.filter((s) => s.mainCategory === mainCategory);
    if (subCategory) list = list.filter((s) => s.subCategory === subCategory);
    if (subSubCategory) list = list.filter((s) => s.subSubCategory === subSubCategory);
    if (selectedBrand) list = list.filter((s) => s.brand === selectedBrand);
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (s) =>
          s.name?.toLowerCase().includes(q) ||
          s.brand?.toLowerCase().includes(q) ||
          s._id?.toLowerCase().includes(q)
      );
    }
    return list;
  }, [sales, mainCategory, subCategory, subSubCategory, selectedBrand, searchQuery]);

  const handleSearchChange = (e) => setSearchQuery(e.target.value);
  const handleFilterReset = () => {
    setMainCategory("");
    setSubCategory("");
    setSubSubCategory("");
    setSelectedBrand("");
    setSearchQuery("");
  };
  const handleBrandChange = (e) => setSelectedBrand(e.target.value);
  const handleCategoryChange = (e) => {
    const val = e.target.value;
    setMainCategory(val);
    setSubCategory("");
    setSubSubCategory("");
    dispatch(fetchSubcategories(val));
  };
  const handleSubCategoryChange = (e) => {
    const val = e.target.value;
    setSubCategory(val);
    setSubSubCategory("");
    dispatch(fetchSubSubcategories(val));
  };
  const handleSubSubCategoryChange = (e) => setSubSubCategory(e.target.value);

  const handleSaleEdit = (sale) => {
    setSelectedSale(sale);
    setUpdatedSale({
      id: sale.id || sale._id,
      name: sale.name,
      description: sale.description || "",
      brand: sale.brand,
      mainCategory: sale.mainCategory,
      subCategory: sale.subCategory,
      subSubCategory: sale.subSubCategory,
      originalPrice: sale.originalPrice,
      discountPrice: sale.discountPrice,
      stock: sale.stock,
    });
    setMainCategory(sale.mainCategory);
    setSubCategory(sale.subCategory);
    setSubSubCategory(sale.subSubCategory);
    setSelectedBrand(sale.brand);
    setOpenEditModal(true);
  };

  const closeEditModal = () => {
    setOpenEditModal(false);
    setSelectedSale(null);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setUpdatedSale((prev) => ({ ...prev, [name]: value }));
  };

  const handleUpdateSale = async () => {
    if (!subCategory || !subSubCategory) {
      toast.error("Please select both sub‑category and sub‑sub‑category.");
      return;
    }
    const payload = {
      name: updatedSale.name,
      description: updatedSale.description,
      brand: selectedBrand,
      mainCategory,
      subCategory,
      subSubCategory,
      originalPrice: updatedSale.originalPrice,
      discountPrice: updatedSale.discountPrice,
      stock: updatedSale.stock,
    };
    try {
      const result = await dispatch(updateSale({ saleId: updatedSale.id, saleData: payload }));
      if (result.type === "sales/updateSale/fulfilled") {
        toast.success("Sale updated!");
        dispatch(fetchAllSales());
        setOpenEditModal(false);
      } else {
        toast.error("Update failed.");
      }
    } catch {
      toast.error("An error occurred.");
    }
  };

  const handleDeleteClick = (saleId) => {
    setSaleToDelete(saleId);
    setOpenDeleteModal(true);
  };
  const handleDeleteConfirm = async () => {
    try {
      const result = await dispatch(deleteSale(saleToDelete));
      if (result.type === "sales/deleteSale/fulfilled") {
        toast.success("Sale deleted!");
        dispatch(fetchAllSales());
      } else {
        toast.error("Deletion failed.");
      }
    } catch {
      toast.error("An error occurred.");
    }
    setOpenDeleteModal(false);
  };

  const handleViewSale = async (saleId) => {
    await dispatch(fetchSingleSale(saleId));
    setOpenViewModal(true);
  };

  const handleNewProductInputChange = (e) => {
    const { name, value } = e.target;
    setNewSale((prev) => ({ ...prev, [name]: value }));
  };
  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    setNewSale((prev) => ({ ...prev, images: files }));
  };
  const handleNewProductAttributeChange = (e) => {
    const { name, value } = e.target;
    setNewSale((prev) => ({
      ...prev,
      attributes: { ...prev.attributes, [name]: value },
    }));
  };
  const handleCreateSale = async () => {
    const formData = new FormData();
    Object.keys(newSale).forEach((key) => {
      if (key !== "images") {
        if (key === "attributes") {
          formData.append(key, JSON.stringify(newSale[key]));
        } else {
          formData.append(key, newSale[key]);
        }
      }
    });
    newSale.images.forEach((file) => {
      formData.append("images", file);
    });
    try {
      const result = await dispatch(createSale(formData));
      if (result.type === "sales/createSale/fulfilled") {
        toast.success("Sale created!");
        setOpenCreateModal(false);
        dispatch(fetchAllSales());
      } else {
        toast.error("Creation failed.");
      }
    } catch {
      toast.error("An error occurred.");
    }
  };

  // ─── Desktop columns (minimised) ──────────────────────────────
  const columns = [
    {
      accessorKey: "id",
      header: "ID",
      cell: ({ row }) => <span className="text-[8px] font-mono">…{String(row.original.id).slice(-6)}</span>
    },
    {
      accessorKey: "name",
      header: "Name",
      cell: ({ row }) => <span className="text-[8px]">{row.original.name}</span>
    },
    {
      accessorKey: "brand",
      header: "Brand",
      cell: ({ row }) => <span className="text-[8px]">{row.original.brand}</span>
    },
    {
      accessorKey: "discountPrice",
      header: "Sale Price",
      cell: ({ row }) => <span className="text-[8px] font-semibold text-emerald-600">{formatNaira(row.original.discountPrice)}</span>,
    },
    {
      accessorKey: "stock",
      header: "Stock",
      cell: ({ row }) => {
        const value = row.original.stock;
        let colorClass = "text-red-700 bg-red-50 border-red-200";
        if (value > 10) {
          colorClass = "text-green-700 bg-green-50 border-green-200";
        } else if (value > 0) {
          colorClass = "text-yellow-700 bg-yellow-50 border-yellow-200";
        }
        return (
          <span className={`px-1 py-0 text-[7px] rounded-full border ${colorClass}`}>
            {value}
          </span>
        );
      },
    },
    {
      accessorKey: "mainCategory",
      header: "Category",
      cell: ({ row }) => <span className="text-[8px]">{row.original.mainCategory}</span>,
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => (
        <div className="flex gap-0.5">
          <button
            title="Edit"
            className="p-0.5 text-blue-600 hover:bg-blue-50 rounded"
            onClick={() => handleSaleEdit(row.original)}
          >
            <Edit size={12} />
          </button>
          <button
            title="Delete"
            className="p-0.5 text-red-600 hover:bg-red-50 rounded"
            onClick={() => handleDeleteClick(row.original.id)}
          >
            <Trash2 size={12} />
          </button>
          <button
            title="View"
            className="p-0.5 text-cyan-600 hover:bg-cyan-50 rounded"
            onClick={() => handleViewSale(row.original.id)}
          >
            <Eye size={12} />
          </button>
        </div>
      ),
    },
  ];

  const rows = filteredSales.map((sale) => ({
    ...sale,
    id: sale._id,
    name: sale.name,
    brand: sale.brand,
    discountPrice: sale.discountPrice,
    stock: sale.stock,
    mainCategory: sale.mainCategory,
  }));

  if (isLoading) return <Loader />;

  return (
    <div className="p-0.5 sm:p-1 bg-gray-50 min-h-screen space-y-0.5">
      {/* ── Header – ultra compact ── */}
      <div className="flex items-center justify-between gap-1 p-1 bg-white rounded border border-gray-100 shadow-sm">
        <div className="flex items-center gap-1">
          <div className="w-5 h-5 rounded bg-purple-100 flex items-center justify-center">
            <Percent className="w-3 h-3 text-purple-600" />
          </div>
          <h2 className="text-[9px] font-bold text-gray-800">Sale Products</h2>
          <span className="text-[8px] bg-purple-100 text-purple-800 px-1.5 py-0 rounded-full">
            {sales?.length || 0}
          </span>
        </div>
        <Button
          size="sm"
          className="h-6 text-[8px] px-1.5 rounded"
          onClick={() => setOpenCreateModal(true)}
        >
          <Edit className="w-2.5 h-2.5 mr-0.5" /> Create
        </Button>
      </div>

      {/* ── Filters – compact ── */}
      <div className="p-0.5 bg-white rounded border border-gray-100 shadow-sm">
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
          handleCategoryChange={handleCategoryChange}
          handleSubCategoryChange={handleSubCategoryChange}
          handleSubSubCategoryChange={handleSubSubCategoryChange}
          handleBrandChange={handleBrandChange}
        />
      </div>

      {/* ── Search – compact ── */}
      <div className="flex items-center gap-0.5 p-0.5 bg-white rounded border border-gray-100 shadow-sm">
        <Search className="h-3 w-3 text-gray-400 ml-0.5" />
        <input
          type="text"
          className="flex-1 h-6 text-[8px] px-1 bg-transparent border-none focus:outline-none focus:ring-0"
          placeholder="Search by name, brand, or ID..."
          value={searchQuery}
          onChange={handleSearchChange}
        />
      </div>

      {/* ── DataTable – micro cells ── */}
      <div className="bg-white rounded border border-gray-100 shadow-sm overflow-hidden">
        <DataTable columns={columns} data={rows} searchKey="name" />
      </div>

      {/* ── Modals (reuse minimised components) ── */}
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
        handleBrandChange={handleBrandChange}
        handleCategoryChange={handleCategoryChange}
        handleSubCategoryChange={handleSubCategoryChange}
        handleSubSubCategoryChange={handleSubSubCategoryChange}
        brands={brands}
        categories={categories}
        subcategories={subcategories}
        subSubcategories={subSubcategories}
      />

      <CreateItemModal
        open={openCreateModal}
        onClose={() => setOpenCreateModal(false)}
        newItem={newSale}
        onInputChange={handleNewProductInputChange}
        onAttributeChange={handleNewProductAttributeChange}
        onSave={handleCreateSale}
        selectedBrand={selectedBrand}
        categories={categories}
        subcategories={subcategories}
        subSubcategories={subSubcategories}
        brands={brands}
        vendors={vendors}
        handleCategoryChange={handleCategoryChange}
        handleSubCategoryChange={handleSubCategoryChange}
        handleSubSubCategoryChange={handleSubSubCategoryChange}
        handleBrandChange={handleBrandChange}
        handleFileChange={handleFileChange}
        isSale={true}
      />

      {/* ── View Sale Modal – compact ── */}
      <Dialog open={openViewModal} onOpenChange={setOpenViewModal}>
        <DialogContent className="max-w-sm p-2 max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-[10px] font-bold">Sale Details</DialogTitle>
          </DialogHeader>
          <div className="mt-1">
            {isLoading ? (
              <div className="flex justify-center p-2">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600" />
              </div>
            ) : singleSale ? (
              <div className="space-y-1.5">
                <div className="border border-gray-200 rounded p-1.5">
                  <h3 className="text-[9px] font-semibold text-gray-800">{singleSale.name}</h3>
                  <div className="space-y-0.5 mt-0.5 text-[8px] text-gray-600">
                    <p><strong>Brand:</strong> {singleSale.brand}</p>
                    <p><strong>Category:</strong> {singleSale.mainCategory}</p>
                    <p><strong>Sub:</strong> {singleSale.subCategory}</p>
                    <p><strong>Sub-Sub:</strong> {singleSale.subSubCategory}</p>
                  </div>
                </div>

                <div className="border border-gray-200 rounded p-1.5">
                  <h3 className="text-[9px] font-semibold text-gray-800">Vendor</h3>
                  <div className="text-[8px] text-gray-600 mt-0.5">
                    <p><strong>Name:</strong> {singleSale.vendor?.name}</p>
                    <p><strong>Address:</strong> {singleSale.vendor?.address}</p>
                    {singleSale.vendor?.avatar?.url && (
                      <Image
                        src={singleSale.vendor.avatar.url}
                        alt="Vendor Avatar"
                        width={24}
                        height={24}
                        className="rounded-full mt-1 border border-gray-200"
                      />
                    )}
                  </div>
                </div>

                <div className="border border-gray-200 rounded p-1.5">
                  <h3 className="text-[9px] font-semibold text-gray-800">Pricing & Stock</h3>
                  <div className="text-[8px] text-gray-600 mt-0.5">
                    <p><strong>Original:</strong> {formatNaira(singleSale.originalPrice)}</p>
                    <p><strong>Sale:</strong> {formatNaira(singleSale.discountPrice)}</p>
                    <p><strong>Stock:</strong> {singleSale.stock}</p>
                  </div>
                </div>

                <div className="border border-gray-200 rounded p-1.5">
                  <h3 className="text-[9px] font-semibold text-gray-800">Images</h3>
                  <div className="flex gap-1 flex-wrap mt-1">
                    {singleSale.images?.map((img, idx) => (
                      <Image
                        key={img._id || idx}
                        src={img.url}
                        alt={`Sale ${idx + 1}`}
                        width={40}
                        height={40}
                        className="object-cover rounded border border-gray-200"
                      />
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-[8px] text-gray-400 text-center py-2">No details.</p>
            )}
          </div>
          <div className="mt-2 flex justify-end">
            <Button
              size="sm"
              className="h-6 text-[8px] px-2"
              onClick={() => setOpenViewModal(false)}
            >
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Delete Confirmation (reuses minimised component) ── */}
      <ConfirmationModal
        open={openDeleteModal}
        onClose={() => setOpenDeleteModal(false)}
        onConfirm={handleDeleteConfirm}
        title="Confirm Deletion"
        message="Are you sure you want to delete this sale product? This action cannot be undone."
      />
    </div>
  );
};

export default AllSaleProductsTable;