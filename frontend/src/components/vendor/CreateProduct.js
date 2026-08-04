// Third-party library imports
import "quill/dist/quill.snow.css";
import React, { useEffect, useMemo, useState } from "react";
import NextImage from "next/image";
import { useDispatch, useSelector } from "react-redux";
import { useRouter } from "next/router";
import { toast } from "react-toastify";
import {
  Plus,
  Upload,
  Trash2,
  Tag,
  ShoppingCart,
  DollarSign,
  Image as ImageIcon,
  Star,
  Loader2
} from "lucide-react";

// Shadcn UI Imports
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// Local imports
import { createProduct } from "@/redux/slices/productSlice";
import { fetchCategories } from "@/redux/slices/categorySlice";
import { fetchAllBrands, createBrand } from "@/redux/slices/brandSlice";
import RichTextEditor from "../common/RichTextEditor";

// Category-specific attributes
const categoryAttributes = {
  clothing: ["size", "color", "material", "gender"],
  vehicles: ["model", "make", "year", "mileage", "fuelType"],
  electronics: ["model", "warranty", "condition", "processor", "memory", "storage", "display"],
  shoes: ["size", "color", "material", "gender"],
  property: ["propertyType", "location", "bedrooms", "bathrooms", "area"],
  content: ["author", "publisher", "genre", "format", "language"],
  home: ["material", "dimensions", "roomType"],
  wellness: ["type", "expiryDate", "ingredients", "gender"],
  jobs: ["jobType", "location", "salary", "experienceLevel", "industry"],
};

// Section header component – responsive
const SectionHeader = ({ icon: Icon, title }) => (
  <div className="flex items-center gap-1.5 sm:gap-2 md:gap-3 mb-1.5 sm:mb-2 md:mb-3">
    <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 md:w-5 md:h-5 lg:w-6 lg:h-6 text-blue-600" />
    <h3 className="text-[10px] sm:text-xs md:text-sm lg:text-base font-bold text-gray-800">
      {title}
    </h3>
  </div>
);

