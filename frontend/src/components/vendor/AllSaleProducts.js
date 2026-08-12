import React, { useEffect, useState, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  Trash2,
  Eye,
  Edit,
  Search,
  Percent,
  Loader2,
  TrendingUp
} from "lucide-react";
import { toast } from "react-toastify";
import Image from "next/image";

import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

import { useRouter } from "next/router";

import { vendorDeleteSale, vendorGetAllSales, fetchSingleSaleByVendor, vendorUpdateSale } from "@/redux/slices/saleSlice";
import { fetchCategories, fetchSubcategories, fetchSubSubcategories } from "@/redux/slices/categorySlice";
import { fetchAllBrands } from "@/redux/slices/brandSlice";

import Loader from "./layout/Loader";

import FilterProducts from "../common/FilterProducts";
import ConfirmationModal from "../common/ConfirmationModal";
import { DataTable } from "@/components/ui/data-table";

// Safe Nigerian Naira formatter
const formatNaira = (amount) => {
  const num = Number(amount);
  if (isNaN(num)) return "₦0.00";
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 2,
  }).format(num);
};

// Safe String Capitalizer
const capitalize = (s) => {
  if (!s || typeof s !== "string") return "N/A";
  return s.charAt(0).toUpperCase() + s.slice(1);
};

const AllSaleProducts = () => {
  const dispatch = useDispatch();
  const router = useRouter();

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

    if (mainCategory) list = list.filter(s => (s.mainCategory?._id || s.mainCategory) === mainCategory);
    if (subCategory) list = list.filter(s => (s.subCategory?._id || s.subCategory) === subCategory);
    if (subSubCategory) list = list.filter(s => (s.subSubCategory?._id || s.subSubCategory) === subSubCategory);
    if (selectedBrand) list = list.filter(s => s.brand === selectedBrand);

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      list = list.filter(s =>
        (s.name || "").toLowerCase().includes(q) ||
        (s._id || s.id || "").toLowerCase().includes(q)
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
      id: sale._id || sale.id || "",
      name: sale.name || "",
      description: sale.description || "",
      brand: sale.brand || "",
      mainCategory: sale.mainCategory || "",
      subCategory: sale.subCategory || "",
      subSubCategory: sale.subSubCategory || "",
      originalPrice: sale.originalPrice || 0,
      discountPrice: sale.discountPrice || 0,
      stock: sale.stock || 0,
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
      if (vendorId) dispatch(vendorGetAllSales(vendorId));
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
      if (vendorId) dispatch(vendorGetAllSales(vendorId));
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

  // ─── Desktop columns (Crash-Proof) ──────────────────────────────
  const columns = [
    {
      id: "image",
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
      cell: ({ row }) => {
        const name = row.original.name || "Unnamed Product";
        return (
          <span title={name} className="text-sm font-medium">
            {name.length > 20 ? `${name.slice(0, 20)}...` : name}
          </span>
        );
      },
    },
    {
      accessorKey: "brand",
      header: "Brand",
      cell: ({ row }) => <span className="text-sm md:text-xs">{row.original.brand || "N/A"}</span>,
    },
    {
      accessorKey: "discountPrice",
      header: "Sale Price",
      cell: ({ row }) => <span className="text-sm font-semibold text-green-600">{formatNaira(row.original.discountPrice)}</span>,
    },
    {
      accessorKey: "stock",
      header: "Stock",
      cell: ({ row }) => {
        const stock = Number(row.original.stock) || 0;
        let colorClass = "bg-red-100 text-red-800 hover:bg-red-100 border-none";
        if (stock > 10) colorClass = "bg-green-100 text-green-800 hover:bg-green-100 border-none";
        else if (stock > 0) colorClass = "bg-yellow-100 text-yellow-800 hover:bg-yellow-100 border-none";
        return (
          <Badge className={`${colorClass} text-[10px] px-1.5 py-0.5`}>
            {stock}
          </Badge>
        );
      },
    },
    {
      accessorKey: "mainCategory",
      header: "Category",
      cell: ({ row }) => {
        const cat = row.original.mainCategory;
        const catName = cat?.name || (typeof cat === 'string' ? cat : "N/A");
        return <span className="text-sm md:text-xs">{capitalize(catName)}</span>;
      },
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const rowId = row.original.id || row.original._id;
        return (
          <div className="flex gap-0.5 justify-end">
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
              title="Edit"
              onClick={() => router.push(`/vendor/sales/edit/${rowId}`)}
            >
              <Edit size={12} />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              title="Promote"
              className="h-6 w-6 text-green-600 hover:text-green-700 hover:bg-green-50"
              onClick={() => router.push('/vendor/promotions')}
            >
              <TrendingUp size={12} />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 text-red-600 hover:text-red-700 hover:bg-red-50"
              title="Delete"
              onClick={() => openDeleteModalHandler(rowId)}
            >
              <Trash2 size={12} />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 text-cyan-600 hover:text-cyan-700 hover:bg-cyan-50"
              title="View"
              onClick={() => handleViewSale(rowId)}
            >
              <Eye size={12} />
            </Button>
          </div>
        );
      },
    },
  ];

  const rows = filteredSales.map((s) => ({
    ...s,
    id: s._id || s.id || "",
  }));

  if (isLoading && !sales?.length) return <Loader />;

  return (
    <div className="p-1.5 sm:p-2 bg-gray-50/30 min-h-full space-y-1.5">
      {/* ── Header – ultra compact ── */}
      <Card className="shadow-sm border-gray-200">
        <CardContent className="p-2 flex justify-between items-center flex-wrap gap-1">
          <div className="flex items-center gap-1.5">
            <div className="w-7 h-7 rounded-lg bg-purple-50 flex items-center justify-center border border-purple-100">
              <Percent className="text-purple-600" size={14} />
            </div>
            <div>
              <div className="flex items-center gap-1">
                <h1 className="text-sm font-bold tracking-tight text-gray-900">Sales</h1>
                <Badge variant="secondary" className="bg-purple-100 text-purple-800 text-sm md:text-xs px-2 md:px-1.5 py-0.5">
                  {sales?.length || 0}
                </Badge>
              </div>
              <p className="text-sm md:text-xs text-gray-500">Manage discounts</p>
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
          <div className="text-center py-6 text-gray-500 text-[9px]">No sale products found.</div>
        ) : (
          rows.map((sale) => (
            <Card key={sale.id} className="border-gray-200 shadow-sm">
              <CardContent className="p-2 space-y-1.5">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-1.5">
                    <div className="w-8 h-8 rounded border border-gray-100 overflow-hidden bg-gray-50 flex-shrink-0">
                      {sale.images?.[0]?.url ? (
                        <Image src={sale.images[0].url} alt={sale.name || "Sale item"} width={32} height={32} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full bg-gray-200" />
                      )}
                    </div>
                    <div>
                      <div className="text-sm font-medium text-gray-900 truncate max-w-[140px]">
                        {sale.name || "Unnamed Product"}
                      </div>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <Badge className="text-[10px] px-2 md:px-1.5 py-0.5 bg-purple-100 text-purple-800 border-none">
                          {sale.brand || "N/A"}
                        </Badge>
                        <span className="text-sm md:text-xs font-semibold text-green-600">
                          {formatNaira(sale.discountPrice)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <Badge className={`text-[10px] px-1.5 py-0.5 ${
                    sale.stock > 10 ? "bg-green-100 text-green-800" :
                    sale.stock > 0 ? "bg-yellow-100 text-yellow-800" :
                    "bg-red-100 text-red-800"
                  }`}>
                    Stock: {sale.stock || 0}
                  </Badge>
                </div>
                <div className="text-sm md:text-xs text-gray-400 truncate">
                  {sale.mainCategory?.name || sale.mainCategory || "Uncategorized"} {sale.subCategory ? `› ${sale.subCategory?.name || sale.subCategory}` : ""}
                </div>
                <div className="flex justify-end gap-0.5">
                  <Button variant="ghost" size="icon" title="Edit" className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 h-6 w-6" onClick={() => router.push(`/vendor/sales/edit/${sale.id}`)}>
                    <Edit className="w-3.5 h-3.5 md:w-3 md:h-3" />
                  </Button>
                  <Button variant="ghost" size="icon" title="Promote" className="h-6 w-6 text-green-600" onClick={() => router.push('/vendor/promotions')}>
                    <TrendingUp size={12} />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-6 w-6 text-red-600" onClick={() => openDeleteModalHandler(sale.id)}>
                    <Trash2 size={12} />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-6 w-6 text-cyan-600" onClick={() => handleViewSale(sale.id)}>
                    <Eye size={12} />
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

      {/* ── Edit Product Modal ── */}
      <Dialog open={openEditModal} onOpenChange={setOpenEditModal}>
        <DialogContent className="sm:max-w-[425px] bg-white">
          <DialogHeader>
            <DialogTitle>Edit Sale Product</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="discountPrice" className="text-right text-sm">
                Sale Price
              </Label>
              <Input
                id="discountPrice"
                name="discountPrice"
                type="number"
                value={updatedSale.discountPrice}
                onChange={handleInputChange}
                className="col-span-3 text-sm h-10"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="stock" className="text-right text-sm">
                Stock
              </Label>
              <Input
                id="stock"
                name="stock"
                type="number"
                value={updatedSale.stock}
                onChange={handleInputChange}
                className="col-span-3 text-sm h-10"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={closeEditModal} className="h-10 text-sm">Cancel</Button>
            <Button onClick={handleUpdateSale} className="h-10 text-sm bg-blue-600 hover:bg-blue-700 text-white">Save changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── View Sale Modal – compact ── */}
      <Dialog open={openViewModal} onOpenChange={setOpenViewModal}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto p-4 sm:p-6 bg-white shadow-2xl rounded-xl border-none">
          <DialogHeader>
            <DialogTitle className="text-lg sm:text-xl font-bold text-gray-900">Sale Details</DialogTitle>
          </DialogHeader>
          
          <div className="py-2">
            {isViewLoading ? (
              <div className="flex justify-center p-6"><Loader2 className="w-5 h-5 animate-spin text-blue-600" /></div>
            ) : singleSale ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {/* Basic Info */}
                <Card className="shadow-none border-gray-200 bg-gray-50/50 md:col-span-2">
                  <CardContent className="p-2">
                    <h3 className="text-sm sm:text-lg font-bold text-gray-900 mb-2">{singleSale.name || "Unnamed Product"}</h3>
                    <div className="space-y-1.5 text-sm md:text-xs sm:text-sm text-gray-800">
                      <p><span className="text-gray-500">Brand:</span> <span className="font-medium">{singleSale.brand || "N/A"}</span></p>
                      <p><span className="text-gray-500">Main Cat:</span> {singleSale.mainCategory?.name || (typeof singleSale.mainCategory === 'string' ? singleSale.mainCategory : "N/A")}</p>
                      <p><span className="text-gray-500">Sub:</span> {singleSale.subCategory?.name || (typeof singleSale.subCategory === 'string' ? singleSale.subCategory : "N/A")}</p>
                      {singleSale.description && <div className="text-gray-600 mt-2" dangerouslySetInnerHTML={{ __html: singleSale.description }} />}
                    </div>
                  </CardContent>
                </Card>

                {/* Pricing & Stock */}
                <Card className="shadow-none border-gray-200 bg-gray-50/50">
                  <CardContent className="p-2">
                    <h3 className="text-sm sm:text-lg font-bold text-gray-900 mb-2">Pricing</h3>
                    <div className="space-y-1.5 text-sm md:text-xs sm:text-sm text-gray-800">
                      <p><span className="text-gray-500">Orig:</span> <span className="line-through">{formatNaira(singleSale.originalPrice)}</span></p>
                      <p><span className="text-gray-500">Sale:</span> <span className="font-bold text-green-600">{formatNaira(singleSale.discountPrice)}</span></p>
                      <p><span className="text-gray-500">Stock:</span> <Badge className="text-[10px] sm:text-xs px-2 py-0.5 bg-gray-100 text-gray-900">{singleSale.stock || 0}</Badge></p>
                    </div>
                  </CardContent>
                </Card>

                {/* Vendor Info */}
                <Card className="shadow-none border-gray-200 bg-gray-50/50">
                  <CardContent className="p-2">
                    <h3 className="text-sm sm:text-lg font-bold text-gray-900 mb-2">Vendor</h3>
                    <div className="flex items-center gap-2">
                      {(singleSale.vendor?.avatar?.url || vendorInfo?.avatar?.url) ? (
                        <Image src={singleSale.vendor?.avatar?.url || vendorInfo?.avatar?.url} alt="" width={40} height={40} className="rounded-full object-cover border border-gray-200" />
                      ) : (
                        <div className="w-10 h-10 bg-gray-200 rounded-full" />
                      )}
                      <div className="text-sm md:text-xs sm:text-sm text-gray-900">
                        <p className="font-bold">{singleSale.vendor?.name || vendorInfo?.name || "N/A"}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Images */}
                <Card className="shadow-none border-gray-200 bg-gray-50/50 md:col-span-2">
                  <CardContent className="p-2">
                    <h3 className="text-sm sm:text-lg font-bold text-gray-900 mb-2">Images</h3>
                    <div className="flex gap-2 flex-wrap">
                      {Array.isArray(singleSale.images) && singleSale.images.map((img, idx) => (
                        img?.url && (
                          <Image
                            key={img._id || idx}
                            src={img.url}
                            alt={`Sale ${idx + 1}`}
                            width={80}
                            height={80}
                            className="object-cover rounded-md border border-gray-200 bg-white"
                          />
                        )
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : (
              <p className="text-sm text-gray-500 text-center py-6">Sale details not available.</p>
            )}
          </div>
          
          <DialogFooter className="mt-4">
            <Button size="sm" className="h-8 sm:h-10 text-sm md:text-xs sm:text-sm px-4" onClick={() => setOpenViewModal(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Delete Confirmation Modal – compact ── */}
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
