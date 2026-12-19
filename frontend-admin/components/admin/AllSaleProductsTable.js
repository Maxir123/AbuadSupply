import React, { useEffect, useState, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Edit, Trash2, Eye, Search, Percent } from "lucide-react";
import InlineAlert from "@/components/common/InlineAlert";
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
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatNaira, koboToNaira, nairaToKobo } from "@/utils/format";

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
  const [alert, setAlert] = useState(null);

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

  useEffect(() => {
    if (newSale.mainCategory) dispatch(fetchSubcategories(newSale.mainCategory));
  }, [dispatch, newSale.mainCategory]);

  useEffect(() => {
    if (newSale.subCategory) dispatch(fetchSubSubcategories(newSale.subCategory));
  }, [dispatch, newSale.subCategory]);

  useEffect(() => {
    if (updatedSale.mainCategory) dispatch(fetchSubcategories(updatedSale.mainCategory));
  }, [dispatch, updatedSale.mainCategory]);

  useEffect(() => {
    if (updatedSale.subCategory) dispatch(fetchSubSubcategories(updatedSale.subCategory));
  }, [dispatch, updatedSale.subCategory]);

  const filteredSales = useMemo(() => {
    let list = Array.isArray(sales) ? [...sales] : [];
    if (mainCategory) list = list.filter((s) => (s.mainCategory?._id || s.mainCategory) === mainCategory);
    if (subCategory) list = list.filter((s) => (s.subCategory?._id || s.subCategory) === subCategory);
    if (subSubCategory) list = list.filter((s) => (s.subSubCategory?._id || s.subSubCategory) === subSubCategory);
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
      mainCategory: sale.mainCategory?._id || sale.mainCategory,
      subCategory: sale.subCategory?._id || sale.subCategory,
      subSubCategory: sale.subSubCategory?._id || sale.subSubCategory,
      originalPrice: koboToNaira(sale.originalPrice),
      discountPrice: koboToNaira(sale.discountPrice),
      stock: sale.stock,
    });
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
    if (!updatedSale.subCategory) {
      setAlert({ type: "error", message: "Please select a sub‑category." });
      return;
    }
    const payload = {
      name: updatedSale.name,
      description: updatedSale.description,
      brand: updatedSale.brand,
      mainCategory: updatedSale.mainCategory,
      subCategory: updatedSale.subCategory,
      subSubCategory: updatedSale.subSubCategory,
      originalPrice: sale.originalPrice ? nairaToKobo(updatedSale.originalPrice) : 0,
      discountPrice: nairaToKobo(updatedSale.discountPrice),
      stock: updatedSale.stock,
    };
    try {
      const result = await dispatch(updateSale({ saleId: updatedSale.id, saleData: payload }));
      if (result.type === "sales/updateSale/fulfilled") {
        setAlert({ type: "success", message: "Sale updated!" });
        dispatch(fetchAllSales());
        setOpenEditModal(false);
      } else {
        setAlert({ type: "error", message: "Update failed." });
      }
    } catch {
      setAlert({ type: "error", message: "An error occurred." });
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
        setAlert({ type: "success", message: "Sale deleted!" });
        dispatch(fetchAllSales());
      } else {
        setAlert({ type: "error", message: "Deletion failed." });
      }
    } catch {
      setAlert({ type: "error", message: "An error occurred." });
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
        } else if ((key === "originalPrice" || key === "discountPrice") && newSale[key] !== "" && newSale[key] != null) {
          formData.append(key, String(nairaToKobo(newSale[key])));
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
        setAlert({ type: "success", message: "Sale created!" });
        setOpenCreateModal(false);
        dispatch(fetchAllSales());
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
    {
      accessorKey: "name",
      header: "Name",
      cell: ({ row }) => <span className="text-sm">{row.original.name}</span>
    },
    {
      accessorKey: "brand",
      header: "Brand",
      cell: ({ row }) => <span className="text-sm">{row.original.brand}</span>
    },
    {
      accessorKey: "discountPrice",
      header: "Sale Price",
      cell: ({ row }) => <span className="font-semibold text-emerald-600 text-sm">{formatNaira(row.original.discountPrice)}</span>,
    },
    {
      accessorKey: "stock",
      header: "Stock",
      cell: ({ row }) => {
        const value = row.original.stock;
        let variant = value > 10 ? "default" : value > 0 ? "secondary" : "destructive";
        return <Badge variant={variant}>{value}</Badge>;
      },
    },
    {
      accessorKey: "mainCategory",
      header: "Category",
      cell: ({ row }) => <span className="text-sm">{row.original.mainCategory}</span>,
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => (
        <div className="flex gap-1">
          <button
            title="Edit"
            className="p-1 text-blue-600 hover:bg-blue-50 rounded transition-colors"
            onClick={() => handleSaleEdit(row.original)}
          >
            <Edit size={14} />
          </button>
          <button
            title="Delete"
            className="p-1 text-red-600 hover:bg-red-50 rounded transition-colors"
            onClick={() => handleDeleteClick(row.original.id)}
          >
            <Trash2 size={14} />
          </button>
          <button
            title="View"
            className="p-1 text-cyan-600 hover:bg-cyan-50 rounded transition-colors"
            onClick={() => handleViewSale(row.original.id)}
          >
            <Eye size={14} />
          </button>
        </div>
      ),
    },
  ];

  const rows = filteredSales.map((sale) => ({
    ...sale,
    id: sale._id,
    image: sale.images?.[0]?.url || "/images/product-placeholder.jpg",
    name: sale.name,
    brand: sale.brand,
    discountPrice: sale.discountPrice,
    stock: sale.stock,
    mainCategory: sale.mainCategory?.name || sale.mainCategory || "N/A",
  }));

  if (isLoading) return <Loader />;

  return (
    <div className="p-1 sm:p-2 md:p-3 bg-gray-50 min-h-screen space-y-1 sm:space-y-2">
      {/* ── Header ── */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-2 bg-white rounded border border-gray-100 shadow-sm">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded bg-purple-100 flex items-center justify-center">
            <Percent className="w-4 h-4 text-purple-600" />
          </div>
          <h2 className="text-sm font-bold text-gray-800">Sale Products</h2>
          <Badge variant="secondary" className="text-xs">
            {sales?.length || 0}
          </Badge>
        </div>
        <Button
          size="sm"
          className="h-7 text-xs px-3 rounded"
          onClick={() => setOpenCreateModal(true)}
        >
          <Edit className="w-3.5 h-3.5 mr-1" /> Create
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

      {/* ── Search ── */}
      <div className="flex items-center gap-1 p-1 bg-white rounded border border-gray-100 shadow-sm">
        <Search className="h-3.5 w-3.5 text-gray-400 ml-1" />
        <input
          type="text"
          className="flex-1 h-7 text-sm px-2 bg-transparent border-none focus:outline-none focus:ring-0"
          placeholder="Search by name, brand, or ID..."
          value={searchQuery}
          onChange={handleSearchChange}
        />
      </div>

      {/* ─── MOBILE CARD VIEW (hidden on md+) ─── */}
      <div className="block md:hidden space-y-2">
        {rows.length === 0 ? (
          <div className="p-4 bg-white rounded border border-gray-100 text-center">
            <Percent className="w-6 h-6 text-gray-300 mx-auto mb-1" />
            <p className="text-sm text-gray-400">No sale products found.</p>
          </div>
        ) : (
          rows.map((sale) => {
            const stockVariant = sale.stock > 10 ? "default" : sale.stock > 0 ? "secondary" : "destructive";
            return (
              <div key={sale.id} className="bg-white rounded border border-gray-100 p-3 shadow-sm space-y-1.5">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-semibold text-sm">{sale.name}</p>
                    <p className="text-xs text-gray-500">{sale.brand || "No brand"} · …{sale.id.slice(-6)}</p>
                  </div>
                  <span className="font-bold text-emerald-600 text-sm">{formatNaira(sale.discountPrice)}</span>
                </div>
                <div className="grid grid-cols-2 gap-1 text-xs text-gray-600">
                  <span>Stock: <Badge variant={stockVariant} className="text-[10px]">{sale.stock}</Badge></span>
                  <span>Category: {sale.mainCategory}</span>
                </div>
                <div className="flex justify-end gap-1 pt-1 border-t border-gray-50">
                  <button
                    title="Edit"
                    className="p-1 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                    onClick={() => handleSaleEdit(sale)}
                  >
                    <Edit size={14} />
                  </button>
                  <button
                    title="Delete"
                    className="p-1 text-red-600 hover:bg-red-50 rounded transition-colors"
                    onClick={() => handleDeleteClick(sale.id)}
                  >
                    <Trash2 size={14} />
                  </button>
                  <button
                    title="View"
                    className="p-1 text-cyan-600 hover:bg-cyan-50 rounded transition-colors"
                    onClick={() => handleViewSale(sale.id)}
                  >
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
        <DataTable columns={columns} data={rows} searchKey="name" />
      </div>

      {/* ─── Modals (reuse minimised components) ─── */}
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

      {/* ── View Sale Modal – responsive ── */}
      <Dialog open={openViewModal} onOpenChange={setOpenViewModal}>
        <DialogContent className="max-w-sm sm:max-w-md md:max-w-lg p-3 md:p-4 max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold">Sale Details</DialogTitle>
          </DialogHeader>
          <div className="mt-1">
            {isLoading ? (
              <div className="flex justify-center p-4">
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600" />
              </div>
            ) : singleSale ? (
              <div className="space-y-3">
                <div className="border border-gray-200 rounded p-3">
                  <h3 className="text-sm font-semibold text-gray-800">{singleSale.name}</h3>
                  <div className="grid grid-cols-2 gap-1 mt-1 text-sm text-gray-600">
                    <p><strong>Brand:</strong> {singleSale.brand || "No brand"}</p>
                    <p><strong>Category:</strong> {singleSale.mainCategory?.name || singleSale.mainCategory || "N/A"}</p>
                    <p><strong>Sub:</strong> {singleSale.subCategory?.name || singleSale.subCategory || "N/A"}</p>
                    <p><strong>Sub-Sub:</strong> {singleSale.subSubCategory?.name || singleSale.subSubCategory || "N/A"}</p>
                  </div>
                </div>

                <div className="border border-gray-200 rounded p-3">
                  <h3 className="text-sm font-semibold text-gray-800">Vendor</h3>
                  <div className="text-sm text-gray-600 mt-1">
                    <p><strong>Name:</strong> {singleSale?.vendorId?.name}</p>
                    <p><strong>Email:</strong> {singleSale?.vendorId?.email || "N/A"}</p>
                    <p><strong>Phone:</strong> {singleSale?.vendorId?.phoneNumber || "N/A"}</p>
                    <p><strong>Address:</strong> {singleSale?.vendorId?.address || "N/A"}</p>
                    {singleSale?.vendorId?.avatar?.url && (
                      <Image
                        src={singleSale.vendorId.avatar.url}
                        alt="Vendor Avatar"
                        width={32}
                        height={32}
                        className="rounded-full mt-1 border border-gray-200"
                      />
                    )}
                  </div>
                </div>

                <div className="border border-gray-200 rounded p-3">
                  <h3 className="text-sm font-semibold text-gray-800">Pricing & Stock</h3>
                  <div className="grid grid-cols-2 gap-1 mt-1 text-sm text-gray-600">
                    <p><strong>Original:</strong> {formatNaira(singleSale.originalPrice)}</p>
                    <p><strong>Sale:</strong> <span className="font-bold text-emerald-600">{formatNaira(singleSale.discountPrice)}</span></p>
                    <p><strong>Stock:</strong> {singleSale.stock}</p>
                  </div>
                </div>

                {singleSale.images?.length > 0 && (
                  <div className="border border-gray-200 rounded p-3">
                    <h3 className="text-sm font-semibold text-gray-800">Images</h3>
                    <div className="flex gap-2 flex-wrap mt-1">
                      {singleSale.images.map((img, idx) => (
                        <Image
                          key={img._id || idx}
                          src={img.url}
                          alt={`Sale ${idx + 1}`}
                          width={48}
                          height={48}
                          className="object-cover rounded border border-gray-200"
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-gray-400 text-center py-4">No details.</p>
            )}
          </div>
          <div className="mt-3 flex justify-end">
            <Button
              size="sm"
              className="h-7 text-sm px-3"
              onClick={() => setOpenViewModal(false)}
            >
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Delete Confirmation ── */}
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