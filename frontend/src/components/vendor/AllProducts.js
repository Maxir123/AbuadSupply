// Third-Party Imports
import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";
import Image from "next/image";
import { useRouter } from "next/router";
import { useDispatch, useSelector } from "react-redux";
import {
  Trash2,
  Eye,
  Edit,
  TrendingUp,
  Percent,
  Loader2,
  PackageOpen,
  Search
} from "lucide-react";

import { DataTable } from "@/components/ui/data-table";
import { Card, CardContent } from "@/components/ui/card";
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

// Local Imports
import {
  fetchVendorSingleProduct,
  vendorDeleteProduct,
  vendorGetAllProducts,
  vendorUpdateProduct,
} from "../../redux/slices/productSlice";
import { fetchAllBrands } from "@/redux/slices/brandSlice";
import {
  fetchCategories,
  fetchSubcategories,
  fetchSubSubcategories,
} from "@/redux/slices/categorySlice";
import Loader from "./layout/Loader";

import FilterProducts from "../common/FilterProducts";
import SearchProducts from "../common/SearchProducts";
import ConfirmationModal from "../common/ConfirmationModal";
import ProductBoostModal from "./ProductBoostModal";

// Nigerian Naira formatter
const formatNaira = (amount) => {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 0,
  }).format(amount || 0);
};