const CreateProduct = () => {
  const dispatch = useDispatch();
  const router = useRouter();
  const { vendorInfo } = useSelector((state) => state.vendors);
  const { categories } = useSelector((state) => state.categories);
  const { brands } = useSelector((state) => state.brands);

  const [imageFiles, setImageFiles] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const [brandModalOpen, setBrandModalOpen] = useState(false);
  const [newBrand, setNewBrand] = useState({ name: "", description: "", logo: "" });
  const [newBrandLoading, setNewBrandLoading] = useState(false);

  const [productData, setProductData] = useState({
    name: "",
    description: "",
    mainCategory: "",
    subCategory: "",
    subSubCategory: "",
    brand: "",
    originalPrice: "",
    discountPrice: "",
    stock: "",
    isFeatured: false,
    attributes: {},
    variants: [],
  });

  const subcategories = useMemo(() => {
    if (!productData.mainCategory) return [];
    const main = categories?.find((c) => c.slug === productData.mainCategory);
    return main?.subcategories || [];
  }, [categories, productData.mainCategory]);

  const subSubcategories = useMemo(() => {
    if (!productData.subCategory) return [];
    const sub = subcategories.find((s) => s.slug === productData.subCategory);
    return sub?.subsubcategories || [];
  }, [subcategories, productData.subCategory]);

  useEffect(() => {
    dispatch(fetchCategories());
    dispatch(fetchAllBrands());
  }, [dispatch]);

  const handleCategoryChange = (e) => {
    const { value } = e.target;
    setProductData((prev) => ({
      ...prev,
      mainCategory: value,
      subCategory: "",
      subSubCategory: "",
      attributes: {},
    }));
    if (errors.mainCategory) setErrors((prev) => ({ ...prev, mainCategory: "" }));
  };

  const handleDescriptionChange = (text) => {
    setProductData((prev) => ({ ...prev, description: text }));
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setProductData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleAttributeChange = (e) => {
    const { name, value } = e.target;
    setProductData((prev) => ({
      ...prev,
      attributes: { ...prev.attributes, [name]: value },
    }));
  };

  const addVariant = () => {
    setProductData((prev) => ({
      ...prev,
      variants: [...prev.variants, { size: "", color: "", colorHex: "#000000", amount: "", quantity: 0 }]
    }));
  };

  const removeVariant = (index) => {
    setProductData((prev) => ({
      ...prev,
      variants: prev.variants.filter((_, i) => i !== index)
    }));
  };

  const handleVariantChange = (index, field, value) => {
    setProductData((prev) => {
      const newVariants = [...prev.variants];
      newVariants[index] = { ...newVariants[index], [field]: value };
      return { ...prev, variants: newVariants };
    });
  };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length + imageFiles.length > 5) {
      toast.error("You can upload up to 5 images");
      return;
    }
    setImageFiles((prev) => [...prev, ...files]);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        setImagePreviews((prev) => [...prev, reader.result]);
      };
      reader.readAsDataURL(file);
    });
    if (errors.images) setErrors((prev) => ({ ...prev, images: "" }));
  };

  const removeImage = (index) => {
    setImageFiles((prev) => prev.filter((_, i) => i !== index));
    setImagePreviews((prev) => prev.filter((_, i) => i !== index));
    if (errors.images) setErrors((prev) => ({ ...prev, images: "" }));
  };

  const handleIsFeaturedChange = (e) => {
    setProductData((prev) => ({ ...prev, isFeatured: e.target.checked }));
  };

  const validateForm = () => {
    const newErrors = {};
    if (!productData.name.trim()) newErrors.name = "Name required";
    if (!productData.mainCategory) newErrors.mainCategory = "Category required";
    if (!productData.subCategory) newErrors.subCategory = "Subcategory required";
    if (!productData.originalPrice) newErrors.originalPrice = "Original price required";
    if (!productData.stock) newErrors.stock = "Stock required";
    if (imageFiles.length === 0) newErrors.images = "At least one image required";
    if (productData.discountPrice && Number(productData.discountPrice) >= Number(productData.originalPrice)) {
      newErrors.discountPrice = "Must be less than original";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    setLoading(true);
    const formData = new FormData();
    formData.append("name", productData.name);
    formData.append("description", productData.description);
    formData.append("mainCategory", productData.mainCategory);
    formData.append("subCategory", productData.subCategory);
    formData.append("subSubCategory", productData.subSubCategory);
    formData.append("brand", productData.brand);
    formData.append("originalPrice", productData.originalPrice);
    formData.append("discountPrice", productData.discountPrice || "");
    formData.append("stock", productData.stock);
    formData.append("isFeatured", productData.isFeatured);
    formData.append("vendorId", vendorInfo?._id || "");
    formData.append("attributes", JSON.stringify(productData.attributes));
    formData.append("variants", JSON.stringify(productData.variants));
    imageFiles.forEach((file) => formData.append("images", file));
    try {
      const result = await dispatch(createProduct(formData));
      if (result.type === "products/createProduct/fulfilled") {
        toast.success("Product created!");
        router.push("/vendor/dashboard");
      } else {
        toast.error(result.payload?.message || "Creation failed");
      }
    } catch {
      toast.error("Unexpected error");
    } finally {
      setLoading(false);
    }
  };

  const handleBrandLogoUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Logo must be < 2MB");
      return;
    }
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onloadend = () => setNewBrand((prev) => ({ ...prev, logo: reader.result }));
  };

  const handleCreateBrand = async () => {
    if (!newBrand.name.trim()) {
      toast.error("Brand name required");
      return;
    }
    setNewBrandLoading(true);
    try {
      const res = await dispatch(createBrand(newBrand)).unwrap();
      toast.success("Brand created");
      setProductData((prev) => ({ ...prev, brand: res.name }));
      setBrandModalOpen(false);
      setNewBrand({ name: "", description: "", logo: "" });
    } catch (err) {
      toast.error(err || "Failed to create brand");
    } finally {
      setNewBrandLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-1 sm:p-2 md:p-4 lg:p-6">
      {/* ── Header – responsive ── */}
      <div className="p-1.5 sm:p-2 md:p-3 lg:p-4 mb-1.5 sm:mb-2 md:mb-3 lg:mb-4 rounded-lg flex flex-col sm:flex-row justify-between items-start sm:items-center gap-1 sm:gap-2 md:gap-3 bg-white border border-gray-100 shadow-sm">
        <div className="flex items-center gap-1.5 sm:gap-2 md:gap-3">
          <div className="w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 lg:w-10 lg:h-10 rounded-lg bg-blue-50 flex items-center justify-center">
            <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4 md:w-5 md:h-5 lg:w-6 lg:h-6 text-blue-600" />
          </div>
          <h2 className="text-xs sm:text-sm md:text-lg lg:text-xl font-bold text-gray-900">Create Product</h2>
          <span className="px-1.5 sm:px-2 md:px-3 py-0 sm:py-0.5 text-[8px] sm:text-[10px] md:text-xs font-medium text-blue-700 bg-blue-100 rounded-full">New</span>
        </div>
        <p className="text-[8px] sm:text-xs md:text-sm text-gray-500">Fill in details</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-1.5 sm:space-y-2 md:space-y-3 lg:space-y-4">
        {/* ── Product Information ── */}
        <Card className="border-gray-100 shadow-sm rounded-lg">
          <CardContent className="p-2 sm:p-3 md:p-4 lg:p-5">
            <SectionHeader icon={Tag} title="Product Information" />
            <hr className="mb-1.5 sm:mb-2 md:mb-3 border-gray-100" />

            <div className="mb-1.5 sm:mb-2 md:mb-3">
              <Label htmlFor="name" className="text-[8px] sm:text-xs md:text-sm font-medium block mb-0.5 sm:mb-1">
                Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="name"
                name="name"
                value={productData.name}
                onChange={handleInputChange}
                required
                className={`h-7 sm:h-8 md:h-9 lg:h-10 text-[9px] sm:text-xs md:text-sm ${
                  errors.name ? "border-red-500" : ""
                }`}
              />
              {errors.name && <p className="text-[8px] sm:text-xs text-red-500 mt-0.5">{errors.name}</p>}
            </div>

            <div>
              <Label className="text-[8px] sm:text-xs md:text-sm font-medium block mb-0.5 sm:mb-1">Description</Label>
              <RichTextEditor as="text" value={productData.description} onChange={handleDescriptionChange} />
            </div>
          </CardContent>
        </Card>

        {/* ── Category & Brand ── */}
        <Card className="border-gray-100 shadow-sm rounded-lg">
          <CardContent className="p-2 sm:p-3 md:p-4 lg:p-5">
            <SectionHeader icon={ShoppingCart} title="Category & Brand" />
            <hr className="mb-1.5 sm:mb-2 md:mb-3 border-gray-100" />

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-1.5 sm:gap-2 md:gap-3 lg:gap-4">
              <div>
                <Label className="text-[8px] sm:text-xs md:text-sm font-medium block mb-0.5 sm:mb-1">
                  Main Category <span className="text-red-500">*</span>
                </Label>
                <Select
                  value={productData.mainCategory}
                  onValueChange={(val) => handleCategoryChange({ target: { value: val } })}
                >
                  <SelectTrigger
                    className={`h-7 sm:h-8 md:h-9 lg:h-10 text-[9px] sm:text-xs md:text-sm ${
                      errors.mainCategory ? "border-red-500" : ""
                    }`}
                  >
                    <SelectValue placeholder="Choose" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories?.map((cat) => (
                      <SelectItem key={cat.slug} value={cat.slug} className="text-[9px] sm:text-xs md:text-sm">
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.mainCategory && <p className="text-[8px] sm:text-xs text-red-500 mt-0.5">{errors.mainCategory}</p>}
              </div>

              <div>
                <Label className="text-[8px] sm:text-xs md:text-sm font-medium block mb-0.5 sm:mb-1">
                  Subcategory <span className="text-red-500">*</span>
                </Label>
                <Select
                  value={productData.subCategory}
                  onValueChange={(val) => handleInputChange({ target: { name: "subCategory", value: val } })}
                  disabled={!productData.mainCategory}
                >
                  <SelectTrigger
                    className={`h-7 sm:h-8 md:h-9 lg:h-10 text-[9px] sm:text-xs md:text-sm ${
                      errors.subCategory ? "border-red-500" : ""
                    }`}
                  >
                    <SelectValue placeholder="Choose" />
                  </SelectTrigger>
                  <SelectContent>
                    {subcategories.map((sub) => (
                      <SelectItem key={sub.slug} value={sub.slug} className="text-[9px] sm:text-xs md:text-sm">
                        {sub.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.subCategory && <p className="text-[8px] sm:text-xs text-red-500 mt-0.5">{errors.subCategory}</p>}
              </div>

              <div>
                <Label className="text-[8px] sm:text-xs md:text-sm font-medium block mb-0.5 sm:mb-1">Sub-Subcategory</Label>
                <Select
                  value={productData.subSubCategory}
                  onValueChange={(val) => handleInputChange({ target: { name: "subSubCategory", value: val } })}
                  disabled={!productData.subCategory}
                >
                  <SelectTrigger className="h-7 sm:h-8 md:h-9 lg:h-10 text-[9px] sm:text-xs md:text-sm">
                    <SelectValue placeholder="Choose" />
                  </SelectTrigger>
                  <SelectContent>
                    {subSubcategories.map((ssc) => (
                      <SelectItem key={ssc.slug} value={ssc.slug} className="text-[9px] sm:text-xs md:text-sm">
                        {ssc.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-[8px] sm:text-xs md:text-sm font-medium block mb-0.5 sm:mb-1">Brand (Optional)</Label>
                <div className="flex items-center gap-1 sm:gap-2">
                  <Input
                    list="brands-list"
                    name="brand"
                    value={productData.brand}
                    onChange={handleInputChange}
                    placeholder="Type or select"
                    className={`h-7 sm:h-8 md:h-9 lg:h-10 text-[9px] sm:text-xs md:text-sm flex-1 ${
                      errors.brand ? "border-red-500" : ""
                    }`}
                  />
                  <datalist id="brands-list">
                    {brands?.map((b) => <option key={b._id} value={b.name} />)}
                  </datalist>
                  <button
                    type="button"
                    title="Add New Brand"
                    onClick={() => setBrandModalOpen(true)}
                    className="h-7 w-7 sm:h-8 sm:w-8 md:h-9 md:w-9 lg:h-10 lg:w-10 border border-gray-200 rounded-md text-blue-600 hover:bg-blue-50 flex items-center justify-center shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4 md:w-5 md:h-5" />
                  </button>
                </div>
                {errors.brand && <p className="text-[8px] sm:text-xs text-red-500 mt-0.5">{errors.brand}</p>}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ── Price & Stock ── */}
        <Card className="border-gray-100 shadow-sm rounded-lg">
          <CardContent className="p-2 sm:p-3 md:p-4 lg:p-5">
            <SectionHeader icon={DollarSign} title="Pricing & Stock" />
            <hr className="mb-1.5 sm:mb-2 md:mb-3 border-gray-100" />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 sm:gap-2 md:gap-3 lg:gap-4">
              <div>
                <Label htmlFor="originalPrice" className="text-[8px] sm:text-xs md:text-sm font-medium block mb-0.5 sm:mb-1">
                  Original (₦) <span className="text-red-500">*</span>
                </Label>
                <div className="relative">
                  <span className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 text-gray-500 text-[8px] sm:text-xs md:text-sm">₦</span>
                  <Input
                    id="originalPrice"
                    name="originalPrice"
                    type="number"
                    value={productData.originalPrice}
                    onChange={handleInputChange}
                    required
                    className={`pl-5 sm:pl-7 md:pl-8 h-7 sm:h-8 md:h-9 lg:h-10 text-[9px] sm:text-xs md:text-sm ${
                      errors.originalPrice ? "border-red-500" : ""
                    }`}
                  />
                </div>
                {errors.originalPrice && <p className="text-[8px] sm:text-xs text-red-500 mt-0.5">{errors.originalPrice}</p>}
              </div>

              <div>
                <Label htmlFor="discountPrice" className="text-[8px] sm:text-xs md:text-sm font-medium block mb-0.5 sm:mb-1">
                  Discount (₦)
                </Label>
                <div className="relative">
                  <span className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 text-gray-500 text-[8px] sm:text-xs md:text-sm">₦</span>
                  <Input
                    id="discountPrice"
                    name="discountPrice"
                    type="number"
                    value={productData.discountPrice}
                    onChange={handleInputChange}
                    className={`pl-5 sm:pl-7 md:pl-8 h-7 sm:h-8 md:h-9 lg:h-10 text-[9px] sm:text-xs md:text-sm ${
                      errors.discountPrice ? "border-red-500" : ""
                    }`}
                  />
                </div>
                {errors.discountPrice && <p className="text-[8px] sm:text-xs text-red-500 mt-0.5">{errors.discountPrice}</p>}
              </div>

              <div>
                <Label htmlFor="stock" className="text-[8px] sm:text-xs md:text-sm font-medium block mb-0.5 sm:mb-1">
                  Stock <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="stock"
                  name="stock"
                  type="number"
                  value={productData.stock}
                  onChange={handleInputChange}
                  required
                  className={`h-7 sm:h-8 md:h-9 lg:h-10 text-[9px] sm:text-xs md:text-sm ${
                    errors.stock ? "border-red-500" : ""
                  }`}
                />
                {errors.stock && <p className="text-[8px] sm:text-xs text-red-500 mt-0.5">{errors.stock}</p>}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ── Attributes ── */}
        {categoryAttributes[productData.mainCategory]?.length > 0 && (
          <Card className="border-gray-100 shadow-sm rounded-lg">
            <CardContent className="p-2 sm:p-3 md:p-4 lg:p-5">
              <SectionHeader icon={Tag} title="Product Attributes" />
              <hr className="mb-1.5 sm:mb-2 md:mb-3 border-gray-100" />
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-1.5 sm:gap-2 md:gap-3 lg:gap-4">
                {categoryAttributes[productData.mainCategory].map((attr) => (
                  <div key={attr}>
                    <Label htmlFor={attr} className="text-[8px] sm:text-xs md:text-sm font-medium block mb-0.5 sm:mb-1">
                      {attr.charAt(0).toUpperCase() + attr.slice(1)}
                    </Label>
                    <Input
                      id={attr}
                      name={attr}
                      value={productData.attributes[attr] || ""}
                      onChange={handleAttributeChange}
                      className="h-7 sm:h-8 md:h-9 lg:h-10 text-[9px] sm:text-xs md:text-sm"
                    />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* ── Variants ── */}
        <Card className="border-gray-100 shadow-sm rounded-lg">
          <CardContent className="p-2 sm:p-3 md:p-4 lg:p-5">
            <div className="flex justify-between items-center mb-1.5 sm:mb-2 md:mb-3">
              <SectionHeader icon={Tag} title="Product Variants (Optional)" />
              <Button type="button" size="sm" variant="outline" onClick={addVariant} className="h-7 sm:h-8 text-[9px] sm:text-xs">
                + Add Variant
              </Button>
            </div>
            <hr className="mb-1.5 sm:mb-2 md:mb-3 border-gray-100" />
            
            {productData.variants.length === 0 ? (
              <p className="text-[9px] sm:text-xs text-gray-400">No variants added. The base price and stock will be used.</p>
            ) : (
              <div className="space-y-3">
                {productData.variants.map((variant, idx) => (
                  <div key={idx} className="grid grid-cols-6 sm:grid-cols-12 gap-2 items-end border p-2 rounded-lg bg-gray-50">
                    <div className="col-span-3 sm:col-span-2">
                      <Label className="text-[8px] sm:text-xs font-medium mb-1">Size</Label>
                      <Input 
                        placeholder="e.g. M, 42" 
                        value={variant.size} 
                        onChange={(e) => handleVariantChange(idx, 'size', e.target.value)} 
                        className="h-7 sm:h-8 text-[9px] sm:text-xs" 
                      />
                    </div>
                    <div className="col-span-3 sm:col-span-3">
                      <Label className="text-[8px] sm:text-xs font-medium mb-1">Color Name</Label>
                      <Input 
                        placeholder="e.g. Red" 
                        value={variant.color} 
                        onChange={(e) => handleVariantChange(idx, 'color', e.target.value)} 
                        className="h-7 sm:h-8 text-[9px] sm:text-xs" 
                      />
                    </div>
                    <div className="col-span-2 sm:col-span-2">
                      <Label className="text-[8px] sm:text-xs font-medium mb-1">Color Hex</Label>
                      <Input 
                        type="color" 
                        value={variant.colorHex} 
                        onChange={(e) => handleVariantChange(idx, 'colorHex', e.target.value)} 
                        className="h-7 sm:h-8 p-1 w-full" 
                      />
                    </div>
                    <div className="col-span-2 sm:col-span-2">
                      <Label className="text-[8px] sm:text-xs font-medium mb-1">Price (₦)</Label>
                      <Input 
                        type="number" 
                        placeholder="Base" 
                        value={variant.amount} 
                        onChange={(e) => handleVariantChange(idx, 'amount', e.target.value)} 
                        className="h-7 sm:h-8 text-[9px] sm:text-xs" 
                      />
                    </div>
                    <div className="col-span-1 sm:col-span-2">
                      <Label className="text-[8px] sm:text-xs font-medium mb-1">Stock</Label>
                      <Input 
                        type="number" 
                        value={variant.quantity} 
                        onChange={(e) => handleVariantChange(idx, 'quantity', e.target.value)} 
                        className="h-7 sm:h-8 text-[9px] sm:text-xs" 
                      />
                    </div>
                    <div className="col-span-1 sm:col-span-1 text-right">
                      <Button type="button" variant="destructive" size="icon" className="h-7 w-7 sm:h-8 sm:w-8 rounded-full" onClick={() => removeVariant(idx)}>
                        <Trash2 className="w-3 h-3 sm:w-4 sm:h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* ── Images ── */}
        <Card className="border-gray-100 shadow-sm rounded-lg">
          <CardContent className="p-2 sm:p-3 md:p-4 lg:p-5">
            <SectionHeader icon={ImageIcon} title="Product Images" />
            <hr className="mb-1.5 sm:mb-2 md:mb-3 border-gray-100" />

            <div
              className={`border-2 border-dashed rounded-lg p-2 sm:p-3 md:p-4 mb-1.5 sm:mb-2 md:mb-3 text-center ${
                errors.images ? "border-red-500 bg-red-50" : "border-gray-300 bg-gray-50"
              }`}
            >
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={handleImageChange}
                className="hidden"
                id="image-upload"
              />
              <label
                htmlFor="image-upload"
                className="cursor-pointer inline-flex items-center justify-center px-2 sm:px-3 md:px-4 py-1 sm:py-1.5 md:py-2 border border-gray-300 shadow-sm text-[8px] sm:text-xs md:text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
              >
                <Upload className="w-3 h-3 sm:w-4 sm:h-4 md:w-5 md:h-5 mr-1 sm:mr-2" />
                Upload Images
              </label>
              {errors.images && <p className="text-[8px] sm:text-xs text-red-500 mt-1">{errors.images}</p>}
              <p className="text-[7px] sm:text-[10px] md:text-xs text-gray-400 mt-0.5">Max 5 images (JPEG, PNG, WEBP)</p>
            </div>

            {imagePreviews.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-1.5 sm:gap-2 md:gap-3">
                {imagePreviews.map((src, idx) => (
                  <div key={idx} className="relative aspect-square">
                    <NextImage
                      src={src}
                      alt={`Preview ${idx}`}
                      fill
                      className="object-cover rounded"
                      unoptimized
                    />
                    <Button
                      type="button"
                      variant="destructive"
                      size="icon"
                      className="absolute -top-1 -right-1 h-4 w-4 sm:h-5 sm:w-5 md:h-6 md:w-6 rounded-full"
                      onClick={() => removeImage(idx)}
                    >
                      <Trash2 className="w-2.5 h-2.5 sm:w-3 sm:h-3 md:w-4 md:h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* ── Featured Product Switch ── */}
        <Card className="border-gray-100 shadow-sm rounded-lg">
          <CardContent className="p-2 sm:p-3 md:p-4 lg:p-5">
            <SectionHeader icon={Star} title="Featured" />
            <hr className="mb-1.5 sm:mb-2 md:mb-3 border-gray-100" />
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="isFeatured" className="text-[9px] sm:text-xs md:text-sm font-medium">
                  Feature this product
                </Label>
                <p className="text-[7px] sm:text-[10px] md:text-xs text-gray-400">
                  Appears prominently in your store
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  id="isFeatured"
                  className="sr-only peer"
                  checked={productData.isFeatured}
                  onChange={handleIsFeaturedChange}
                />
                <div className="w-8 h-4 sm:w-10 sm:h-5 md:w-11 md:h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-4 sm:peer-checked:after:translate-x-5 md:peer-checked:after:translate-x-5 peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] sm:after:top-[2px] sm:after:left-[2px] md:after:top-[2px] md:after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-3 after:w-3 sm:after:h-4 sm:after:w-4 md:after:h-5 md:after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>
          </CardContent>
        </Card>

        {/* ── Submit Button ── */}
        <div className="flex justify-center pb-2">
          <Button
            type="submit"
            size="default"
            disabled={loading}
            className="w-full sm:w-auto h-7 sm:h-8 md:h-9 lg:h-10 text-[9px] sm:text-xs md:text-sm px-3 sm:px-4 md:px-5 lg:px-6"
          >
            {loading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 md:w-5 md:h-5 mr-1 sm:mr-2 animate-spin" />
                Creating...
              </>
            ) : (
              <>
                <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4 md:w-5 md:h-5 mr-1 sm:mr-2" />
                Create Product
              </>
            )}
          </Button>
        </div>
      </form>

      {/* ── Create Brand Modal ── */}
      <Dialog open={brandModalOpen} onOpenChange={setBrandModalOpen}>
        <DialogContent className="max-w-sm sm:max-w-md p-2 sm:p-3 md:p-4">
          <DialogHeader>
            <DialogTitle className="text-sm sm:text-base md:text-lg font-semibold">Add New Brand</DialogTitle>
          </DialogHeader>
          <div className="grid gap-2 sm:gap-3 py-2">
            <div>
              <Label htmlFor="brandName" className="text-[8px] sm:text-xs md:text-sm font-medium block mb-0.5">
                Brand Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="brandName"
                required
                value={newBrand.name}
                onChange={(e) => setNewBrand((prev) => ({ ...prev, name: e.target.value }))}
                className="h-7 sm:h-8 md:h-9 text-[9px] sm:text-xs md:text-sm"
              />
            </div>
            <div>
              <Label htmlFor="brandDesc" className="text-[8px] sm:text-xs md:text-sm font-medium block mb-0.5">
                Description (Optional)
              </Label>
              <Textarea
                id="brandDesc"
                rows={2}
                value={newBrand.description}
                onChange={(e) => setNewBrand((prev) => ({ ...prev, description: e.target.value }))}
                className="text-[9px] sm:text-xs md:text-sm resize-none"
              />
            </div>
            <div>
              <Label className="text-[8px] sm:text-xs md:text-sm font-medium block mb-0.5">
                Brand Logo (Optional)
              </Label>
              <div className="flex items-center gap-2 sm:gap-3">
                <Button variant="outline" className="relative h-6 sm:h-7 md:h-8 text-[8px] sm:text-xs md:text-sm px-2 sm:px-3">
                  <Upload className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                  Upload
                  <input
                    type="file"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    accept="image/*"
                    onChange={handleBrandLogoUpload}
                  />
                </Button>
                {newBrand.logo && (
                  <div className="relative w-10 h-10 sm:w-12 sm:h-12 md:w-16 md:h-16 border border-gray-200 rounded-md overflow-hidden">
                    <NextImage src={newBrand.logo} alt="Preview" fill className="object-contain" unoptimized />
                  </div>
                )}
              </div>
            </div>
          </div>
          <DialogFooter className="gap-1 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setBrandModalOpen(false)}
              disabled={newBrandLoading}
              className="h-6 sm:h-7 md:h-8 text-[8px] sm:text-xs md:text-sm px-2 sm:px-3"
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleCreateBrand}
              disabled={newBrandLoading || !newBrand.name.trim()}
              className="h-6 sm:h-7 md:h-8 text-[8px] sm:text-xs md:text-sm px-2 sm:px-3"
            >
              {newBrandLoading ? "Creating..." : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CreateProduct;