import React, { useEffect, useState, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { Trash2, Eye, Edit, Search, Package } from "lucide-react";

import {
  fetchAllProducts,
  updateProduct,
  deleteProduct,
  fetchSingleProduct,
  fetchAllVendors,
  createProduct,
} from "@/redux/adminSlice";
import { fetchAllBrands } from "@/redux/brandSlice";
import { fetchCategories, fetchSubcategories, fetchSubSubcategories } from "@/redux/categorySlice";

import EditProductModal from "../common/ProductEditModal";
import FilterProducts from "../common/FilterProducts";
import Loader from "./layout/Loader";
import ConfirmationModal from "../common/ConfirmationModal";
import CreateItemModal from "../common/CreateItemModal";
import ViewProductModal from "../common/ViewproductModal";

import { DataTable } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";

// Nigerian Naira formatter
const formatNaira = (amount) => {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 2,
  }).format(amount);
};

const AllProductsTable = () => {
  const dispatch = useDispatch();

  // Redux state
  const { singleProduct, vendors, products, isLoading } = useSelector((state) => state.admin);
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

  const [selectedProduct, setSelectedProduct] = useState(null);
  const [productToDelete, setProductToDelete] = useState(null);
  const [updatedProduct, setUpdatedProduct] = useState({
    id: "",
    name: "",
    originalPrice: "",
    discountPrice: "",
    stock: "",
    brand: "",
    mainCategory: "",
    subCategory: "",
    subSubCategory: "",
  });

  // New product state
  const [newProduct, setNewProduct] = useState({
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
  });

  // Fetch initial data
  useEffect(() => {
    dispatch(fetchAllProducts());
    dispatch(fetchCategories());
    dispatch(fetchAllBrands());
    dispatch(fetchAllVendors());
  }, [dispatch]);

  // Fetch subcategories when main category changes
  useEffect(() => {
    if (mainCategory) {
      dispatch(fetchSubcategories(mainCategory));
    }
  }, [dispatch, mainCategory]);

  // Fetch sub‑subcategories when subcategory changes
  useEffect(() => {
    if (subCategory) {
      dispatch(fetchSubSubcategories(subCategory));
    }
  }, [dispatch, subCategory]);

  // Filter products
  const filteredProducts = useMemo(() => {
    let list = Array.isArray(products) ? [...products] : [];
    if (mainCategory) list = list.filter((p) => p.mainCategory === mainCategory);
    if (subCategory) list = list.filter((p) => p.subCategory === subCategory);
    if (subSubCategory) list = list.filter((p) => p.subSubCategory === subSubCategory);
    if (selectedBrand) list = list.filter((p) => p.brand === selectedBrand);
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (p) =>
          p.name?.toLowerCase().includes(q) ||
          p.brand?.toLowerCase().includes(q) ||
          p._id?.toLowerCase().includes(q)
      );
    }
    return list;
  }, [products, mainCategory, subCategory, subSubCategory, selectedBrand, searchQuery]);

  // Handlers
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
  const handleProductEdit = (product) => {
    setSelectedProduct(product);
    setUpdatedProduct({
      id: product.id,
      name: product.name,
      originalPrice: product.originalPrice,
      discountPrice: product.discountPrice || "",
      stock: product.stock,
      brand: product.brand || "No brand",
      mainCategory: product.mainCategory,
      subCategory: product.subCategory,
      subSubCategory: product.subSubCategory,
    });
    setMainCategory(product.mainCategory);
    setSubCategory(product.subCategory);
    setSubSubCategory(product.subSubCategory);
    setSelectedBrand(product.brand || "No brand");
    setOpenEditModal(true);
  };

  const closeEditModal = () => {
    setOpenEditModal(false);
    setSelectedProduct(null);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setUpdatedProduct((prev) => ({ ...prev, [name]: value }));
  };

  const handleUpdateProduct = async () => {
    if (!subCategory || !subSubCategory) {
      return toast.error("Please select both sub‑category and sub‑sub‑category.");
    }
    const payload = {
      id: updatedProduct.id,
      name: updatedProduct.name,
      originalPrice: updatedProduct.originalPrice,
      discountPrice: updatedProduct.discountPrice,
      stock: updatedProduct.stock,
      brand: selectedBrand,
      mainCategory,
      subCategory,
      subSubCategory,
    };
    try {
      const result = await dispatch(updateProduct({ productId: updatedProduct.id, updatedProduct: payload }));
      if (result.type === "admin/updateProduct/fulfilled") {
        toast.success("Product updated!");
        dispatch(fetchAllProducts());
        setOpenEditModal(false);
      } else {
        toast.error("Update failed.");
      }
    } catch {
      toast.error("An error occurred.");
    }
  };

  // Delete handlers
  const handleDeleteClick = (productId) => {
    setProductToDelete(productId);
    setOpenDeleteModal(true);
  };
  const handleDeleteConfirm = async () => {
    try {
      const result = await dispatch(deleteProduct(productToDelete));
      if (result.type === "admin/deleteProduct/fulfilled") {
        toast.success("Product deleted!");
        dispatch(fetchAllProducts());
      } else {
        toast.error("Deletion failed.");
      }
    } catch {
      toast.error("An error occurred.");
    }
    setOpenDeleteModal(false);
  };

  // View handler
  const handleViewProduct = async (productId) => {
    await dispatch(fetchSingleProduct(productId));
    setOpenViewModal(true);
  };

  // Create product handlers
  const handleNewProductInputChange = (e) => {
    const { name, value } = e.target;
    setNewProduct((prev) => ({ ...prev, [name]: value }));
  };
  const handleNewProductAttributeChange = (e) => {
    const { name, value } = e.target;
    setNewProduct((prev) => ({
      ...prev,
      attributes: { ...prev.attributes, [name]: value },
    }));
  };
  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    setNewProduct((prev) => ({ ...prev, images: files }));
  };
  const handleCreateProduct = async () => {
    const formData = new FormData();
    Object.keys(newProduct).forEach((key) => {
      if (key !== "images") {
        if (key === "attributes") {
          formData.append(key, JSON.stringify(newProduct[key]));
        } else {
          formData.append(key, newProduct[key]);
        }
      }
    });
    newProduct.images.forEach((file) => {
      formData.append("images", file);
    });
    try {
      const result = await dispatch(createProduct(formData));
      if (result.type === "admin/createProduct/fulfilled") {
        toast.success("Product created!");
        setOpenCreateModal(false);
        dispatch(fetchAllProducts());
      } else {
        toast.error("Creation failed.");
      }
    } catch {
      toast.error("An error occurred.");
    }
  };

  // DataTable columns
  const columns = [
    { accessorKey: "id", header: "ID", cell: ({ row }) => `...${row.original.id.slice(-6)}` },
    { accessorKey: "name", header: "Name" },
    { accessorKey: "brand", header: "Brand" },
    {
      accessorKey: "price",
      header: "Price",
      cell: ({ row }) => formatNaira(row.original.discountPrice || row.original.originalPrice),
    },
    {
      accessorKey: "stock",
      header: "Stock",
      cell: ({ row }) => {
        const value = row.original.stock;
        const colorClass = value > 10 ? "bg-green-100 text-green-800" : value > 0 ? "bg-yellow-100 text-yellow-800" : "bg-red-100 text-red-800";
        return <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${colorClass}`}>{value}</span>;
      },
    },
    {
      accessorKey: "mainCategory",
      header: "Category",
    },
    {
      accessorKey: "vendorName",
      header: "Vendor",
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => (
        <div className="flex gap-1">
          <button title="Edit" className="p-1 text-blue-600 hover:bg-blue-50 rounded" onClick={() => handleProductEdit(row.original)}>
            <Edit size={18} />
          </button>
          <button title="Delete" className="p-1 text-red-600 hover:bg-red-50 rounded" onClick={() => handleDeleteClick(row.original.id)}>
            <Trash2 size={18} />
          </button>
          <button title="View" className="p-1 text-cyan-600 hover:bg-cyan-50 rounded" onClick={() => handleViewProduct(row.original.id)}>
            <Eye size={18} />
          </button>
        </div>
      ),
    },
  ];

  const data = filteredProducts.map((p) => ({
    id: p._id,
    name: p.name,
    brand: p.brand,
    originalPrice: p.compareAtPrice || p.price,
    discountPrice: p.compareAtPrice ? p.price : "",
    price: p.price,
    compareAtPrice: p.compareAtPrice,
    stock: p.stock,
    mainCategory: p.mainCategory,
    subCategory: p.subCategory,
    subSubCategory: p.subSubCategory,
    vendorName: p.vendorId?.name || "AbuadSupply",
  }));

  if (isLoading) return <Loader />;

  return (
    <div className="p-4 sm:p-6 md:p-8 bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="p-6 mb-6 rounded-xl bg-white border border-gray-100 shadow-sm flex justify-between items-center flex-wrap gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600">
            <Package size={20} />
          </div>
          <h2 className="text-xl font-bold">Products</h2>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
            {products?.length || 0}
          </span>
        </div>
        <Button onClick={() => setOpenCreateModal(true)} className="flex items-center gap-2">
          <Edit size={16} />
          Create Product
        </Button>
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
      <div className="mb-6 relative flex items-center border border-gray-200 bg-white rounded-xl shadow-sm p-1">
        <Search size={20} className="text-gray-400 ml-3" />
        <input
          type="text"
          className="w-full pl-3 pr-4 py-2 bg-transparent border-none focus:outline-none focus:ring-0"
          placeholder="Search by name, brand, or ID..."
          value={searchQuery}
          onChange={handleSearchChange}
        />
      </div>

      {/* Content: DataTable */}
      <div className="rounded-xl overflow-auto border border-gray-100 bg-white shadow-sm">
        <DataTable columns={columns} data={data} searchKey="name" />
      </div>

      {/* Modals */}
      <EditProductModal
        open={openEditModal}
        onClose={closeEditModal}
        data={updatedProduct}
        onInputChange={handleInputChange}
        onSave={handleUpdateProduct}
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
        newItem={newProduct}
        onInputChange={handleNewProductInputChange}
        onAttributeChange={handleNewProductAttributeChange}
        onSave={handleCreateProduct}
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
        isSale={false}
      />

      <ViewProductModal
        open={openViewModal}
        onClose={() => setOpenViewModal(false)}
        isLoading={isLoading}
        singleProduct={singleProduct}
      />

      <ConfirmationModal
        open={openDeleteModal}
        onClose={() => setOpenDeleteModal(false)}
        onConfirm={handleDeleteConfirm}
        title="Confirm Deletion"
        message="Are you sure you want to delete this product? This action cannot be undone."
      />
    </div>
  );
};

export default AllProductsTable;