import React, { useEffect, useState, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Edit, Trash2, Eye, Search, Percent } from "lucide-react";
import { toast } from "react-toastify";
import Image from "next/image";

// Redux thunks and selectors (adjust the paths as needed)
import { fetchAllSales, fetchSingleSale, updateSale, deleteSale, createSale, fetchAllVendors } from "@/redux/adminSlice";
import { fetchCategories, fetchSubcategories, fetchSubSubcategories } from "@/redux/categorySlice";
import { fetchAllBrands } from "@/redux/brandSlice";

// Local component imports
import EditProductModal from "../common/ProductEditModal";
import FilterProducts from "../common/FilterProducts";
import Loader from "../admin/layout/Loader";
import ConfirmationModal from "../common/ConfirmationModal";
import CreateItemModal from "../common/CreateItemModal";

// Shadcn component imports
import { DataTable } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

// Nigerian Naira formatter
const formatNaira = (amount) => {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 2,
  }).format(amount);
};

const AllSaleProductsTable = () => {
  const dispatch = useDispatch();

  // Redux state
  const { sales, singleSale, vendors, isLoading } = useSelector((state) => state.admin);
  const { brands } = useSelector((state) => state.brands);
  const { categories, subcategories, subSubcategories } = useSelector((state) => state.categories);

  // Filtering state
  const [searchQuery, setSearchQuery] = useState("");
  const [mainCategory, setMainCategory] = useState("");
  const [subCategory, setSubCategory] = useState("");
  const [subSubCategory, setSubSubCategory] = useState("");
  const [selectedBrand, setSelectedBrand] = useState("");

  // Modal states
  const [openEditModal, setOpenEditModal] = useState(false);
  const [openViewModal, setOpenViewModal] = useState(false);
  const [openDeleteModal, setOpenDeleteModal] = useState(false);
  const [openCreateModal, setOpenCreateModal] = useState(false);

  const [selectedSale, setSelectedSale] = useState(null);
  const [saleToDelete, setSaleToDelete] = useState(null);

  // Updated sale data for editing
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

  // New sale data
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

  // Fetch initial data
  useEffect(() => {
    dispatch(fetchAllSales());
    dispatch(fetchCategories());
    dispatch(fetchAllBrands());
    dispatch(fetchAllVendors());
  }, [dispatch]);

  // Subcategory / sub‑subcategory dependencies
  useEffect(() => {
    if (mainCategory) dispatch(fetchSubcategories(mainCategory));
  }, [dispatch, mainCategory]);

  useEffect(() => {
    if (subCategory) dispatch(fetchSubSubcategories(subCategory));
  }, [dispatch, subCategory]);

  // Filter sales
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

  // Filter handlers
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

  // Edit handlers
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

  // Delete handlers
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

  // View handler
  const handleViewSale = async (saleId) => {
    await dispatch(fetchSingleSale(saleId));
    setOpenViewModal(true);
  };

  // Create handlers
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

  // DataTable columns
  const columns = [
    { 
      accessorKey: "id", 
      header: "ID", 
      cell: ({ row }) => `...${String(row.original.id).slice(-6)}` 
    },
    { 
      accessorKey: "name", 
      header: "Name" 
    },
    { 
      accessorKey: "brand", 
      header: "Brand" 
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
        const value = row.original.stock;
        let colorClass = "text-red-700 bg-red-50 border-red-200";
        if (value > 10) {
          colorClass = "text-green-700 bg-green-50 border-green-200";
        } else if (value > 0) {
          colorClass = "text-yellow-700 bg-yellow-50 border-yellow-200";
        }
        return (
          <span className={`px-2 py-1 text-xs rounded-full border ${colorClass}`}>
            {value}
          </span>
        );
      },
    },
    {
      accessorKey: "mainCategory",
      header: "Category",
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => (
        <div className="flex gap-2">
          <button 
            title="Edit" 
            className="p-1 text-blue-600 hover:bg-blue-50 rounded" 
            onClick={() => handleSaleEdit(row.original)}
          >
            <Edit size={18} />
          </button>
          <button 
            title="Delete" 
            className="p-1 text-red-600 hover:bg-red-50 rounded" 
            onClick={() => handleDeleteClick(row.original.id)}
          >
            <Trash2 size={18} />
          </button>
          <button 
            title="View" 
            className="p-1 text-cyan-600 hover:bg-cyan-50 rounded" 
            onClick={() => handleViewSale(row.original.id)}
          >
            <Eye size={18} />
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
    <div className="p-4 sm:p-6 md:p-8 bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="p-6 mb-6 rounded-xl bg-white border border-gray-100 shadow-sm">
        <div className="flex justify-between items-center flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center">
              <Percent className="w-5 h-5 text-purple-600" />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-gray-800">
              Sale Products
            </h2>
            <span className="px-2.5 py-0.5 text-sm font-medium rounded-full bg-purple-100 text-purple-800">
              {sales?.length || 0}
            </span>
          </div>
          <Button onClick={() => setOpenCreateModal(true)} className="rounded-lg">
            <Edit className="w-4 h-4 mr-2" />
            Create Sale Product
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="p-4 mb-6 rounded-xl bg-white border border-gray-100 shadow-sm">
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

      {/* Search */}
      <div className="p-4 mb-6 rounded-xl bg-white border border-gray-100 shadow-sm relative">
        <div className="absolute inset-y-0 left-4 pl-3 flex items-center pointer-events-none">
          <Search className="h-5 w-5 text-gray-400" />
        </div>
        <input
          type="text"
          className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
          placeholder="Search by name, brand, or ID..."
          value={searchQuery}
          onChange={handleSearchChange}
        />
      </div>

      {/* Content: DataTable */}
      <div className="rounded-xl border border-gray-100 bg-white overflow-hidden shadow-sm">
         <DataTable columns={columns} data={rows} searchKey="name" />
      </div>

      {/* Edit Sale Modal */}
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

      {/* Create Sale Modal */}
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

      {/* View Sale Modal */}
      <Dialog open={openViewModal} onOpenChange={setOpenViewModal}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto rounded-xl">
          <DialogHeader>
            <DialogTitle className="font-bold text-xl">Sale Details</DialogTitle>
          </DialogHeader>
          <div className="mt-4">
            {isLoading ? (
              <div className="flex justify-center p-6">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              </div>
            ) : singleSale ? (
              <div className="space-y-4">
                <div className="border border-gray-200 rounded-lg p-4">
                  <h3 className="text-lg font-semibold text-gray-800">{singleSale.name}</h3>
                  <hr className="my-2 border-gray-200" />
                  <p className="text-sm text-gray-600 mb-1"><strong>Brand:</strong> {singleSale.brand}</p>
                  <p className="text-sm text-gray-600 mb-1"><strong>Category:</strong> {singleSale.mainCategory}</p>
                  <p className="text-sm text-gray-600 mb-1"><strong>Subcategory:</strong> {singleSale.subCategory}</p>
                  <p className="text-sm text-gray-600"><strong>Sub‑subcategory:</strong> {singleSale.subSubCategory}</p>
                </div>

                <div className="border border-gray-200 rounded-lg p-4">
                  <h3 className="text-lg font-semibold text-gray-800">Vendor Information</h3>
                  <hr className="my-2 border-gray-200" />
                  <p className="text-sm text-gray-600 mb-1"><strong>Name:</strong> {singleSale.vendor?.name}</p>
                  <p className="text-sm text-gray-600"><strong>Address:</strong> {singleSale.vendor?.address}</p>
                  {singleSale.vendor?.avatar?.url && (
                    <Image
                      src={singleSale.vendor.avatar.url}
                      alt="Vendor Avatar"
                      width={50}
                      height={50}
                      className="rounded-full mt-3 border border-gray-200"
                    />
                  )}
                </div>

                <div className="border border-gray-200 rounded-lg p-4">
                  <h3 className="text-lg font-semibold text-gray-800">Pricing & Stock</h3>
                  <hr className="my-2 border-gray-200" />
                  <p className="text-sm text-gray-600 mb-1"><strong>Original Price:</strong> {formatNaira(singleSale.originalPrice)}</p>
                  <p className="text-sm text-gray-600 mb-1"><strong>Sale Price:</strong> {formatNaira(singleSale.discountPrice)}</p>
                  <p className="text-sm text-gray-600"><strong>Stock:</strong> {singleSale.stock}</p>
                </div>

                <div className="border border-gray-200 rounded-lg p-4">
                  <h3 className="text-lg font-semibold text-gray-800">Images</h3>
                  <hr className="my-2 border-gray-200" />
                  <div className="flex gap-3 flex-wrap mt-2">
                    {singleSale.images?.map((img, idx) => (
                      <Image
                        key={img._id || idx}
                        src={img.url}
                        alt={`Sale ${idx + 1}`}
                        width={100}
                        height={100}
                        className="object-cover rounded-lg border border-gray-200"
                      />
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-sm text-gray-500">Sale details are not available.</p>
            )}
          </div>
          <div className="mt-6 flex justify-end">
            <Button onClick={() => setOpenViewModal(false)}>Close</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Modal */}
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