const AllProducts = () => {
  const router = useRouter();
  const dispatch = useDispatch();
  const { vendorInfo } = useSelector((state) => state.vendors);
  const { vendorProducts, product, isLoading } = useSelector(
    (state) => state.products
  );
  const { brands } = useSelector((state) => state.brands);
  const { categories, subcategories, subSubcategories } = useSelector(
    (state) => state.categories
  );

  // State
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [mainCategory, setMainCategory] = useState("");
  const [subCategory, setSubCategory] = useState("");
  const [subSubCategory, setSubSubCategory] = useState("");
  const [selectedBrand, setSelectedBrand] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [openEditModal, setOpenEditModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [openDeleteModal, setOpenDeleteModal] = useState(false);
  const [openViewModal, setOpenViewModal] = useState(false);
  const [productToDelete, setProductToDelete] = useState(null);
  const [isViewLoading, setIsViewLoading] = useState(false);
  const [boostModalOpen, setBoostModalOpen] = useState(false);
  const [productToBoost, setProductToBoost] = useState(null);

  const [updatedProduct, setUpdatedProduct] = useState({
    name: "",
    price: "",
    stock: "",
    brand: "",
    mainCategory: "",
    subCategory: "",
    subSubCategory: "",
  });

  // Handlers
  const handleSearchChange = (e) => setSearchQuery(e.target.value);

  const handleFilterReset = () => {
    setMainCategory("");
    setSubCategory("");
    setSubSubCategory("");
    setSelectedBrand("");
    setSearchQuery("");
  };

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

  const handleBrandChange = (e) => setSelectedBrand(e.target.value);

  const handleCategoryChange = (e) => {
    const selectedCategory = e.target.value;
    setMainCategory(selectedCategory);
    setSubCategory("");
    setSubSubCategory("");
    dispatch(fetchSubcategories(selectedCategory));
  };

  const handleSubCategoryChange = (e) => {
    const selectedSubCategory = e.target.value;
    setSubCategory(selectedSubCategory);
    setSubSubCategory("");
    dispatch(fetchSubSubcategories(selectedSubCategory));
  };

  const handleSubSubCategoryChange = (e) => setSubSubCategory(e.target.value);

  const handleUpdateProduct = async () => {
    if (!subCategory || !subSubCategory) {
      return toast.error(
        `Please select ${!subCategory ? "Sub-Category" : "Sub-Sub Category"} before updating.`
      );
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
      variants: updatedProduct.variants,
      specifications: updatedProduct.specifications,
    };

    try {
      const result = await dispatch(vendorUpdateProduct(payload));
      if (result.type === "products/vendorUpdateProduct/fulfilled") {
        toast.success("Product updated successfully!");
        dispatch(vendorGetAllProducts(vendorInfo._id));
        setOpenEditModal(false);
      } else {
        toast.error("Failed to update the product.");
      }
    } catch (error) {
      console.error("Error updating product:", error);
      toast.error("An unexpected error occurred.");
    }
  };

  const handleDelete = async (id) => {
    try {
      const result = await dispatch(vendorDeleteProduct(id));
      if (result.type === "products/vendorDeleteProduct/fulfilled") {
        toast.success("Product deleted successfully!");
        dispatch(vendorGetAllProducts(vendorInfo._id));
      } else {
        toast.error(result.payload || "Product deletion failed");
      }
    } catch (error) {
      toast.error("An error occurred while deleting the product");
    }
    setOpenDeleteModal(false);
  };

  const openDeleteModalHandler = (productId) => {
    setProductToDelete(productId);
    setOpenDeleteModal(true);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setUpdatedProduct((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleViewProduct = async (productId) => {
    setIsViewLoading(true);
    setOpenViewModal(true);
    await dispatch(fetchVendorSingleProduct(productId));
    setIsViewLoading(false);
  };

  // Data fetching
  useEffect(() => {
    if (vendorInfo?._id) {
      dispatch(vendorGetAllProducts(vendorInfo._id));
    }
    dispatch(fetchCategories());
    dispatch(fetchAllBrands());
  }, [dispatch, vendorInfo]);

  useEffect(() => {
    if (mainCategory) {
      dispatch(fetchSubcategories(mainCategory));
    }
  }, [dispatch, mainCategory]);

  useEffect(() => {
    if (subCategory) {
      dispatch(fetchSubSubcategories(subCategory));
    }
  }, [dispatch, subCategory]);

  // Filter products
  useEffect(() => {
    let filtered = [...vendorProducts];

    if (mainCategory) {
      filtered = filtered.filter((product) => product.mainCategory === mainCategory);
    }
    if (subCategory) {
      filtered = filtered.filter((product) => product.subCategory === subCategory);
    }
    if (subSubCategory) {
      filtered = filtered.filter((product) => product.subSubCategory === subSubCategory);
    }
    if (selectedBrand) {
      filtered = filtered.filter((product) => (product.brand || "No brand") === selectedBrand);
    }
    if (searchQuery) {
      filtered = filtered.filter(
        (product) =>
          product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (product.brand || "No brand").toLowerCase().includes(searchQuery.toLowerCase()) ||
          product._id.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    setFilteredProducts(filtered);
  }, [
    mainCategory,
    subCategory,
    subSubCategory,
    selectedBrand,
    vendorProducts,
    searchQuery,
  ]);

  // ─── Table columns (desktop) ──────────────────────────────────────────────
  const columns = [
    {
      accessorKey: "image",
      header: "Image",
      cell: ({ row }) => {
        const imageUrl = row.original.images?.[0]?.url || "/images/fallbackImage.jpg";
        return (
          <div className="flex items-center justify-center w-8">
            <Image src={imageUrl} alt={row.original.name} width={28} height={28} className="rounded object-cover border border-gray-100" />
          </div>
        );
      },
    },
    {
      accessorKey: "name",
      header: "Name",
      cell: ({ row }) => (
        <span title={row.original.name} className="font-medium text-sm">
          {row.original.name.length > 20 ? `${row.original.name.slice(0, 20)}...` : row.original.name}
        </span>
      ),
    },
    {
      accessorKey: "brand",
      header: "Brand",
      cell: ({ row }) => (
        <Badge variant="outline" className="text-[10px] px-2 md:px-1.5 py-0.5 bg-gray-50">{row.original.brand || "N/A"}</Badge>
      )
    },
    {
      accessorKey: "price",
      header: "Price",
      cell: ({ row }) => {
        return <span className="font-semibold text-gray-900 text-sm">{formatNaira(row.original.price)}</span>;
      },
    },
    {
      accessorKey: "stock",
      header: "Stock",
      cell: ({ row }) => {
        const stock = row.original.stock;
        const colorClass = stock > 10 ? "bg-green-100 text-green-800 border-none" : stock > 0 ? "bg-yellow-100 text-yellow-800 border-none" : "bg-red-100 text-red-800 border-none";
        return (
          <Badge className={`${colorClass} text-[10px] px-1.5 py-0.5`}>
            {stock} left
          </Badge>
        );
      },
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        const status = row.original.status;
        const colorClass = status === "approved" ? "bg-emerald-100 text-emerald-800 border-none" : status === "rejected" || status === "flagged" ? "bg-red-100 text-red-800 border-none" : "bg-yellow-100 text-yellow-800 border-none";
        return (
          <Badge className={`${colorClass} text-[10px] px-1.5 py-0.5`}>
            {status?.toUpperCase() || "PENDING"}
          </Badge>
        );
      },
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => (
        <div className="flex gap-0.5 justify-end">
          <Button variant="ghost" size="icon" title="Edit" className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 h-6 w-6" onClick={() => handleProductEdit(row.original)}>
            <Edit size={12} />
          </Button>
          <Button variant="ghost" size="icon" title="View" className="text-cyan-600 hover:text-cyan-700 hover:bg-cyan-50 h-6 w-6" onClick={() => handleViewProduct(row.original.id)}>
            <Eye size={12} />
          </Button>
          <Button variant="ghost" size="icon" title="Boost" className="text-green-600 hover:text-green-700 hover:bg-green-50 h-6 w-6" onClick={() => router.push('/vendor/promotions')}>
            <TrendingUp size={12} />
          </Button>
          <Button variant="ghost" size="icon" title="Delete" className="text-red-500 hover:text-red-600 hover:bg-red-50 h-6 w-6" onClick={() => openDeleteModalHandler(row.original.id)}>
            <Trash2 size={12} />
          </Button>
        </div>
      ),
    },
  ];

  const rows = filteredProducts.map((item) => ({
    id: item._id,
    name: item.name,
    brand: item.brand,
    originalPrice: item.compareAtPrice || item.price,
    discountPrice: item.compareAtPrice ? item.price : "",
    price: item.price,
    compareAtPrice: item.compareAtPrice,
    stock: item.stock,
    mainCategory: item.mainCategory,
    subCategory: item.subCategory,
    subSubCategory: item.subSubCategory,
    images: item.images,
    status: item.status,
  }));

  if (isLoading) return <Loader />;

  return (
    <div className="p-1.5 sm:p-2 bg-gray-50/30 min-h-screen space-y-1.5">
      {/* ── Header – ultra compact ── */}
      <Card className="shadow-sm border-gray-200">
        <CardContent className="p-2 flex justify-between items-center flex-wrap gap-1">
          <div className="flex items-center gap-1.5">
            <div className="w-7 h-7 rounded-lg bg-blue-50 flex items-center justify-center border border-blue-100">
              <PackageOpen className="text-blue-600" size={14} />
            </div>
            <div>
              <div className="flex items-center gap-1">
                <h1 className="text-sm font-bold tracking-tight text-gray-900">Products</h1>
                <Badge variant="secondary" className="bg-blue-100 text-blue-800 text-sm md:text-xs px-2 md:px-1.5 py-0.5">
                  {vendorProducts?.length || 0}
                </Badge>
              </div>
              <p className="text-sm md:text-xs text-gray-500">Manage catalog</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ── Search – compact ── */}
      <Card className="shadow-sm border-gray-200">
        <CardContent className="p-1.5">
          <div className="relative max-w-sm">
            <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-5 md:h-4 md:h-3 w-5 md:w-4 md:w-3 text-gray-400" />
            <Input
              className="pl-6 h-6 text-[9px] bg-gray-50/50 border-gray-200 rounded-lg"
              placeholder="Search by name or ID..."
              value={searchQuery}
              onChange={handleSearchChange}
            />
          </div>
        </CardContent>
      </Card>

      {/* ── Mobile Card View (visible on small screens) ── */}
      <div className="block sm:hidden space-y-1.5">
        {rows.length === 0 ? (
          <div className="text-center py-6 text-gray-500 text-[9px]">No products found.</div>
        ) : (
          rows.map((product) => (
            <Card key={product.id} className="border-gray-200 shadow-sm">
              <CardContent className="p-2 space-y-1.5">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-1.5">
                    <div className="w-8 h-8 rounded border border-gray-100 overflow-hidden bg-gray-50 flex-shrink-0">
                      {product.images?.[0]?.url ? (
                        <Image src={product.images[0].url} alt={product.name} width={32} height={32} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full bg-gray-200" />
                      )}
                    </div>
                    <div>
                      <div className="text-sm font-medium text-gray-900 truncate max-w-[140px]">
                        {product.name}
                      </div>
                      <div className="text-sm md:text-xs font-semibold text-gray-700">
                        {formatNaira(product.price)}
                      </div>
                    </div>
                  </div>
                  <Badge className={`text-[10px] px-1.5 py-0.5 ${product.status === 'approved' ? 'bg-emerald-100 text-emerald-800' : 'bg-yellow-100 text-yellow-800'}`}>
                    {product.status?.toUpperCase() || 'PENDING'}
                  </Badge>
                </div>
                <div className="flex items-center gap-2 text-sm md:text-xs text-gray-500">
                  <span>Stock: {product.stock}</span>
                  <span className="text-gray-300">|</span>
                  <span>{product.brand || 'No brand'}</span>
                </div>
                <div className="flex justify-end gap-0.5">
                  <Button variant="ghost" size="icon" className="h-6 w-6 text-blue-600" onClick={() => handleProductEdit(product)}>
                    <Edit size={12} />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-6 w-6 text-cyan-600" onClick={() => handleViewProduct(product.id)}>
                    <Eye size={12} />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-6 w-6 text-green-600" onClick={() => router.push('/vendor/promotions')}>
                    <TrendingUp size={14} />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-6 w-6 text-red-500" onClick={() => openDeleteModalHandler(product.id)}>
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
          <DataTable columns={columns} data={rows} searchKey="name" />
        </Card>
      </div>

      

      {/* Boost Product Modal */}
      {productToBoost && (
        <ProductBoostModal
          open={boostModalOpen}
          onClose={() => {
            setBoostModalOpen(false);
            setProductToBoost(null);
          }}
          product={productToBoost}
          onBoostSuccess={() => dispatch(vendorGetAllProducts(vendorInfo._id))}
        />
      )}

      {/* ── View Product Modal – compact ── */}
      <Dialog open={openViewModal} onOpenChange={setOpenViewModal}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto p-4 sm:p-6 bg-white shadow-2xl rounded-xl border-none">
          <DialogHeader>
            <DialogTitle className="text-lg sm:text-xl font-bold text-gray-900">Product Details</DialogTitle>
          </DialogHeader>
          <div className="py-1.5 md:py-1">
            {isViewLoading ? (
              <div className="flex justify-center p-6"><Loader2 className="w-5 h-5 animate-spin text-blue-600" /></div>
            ) : product ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {/* Images */}
                <Card className="shadow-none border-gray-200 bg-gray-50/50">
                  <CardContent className="p-2">
                    <h3 className="text-sm sm:text-lg font-bold text-gray-900 mb-2">Images</h3>
                    <div className="grid grid-cols-2 gap-2 mt-2">
                      {Array.isArray(product.images) && product.images.length > 0 ? (
                        product.images.map((img, idx) => (
                          img?.url && (
                            <Image
                              key={img._id || idx}
                              src={img.url}
                              alt={`Product ${idx + 1}`}
                              width={80}
                              height={80}
                              className="object-cover rounded w-full aspect-square border border-gray-200 bg-white"
                            />
                          )
                        ))
                      ) : (
                        <div className="col-span-2 py-4 text-center text-gray-500 text-[8px]">No images</div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                <div className="space-y-2">
                  {/* Basic Info */}
                  <Card className="shadow-none border-gray-200 bg-gray-50/50">
                    <CardContent className="p-2">
                      <h3 className="text-sm sm:text-lg font-bold text-gray-900 mb-2">{product.name}</h3>
                      <div className="flex items-center gap-2 mb-2">
                        <Badge variant="outline" className="text-[10px] sm:text-xs px-2 py-0.5 bg-white text-gray-900">{product.brand || "No brand"}</Badge>
                        <Badge className={product.status === 'approved' ? 'bg-emerald-100 text-emerald-800 text-[10px] sm:text-xs px-2 py-0.5 border-none' : 'bg-yellow-100 text-yellow-800 text-[10px] sm:text-xs px-2 py-0.5 border-none'}>
                          {product.status?.toUpperCase()}
                        </Badge>
                      </div>
                      <div className="space-y-1.5 text-sm md:text-xs sm:text-sm text-gray-800">
                        <p><span className="text-gray-500">Category:</span> {product.mainCategory}</p>
                        <p><span className="text-gray-500">Sub:</span> {product.subCategory}</p>
                        {product.subSubCategory && <p><span className="text-gray-500">Sub-Sub:</span> {product.subSubCategory}</p>}
                        {product.description && <div className="text-gray-600 mt-2" dangerouslySetInnerHTML={{ __html: product.description }} />}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Pricing & Stock */}
                  <Card className="shadow-none border-gray-200 bg-gray-50/50">
                    <CardContent className="p-2">
                      <h3 className="text-sm sm:text-lg font-bold text-gray-900 mb-2">Pricing & Stock</h3>
                      <div className="space-y-1.5 text-sm md:text-xs sm:text-sm text-gray-800">
                        <p className="flex justify-between"><span className="text-gray-500">Price:</span> <span className="font-bold">{formatNaira(product.price)}</span></p>
                        {product.compareAtPrice > product.price && (
                          <p className="flex justify-between"><span className="text-gray-500">Orig:</span> <span className="line-through text-gray-400">{formatNaira(product.compareAtPrice)}</span></p>
                        )}
                        <p className="flex justify-between"><span className="text-gray-500">Stock:</span> <span className="font-semibold">{product.stock} units</span></p>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Specifications & Variants */}
                <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-2">
                  <Card className="shadow-none border-gray-200 bg-gray-50/50">
                    <CardContent className="p-2">
                      <h3 className="text-sm sm:text-lg font-bold text-gray-900 mb-2">Specifications</h3>
                      {product.specifications?.length > 0 ? (
                        <div className="space-y-1 text-sm text-gray-800">
                          {product.specifications.map((spec, i) => (
                            <p key={i} className="flex justify-between border-b border-gray-100 last:border-0 pb-1">
                              <span className="text-gray-500">{spec.key}:</span>
                              <span className="font-medium text-right">{spec.value}</span>
                            </p>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-gray-500 text-center py-2">No specifications.</p>
                      )}
                    </CardContent>
                  </Card>

                  <Card className="shadow-none border-gray-200 bg-gray-50/50">
                    <CardContent className="p-2">
                      <h3 className="text-sm sm:text-lg font-bold text-gray-900 mb-2">Variants</h3>
                      {product.variants?.length > 0 ? (
                        <div className="space-y-2 text-sm text-gray-800">
                          {product.variants.map((v, i) => (
                            <div key={i} className="bg-white p-2 rounded border border-gray-100 shadow-sm">
                              <p className="font-bold text-gray-900 mb-1">{v.type}: {v.value}</p>
                              <div className="grid grid-cols-2 gap-1 text-xs">
                                <p><span className="text-gray-500">Stock:</span> {v.quantity}</p>
                                <p><span className="text-gray-500">+Price:</span> {v.additionalPrice ? "+" + v.additionalPrice : "0"}</p>
                                {v.sku && <p className="col-span-2 truncate"><span className="text-gray-500">SKU:</span> {v.sku}</p>}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-gray-500 text-center py-2">No variants.</p>
                      )}
                    </CardContent>
                  </Card>
                </div>

                {/* Reviews */}
                <Card className="shadow-none border-gray-200 bg-gray-50/50 md:col-span-2">
                  <CardContent className="p-2">
                    <h3 className="text-sm sm:text-lg font-bold text-gray-900 mb-2">Reviews</h3>
                    {product.reviews?.length > 0 ? (
                      <div className="space-y-2 divide-y divide-gray-100">
                        {product.reviews.map((review) => (
                          <div key={review._id} className="pt-2 first:pt-0">
                            <div className="flex justify-between items-start mb-1">
                              <p className="text-sm md:text-xs sm:text-sm font-bold text-gray-900">{review.user?.name}</p>
                              <Badge variant="secondary" className="text-[10px] sm:text-xs px-2 py-0.5 bg-white text-gray-900">{review.rating} ⭐</Badge>
                            </div>
                            <p className="text-sm md:text-xs sm:text-sm text-gray-600 mt-1">{review.comment}</p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm md:text-xs sm:text-sm text-gray-500 text-center py-4">No reviews yet.</p>
                    )}
                  </CardContent>
                </Card>
              </div>
            ) : (
              <p className="text-sm text-gray-500 text-center py-6">Product details are not available.</p>
            )}
          </div>
          <DialogFooter className="mt-4">
            <Button size="sm" className="h-8 sm:h-10 text-sm md:text-xs sm:text-sm px-4" onClick={() => setOpenViewModal(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Modal – already minimised */}
      <ConfirmationModal
        open={openDeleteModal}
        onClose={() => setOpenDeleteModal(false)}
        onConfirm={() => handleDelete(productToDelete)}
        title="Confirm Deletion"
        message="Are you sure you want to delete this product? This action cannot be undone."
      />
    </div>
  );
};

export default AllProducts;
