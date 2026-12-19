import React, { useEffect, useState, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import InlineAlert from "@/components/common/InlineAlert";
import { Trash2, Eye, Edit, Search, Package, Plus , AlertTriangle} from 'lucide-react';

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
import { Badge } from "@/components/ui/badge";
import { formatNaira, koboToNaira, nairaToKobo } from "@/utils/format";

const AllProductsTable = () => {
  const dispatch = useDispatch();

  const { singleProduct, vendors, products, isLoading } = useSelector((state) => state.admin);
  const { brands } = useSelector((state) => state.brands);
  const { categories, subcategories, subSubcategories } = useSelector((state) => state.categories);

  const [searchQuery, setSearchQuery] = useState("");
  const [alert, setAlert] = useState(null);

  const [stockFilter, setStockFilter] = useState("all"); // 'all', 'low', 'out'

  const [mainCategory, setMainCategory] = useState("");
  const [subCategory, setSubCategory] = useState("");
  const [subSubCategory, setSubSubCategory] = useState("");
  const [selectedBrand, setSelectedBrand] = useState("");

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

  useEffect(() => {
    dispatch(fetchAllProducts());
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
    if (stockFilter === "low") {
      list = list.filter((p) => p.stock > 0 && p.stock <= 10);
    } else if (stockFilter === "out") {
      list = list.filter((p) => p.stock === 0);
    }
    return list;
  }, [products, mainCategory, subCategory, subSubCategory, selectedBrand, searchQuery, stockFilter]);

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

  const handleProductEdit = (product) => {
    setSelectedProduct(product);
    setUpdatedProduct({
      id: product.id,
      name: product.name,
      originalPrice: koboToNaira(product.originalPrice),
      discountPrice: product.discountPrice ? koboToNaira(product.discountPrice) : "",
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
      setAlert({ type: "error", message: "Please select both sub‑category and sub‑sub‑category." });
      return;
    }
    const payload = {
      id: updatedProduct.id,
      name: updatedProduct.name,
      originalPrice: nairaToKobo(updatedProduct.originalPrice),
      discountPrice: updatedProduct.discountPrice ? nairaToKobo(updatedProduct.discountPrice) : "",
      stock: updatedProduct.stock,
      brand: selectedBrand,
      mainCategory,
      subCategory,
      subSubCategory,
    };
    try {
      const result = await dispatch(updateProduct({ productId: updatedProduct.id, updatedProduct: payload }));
      if (result.type === "admin/updateProduct/fulfilled") {
        setAlert({ type: "success", message: "Product updated!" });
        dispatch(fetchAllProducts());
        setOpenEditModal(false);
      } else {
        setAlert({ type: "error", message: "Update failed." });
      }
    } catch {
      setAlert({ type: "error", message: "An error occurred." });
    }
  };

  const handleDeleteClick = (productId) => {
    setProductToDelete(productId);
    setOpenDeleteModal(true);
  };
  const handleDeleteConfirm = async () => {
    try {
      const result = await dispatch(deleteProduct(productToDelete));
      if (result.type === "admin/deleteProduct/fulfilled") {
        setAlert({ type: "success", message: "Product deleted!" });
        dispatch(fetchAllProducts());
      } else {
        setAlert({ type: "error", message: "Deletion failed." });
      }
    } catch {
      setAlert({ type: "error", message: "An error occurred." });
    }
    setOpenDeleteModal(false);
  };

  const handleViewProduct = async (productId) => {
    await dispatch(fetchSingleProduct(productId));
    setOpenViewModal(true);
  };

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
        } else if ((key === "originalPrice" || key === "discountPrice") && newProduct[key] !== "" && newProduct[key] != null) {
          formData.append(key, String(nairaToKobo(newProduct[key])));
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
        setAlert({ type: "success", message: "Product created!" });
        setOpenCreateModal(false);
        dispatch(fetchAllProducts());
      } else {
        setAlert({ type: "error", message: "Creation failed." });
      }
    } catch {
      setAlert({ type: "error", message: "An error occurred." });
    }
  };

  // ─── Desktop columns ──────────────────────────────────────────
  const columns = [
    {
      accessorKey: "image",
      header: "Image",
      cell: ({ row }) => (
        <img
          src={row.original.image}
          alt={row.original.name}
          className="w-10 h-10 object-cover rounded shadow-sm border border-gray-100 bg-white"
        />
      ),
    },
    { accessorKey: "name", header: "Name", cell: ({ row }) => <span className="text-sm">{row.original.name}</span> },
    { accessorKey: "brand", header: "Brand", cell: ({ row }) => <span className="text-sm">{row.original.brand}</span> },
    {
      accessorKey: "price",
      header: "Price",
      cell: ({ row }) => <span className="font-semibold text-sm">{formatNaira(row.original.discountPrice || row.original.originalPrice)}</span>,
    },
    {
      accessorKey: "stock",
      header: "Stock",
      cell: ({ row }) => {
        const value = row.original.stock;
        const colorClass = value > 10 ? "bg-green-100 text-green-800" : value > 0 ? "bg-yellow-100 text-yellow-800" : "bg-red-100 text-red-800";
        return <Badge className={`${colorClass} text-xs`}>{value}</Badge>;
      },
    },
    {
      accessorKey: "mainCategory",
      header: "Category",
      cell: ({ row }) => <span className="text-sm">{row.original.mainCategory}</span>,
    },
    {
      accessorKey: "vendorName",
      header: "Vendor",
      cell: ({ row }) => <span className="text-sm truncate max-w-[120px]">{row.original.vendorName}</span>,
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => (
        <div className="flex gap-1">
          <button title="Edit" className="p-1 text-blue-600 hover:bg-blue-50 rounded transition-colors" onClick={() => handleProductEdit(row.original)}>
            <Edit size={14} />
          </button>
          <button title="Delete" className="p-1 text-red-600 hover:bg-red-50 rounded transition-colors" onClick={() => handleDeleteClick(row.original.id)}>
            <Trash2 size={14} />
          </button>
          <button title="View" className="p-1 text-cyan-600 hover:bg-cyan-50 rounded transition-colors" onClick={() => handleViewProduct(row.original.id)}>
            <Eye size={14} />
          </button>
        </div>
      ),
    },
  ];

  const data = filteredProducts.map((p) => ({
    id: p._id,
    image: p.images?.[0]?.url || "/images/product-placeholder.jpg",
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
    <div className="p-1 sm:p-2 md:p-3 bg-gray-50 min-h-screen space-y-1 sm:space-y-2">
      {/* ── Header ── */}
      <div className="flex items-center justify-between gap-2 p-2 bg-white rounded border border-gray-100 shadow-sm">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded bg-blue-100 flex items-center justify-center text-blue-600">
            <Package size={14} />
          </div>
          <h2 className="text-sm font-bold">Products</h2>
          <Badge variant="secondary" className="text-xs">
            {products?.length || 0}
          </Badge>
        </div>
        <Button
          size="sm"
          className="h-7 text-xs px-3 rounded"
          onClick={() => setOpenCreateModal(true)}
        >
          <Plus size={14} className="mr-1" /> Create
        </Button>
      </div>

      <InlineAlert type={alert?.type} message={alert?.message} onClose={() => setAlert(null)} />

      {/* ── Filters ── */}
      <div className="p-1 bg-white rounded border border-gray-100 shadow-sm">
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

      {/* ── Search & Stock Filters ── */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="flex-1 flex items-center gap-1 p-1 bg-white rounded border border-gray-100 shadow-sm">
          <Search size={14} className="text-gray-400 ml-1" />
          <input
            type="text"
            className="flex-1 h-7 text-sm px-2 bg-transparent border-none focus:outline-none focus:ring-0"
            placeholder="Search by name, brand, or ID..."
            value={searchQuery}
            onChange={handleSearchChange}
          />
        </div>
        <div className="flex items-center gap-2">
          <Button 
            variant={stockFilter === "low" ? "default" : "outline"}
            size="sm"
            className="h-9 text-xs bg-yellow-100 text-yellow-800 hover:bg-yellow-200 border-yellow-200"
            onClick={() => setStockFilter(stockFilter === "low" ? "all" : "low")}
          >
            <AlertTriangle size={14} className="mr-1" /> Low Stock
          </Button>
          <Button 
            variant={stockFilter === "out" ? "destructive" : "outline"}
            size="sm"
            className="h-9 text-xs"
            onClick={() => setStockFilter(stockFilter === "out" ? "all" : "out")}
          >
            Out of Stock
          </Button>
        </div>
      </div>

      {/* ─── MOBILE CARD VIEW (hidden on md+) ─── */}
      <div className="block md:hidden space-y-2">
        {data.length === 0 ? (
          <p className="text-center text-sm text-gray-400 py-4">No products found.</p>
        ) : (
          data.map((product) => {
            const stockColor = product.stock > 10 ? "bg-green-100 text-green-800" : product.stock > 0 ? "bg-yellow-100 text-yellow-800" : "bg-red-100 text-red-800";
            return (
              <div key={product.id} className="bg-white rounded border border-gray-100 p-3 shadow-sm space-y-1.5">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-semibold text-sm">{product.name}</p>
                    <p className="text-xs text-gray-500">{product.brand || "No brand"} · …{product.id.slice(-6)}</p>
                  </div>
                  <span className="font-bold text-emerald-600 text-sm">{formatNaira(product.discountPrice || product.originalPrice)}</span>
                </div>
                <div className="grid grid-cols-2 gap-1 text-xs text-gray-600">
                  <span>Stock: <Badge className={`${stockColor} text-[10px]`}>{product.stock}</Badge></span>
                  <span>Category: {product.mainCategory}</span>
                  <span className="col-span-2">Vendor: {product.vendorName}</span>
                </div>
                <div className="flex justify-end gap-1 pt-1 border-t border-gray-50">
                  <button title="Edit" className="p-1 text-blue-600 hover:bg-blue-50 rounded transition-colors" onClick={() => handleProductEdit(product)}>
                    <Edit size={14} />
                  </button>
                  <button title="Delete" className="p-1 text-red-600 hover:bg-red-50 rounded transition-colors" onClick={() => handleDeleteClick(product.id)}>
                    <Trash2 size={14} />
                  </button>
                  <button title="View" className="p-1 text-cyan-600 hover:bg-cyan-50 rounded transition-colors" onClick={() => handleViewProduct(product.id)}>
                    <Eye size={14} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* ─── DESKTOP TABLE (hidden on mobile) ─── */}
      <div className="hidden md:block bg-white rounded border border-gray-100 shadow-sm overflow-hidden">
        <DataTable columns={columns} data={data} searchKey="name" />
      </div>

      {/* ─── Modals (unchanged) ──────────────────────────────────── */}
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