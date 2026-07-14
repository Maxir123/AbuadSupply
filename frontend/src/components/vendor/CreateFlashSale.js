// Third-party library imports
import "quill/dist/quill.snow.css";
import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useRouter } from "next/router";
import { toast } from "react-toastify";
import Image from "next/image";

// Shadcn UI Imports
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";

import {
  Plus,
  Trash2,
  Upload,
  Tag,
  ShoppingCart,
  DollarSign,
  Calendar,
  Image as ImageIcon,
  Star,
  Loader2,
  ArrowLeft
} from "lucide-react";

// Local imports
import { createSale } from "@/redux/slices/saleSlice";
import { fetchCategories } from "@/redux/slices/categorySlice";
import { fetchAllBrands } from "@/redux/slices/brandSlice";
import RichTextEditor from "../common/RichTextEditor";
import Link from "next/link";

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

// Helper: Section header with icon
const SectionHeader = ({ icon: Icon, title }) => (
  <div className="flex items-center gap-1.5 mb-2.5">
    <Icon className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-600" />
    <h3 className="text-sm sm:text-base font-bold text-slate-800 tracking-tight">
      {title}
    </h3>
  </div>
);

const CreateFlashSale = () => {
  const dispatch = useDispatch();
  const router = useRouter();
  const { vendorInfo } = useSelector((state) => state.vendors);
  const { categories } = useSelector((state) => state.categories);
  const { brands } = useSelector((state) => state.brands);

  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(false);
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
    startDate: "",
    endDate: "",
    isFeatured: false,
    attributes: {},
  });

  const [subcategories, setSubcategories] = useState([]);
  const [subSubcategories, setSubSubcategories] = useState([]);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    dispatch(fetchCategories());
    dispatch(fetchAllBrands());
  }, [dispatch]);

  useEffect(() => {
    if (!productData.mainCategory) return;
    const main = categories.find((c) => c.slug === productData.mainCategory);
    setSubcategories(main?.subcategories || []);
    setProductData((prev) => ({
      ...prev,
      subCategory: "",
      subSubCategory: "",
      attributes: {},
    }));
  }, [productData.mainCategory, categories]);

  useEffect(() => {
    if (productData.subCategory) {
      const subCategoryObj = subcategories.find(
        (subcat) => subcat.slug === productData.subCategory
      );
      setSubSubcategories(subCategoryObj?.subsubcategories || []);
    } else {
      setSubSubcategories([]);
    }
  }, [productData.subCategory, subcategories]);

  const handleCategoryChange = (value) => {
    setProductData({
      ...productData,
      mainCategory: value,
      subCategory: "",
      subSubCategory: "",
      attributes: {},
    });
    setErrors((prev) => ({ ...prev, mainCategory: "" }));
  };

  const handleDescriptionChange = (text) => {
    setProductData((prev) => ({ ...prev, description: text }));
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setProductData({ ...productData, [name]: value });
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleAttributeChange = (e) => {
    const { name, value } = e.target;
    setProductData({
      ...productData,
      attributes: { ...productData.attributes, [name]: value },
    });
  };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (reader.readyState === 2) {
          setImages((old) => [...old, reader.result]);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (index) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleIsFeaturedChange = (checked) => {
    setProductData({ ...productData, isFeatured: checked });
  };

  const validateForm = () => {
    const newErrors = {};
    if (!productData.name.trim()) newErrors.name = "Required";
    if (!productData.mainCategory) newErrors.mainCategory = "Required";
    if (!productData.subCategory) newErrors.subCategory = "Required";
    if (!productData.originalPrice) newErrors.originalPrice = "Required";
    if (!productData.stock) newErrors.stock = "Required";
    if (!productData.startDate) newErrors.startDate = "Required";
    if (!productData.endDate) newErrors.endDate = "Required";
    if (images.length === 0) newErrors.images = "Image required";
    if (productData.discountPrice && Number(productData.discountPrice) >= Number(productData.originalPrice)) {
      newErrors.discountPrice = "Must be < original price";
    }
    if (new Date(productData.startDate) >= new Date(productData.endDate)) {
      newErrors.dates = "End date must be after start date";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) {
      toast.error("Please fill all required fields correctly.");
      return;
    }

    setLoading(true);
    const newForm = new FormData();
    Object.keys(productData).forEach((key) => {
      if (key !== "attributes") {
        newForm.append(key, productData[key]);
      }
    });
    newForm.append("vendorId", vendorInfo._id);

    Object.keys(productData.attributes).forEach((key) => {
      newForm.append(`attributes[${key}]`, productData.attributes[key]);
    });

    images.forEach((url) => {
      newForm.append("images", url);
    });

    try {
      const result = await dispatch(createSale(newForm));
      if (result.type === "sales/createSale/fulfilled") {
        toast.success("Sale created successfully!");
        router.push("/vendor/dashboard");
      } else {
        toast.error("Sale creation failed.");
      }
    } catch (error) {
      console.error("Sale creation error:", error);
      toast.error("An error occurred while creating the sale.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-2.5 sm:p-6 md:p-8 bg-slate-50 min-h-screen">
      <div className="max-w-4xl mx-auto">
        
        {/* Navigation & Header */}
        <div className="mb-4">
          <Link
            href="/vendor/dashboard"
            className="inline-flex items-center text-xs sm:text-sm font-semibold text-slate-500 hover:text-indigo-600 transition-colors mb-3 group"
          >
            <ArrowLeft className="w-3.5 h-3.5 mr-1 group-hover:-translate-x-1 transition-transform" />
            <span>Back to Dashboard</span>
          </Link>
          
          <Card className="border-slate-200 shadow-sm rounded-xl">
            <CardContent className="p-3.5 sm:p-5 flex justify-between items-center gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-indigo-100 flex items-center justify-center shrink-0">
                  <Plus className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-600" />
                </div>
                <div>
                  <h1 className="text-base sm:text-xl font-black text-slate-900 leading-tight">
                    Create Flash Sale
                  </h1>
                  <p className="text-[10px] sm:text-xs text-slate-500 mt-0.5">
                    Launch a new promotional product
                  </p>
                </div>
              </div>
              <Badge className="bg-indigo-600 hover:bg-indigo-700 text-[10px] sm:text-xs py-0">New</Badge>
            </CardContent>
          </Card>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
          
          {/* Product Information Section */}
          <Card className="border-slate-200 shadow-sm rounded-xl">
            <CardContent className="p-3.5 sm:p-5">
              <SectionHeader icon={Tag} title="Product Information" />
              <Separator className="mb-3 sm:mb-4 bg-slate-100" />

              <div className="space-y-3 sm:space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="name" className="text-xs sm:text-sm font-semibold text-slate-700">
                    Product Name <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="name"
                    name="name"
                    value={productData.name}
                    onChange={handleInputChange}
                    placeholder="Enter product name"
                    className={`h-9 sm:h-10 text-xs sm:text-sm bg-white ${errors.name ? "border-red-500 focus-visible:ring-red-500" : "border-slate-200"}`}
                  />
                  {errors.name && <p className="text-[10px] text-red-500">{errors.name}</p>}
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs sm:text-sm font-semibold text-slate-700">Description</Label>
                  <div className="bg-white rounded-md">
                    <RichTextEditor
                      as="text"
                      value={productData.description}
                      onChange={handleDescriptionChange}
                      className="w-full border border-slate-200 rounded-md focus-within:ring-2 focus-within:ring-indigo-500 min-h-[120px] text-xs sm:text-sm"
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Category & Brand Section */}
          <Card className="border-slate-200 shadow-sm rounded-xl">
            <CardContent className="p-3.5 sm:p-5">
              <SectionHeader icon={ShoppingCart} title="Category & Brand" />
              <Separator className="mb-3 sm:mb-4 bg-slate-100" />

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs sm:text-sm font-semibold text-slate-700">Main Category <span className="text-red-500">*</span></Label>
                  <Select value={productData.mainCategory} onValueChange={handleCategoryChange}>
                    <SelectTrigger className={`h-9 sm:h-10 text-xs sm:text-sm bg-white ${errors.mainCategory ? "border-red-500" : "border-slate-200"}`}>
                      <SelectValue placeholder="Select" />
                    </SelectTrigger>
                    <SelectContent className="max-h-60">
                      {categories.map((category) => (
                        <SelectItem key={category.slug} value={category.slug} className="text-xs sm:text-sm">
                          {category.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.mainCategory && <p className="text-[10px] text-red-500">{errors.mainCategory}</p>}
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs sm:text-sm font-semibold text-slate-700">Subcategory <span className="text-red-500">*</span></Label>
                  <Select 
                    value={productData.subCategory} 
                    onValueChange={(value) => setProductData({ ...productData, subCategory: value })}
                    disabled={!productData.mainCategory}
                  >
                    <SelectTrigger className={`h-9 sm:h-10 text-xs sm:text-sm bg-white ${errors.subCategory ? "border-red-500" : "border-slate-200"}`}>
                      <SelectValue placeholder="Select" />
                    </SelectTrigger>
                    <SelectContent className="max-h-60">
                      {subcategories.map((sub) => (
                        <SelectItem key={sub.slug} value={sub.slug} className="text-xs sm:text-sm">
                          {sub.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.subCategory && <p className="text-[10px] text-red-500">{errors.subCategory}</p>}
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs sm:text-sm font-semibold text-slate-700">Sub-Subcategory</Label>
                  <Select 
                    value={productData.subSubCategory} 
                    onValueChange={(value) => setProductData({ ...productData, subSubCategory: value })}
                    disabled={!productData.subCategory}
                  >
                    <SelectTrigger className="h-9 sm:h-10 text-xs sm:text-sm bg-white border-slate-200">
                      <SelectValue placeholder="Optional" />
                    </SelectTrigger>
                    <SelectContent className="max-h-60">
                      {subSubcategories.map((subSub) => (
                        <SelectItem key={subSub.slug} value={subSub.slug} className="text-xs sm:text-sm">
                          {subSub.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs sm:text-sm font-semibold text-slate-700">Brand <span className="text-red-500">*</span></Label>
                  <Select 
                    value={productData.brand} 
                    onValueChange={(value) => setProductData({ ...productData, brand: value })}
                  >
                    <SelectTrigger className={`h-9 sm:h-10 text-xs sm:text-sm bg-white ${errors.brand ? "border-red-500" : "border-slate-200"}`}>
                      <SelectValue placeholder="Select" />
                    </SelectTrigger>
                    <SelectContent className="max-h-60">
                      {brands?.map((brand) => (
                        <SelectItem key={brand.name} value={brand.name} className="text-xs sm:text-sm">
                          {brand.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.brand && <p className="text-[10px] text-red-500">{errors.brand}</p>}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Price & Stock Section */}
          <Card className="border-slate-200 shadow-sm rounded-xl">
            <CardContent className="p-3.5 sm:p-5">
              <SectionHeader icon={DollarSign} title="Pricing & Stock" />
              <Separator className="mb-3 sm:mb-4 bg-slate-100" />

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
                <div className="space-y-1.5 col-span-1">
                  <Label htmlFor="originalPrice" className="text-xs sm:text-sm font-semibold text-slate-700">Orig. Price <span className="text-red-500">*</span></Label>
                  <div className="relative">
                    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500 text-xs sm:text-sm font-medium">₦</span>
                    <Input
                      id="originalPrice"
                      name="originalPrice"
                      type="number"
                      value={productData.originalPrice}
                      onChange={handleInputChange}
                      className={`h-9 sm:h-10 pl-6 sm:pl-7 text-xs sm:text-sm bg-white ${errors.originalPrice ? "border-red-500 focus-visible:ring-red-500" : "border-slate-200"}`}
                      placeholder="0.00"
                    />
                  </div>
                  {errors.originalPrice && <p className="text-[10px] text-red-500">{errors.originalPrice}</p>}
                </div>

                <div className="space-y-1.5 col-span-1">
                  <Label htmlFor="discountPrice" className="text-xs sm:text-sm font-semibold text-slate-700">Discount Price</Label>
                  <div className="relative">
                    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500 text-xs sm:text-sm font-medium">₦</span>
                    <Input
                      id="discountPrice"
                      name="discountPrice"
                      type="number"
                      value={productData.discountPrice}
                      onChange={handleInputChange}
                      className={`h-9 sm:h-10 pl-6 sm:pl-7 text-xs sm:text-sm bg-white ${errors.discountPrice ? "border-red-500 focus-visible:ring-red-500" : "border-slate-200"}`}
                      placeholder="0.00"
                    />
                  </div>
                  {errors.discountPrice && <p className="text-[10px] text-red-500">{errors.discountPrice}</p>}
                </div>

                <div className="space-y-1.5 col-span-2 sm:col-span-1">
                  <Label htmlFor="stock" className="text-xs sm:text-sm font-semibold text-slate-700">Stock Qty <span className="text-red-500">*</span></Label>
                  <Input
                    id="stock"
                    name="stock"
                    type="number"
                    value={productData.stock}
                    onChange={handleInputChange}
                    className={`h-9 sm:h-10 text-xs sm:text-sm bg-white ${errors.stock ? "border-red-500 focus-visible:ring-red-500" : "border-slate-200"}`}
                    placeholder="0"
                  />
                  {errors.stock && <p className="text-[10px] text-red-500">{errors.stock}</p>}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Sale Dates Section */}
          <Card className="border-slate-200 shadow-sm rounded-xl">
            <CardContent className="p-3.5 sm:p-5">
              <SectionHeader icon={Calendar} title="Sale Period" />
              <Separator className="mb-3 sm:mb-4 bg-slate-100" />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="startDate" className="text-xs sm:text-sm font-semibold text-slate-700">Start Date <span className="text-red-500">*</span></Label>
                  <Input
                    id="startDate"
                    type="datetime-local"
                    name="startDate"
                    value={productData.startDate}
                    onChange={handleInputChange}
                    className={`h-9 sm:h-10 text-xs sm:text-sm bg-white ${errors.startDate ? "border-red-500 focus-visible:ring-red-500" : "border-slate-200"}`}
                  />
                  {errors.startDate && <p className="text-[10px] text-red-500">{errors.startDate}</p>}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="endDate" className="text-xs sm:text-sm font-semibold text-slate-700">End Date <span className="text-red-500">*</span></Label>
                  <Input
                    id="endDate"
                    type="datetime-local"
                    name="endDate"
                    value={productData.endDate}
                    onChange={handleInputChange}
                    className={`h-9 sm:h-10 text-xs sm:text-sm bg-white ${errors.endDate ? "border-red-500 focus-visible:ring-red-500" : "border-slate-200"}`}
                  />
                  {errors.endDate && <p className="text-[10px] text-red-500">{errors.endDate}</p>}
                </div>

                {errors.dates && (
                  <div className="col-span-1 sm:col-span-2">
                    <Alert variant="destructive" className="py-2 px-3">
                      <AlertDescription className="text-[11px] sm:text-xs font-semibold">{errors.dates}</AlertDescription>
                    </Alert>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Attributes Section */}
          {categoryAttributes[productData.mainCategory]?.length > 0 && (
            <Card className="border-slate-200 shadow-sm rounded-xl">
              <CardContent className="p-3.5 sm:p-5">
                <SectionHeader icon={Tag} title="Product Attributes" />
                <Separator className="mb-3 sm:mb-4 bg-slate-100" />
                
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
                  {categoryAttributes[productData.mainCategory].map((attr) => (
                    <div key={attr} className="space-y-1.5">
                      <Label htmlFor={attr} className="text-[11px] sm:text-xs font-semibold text-slate-700 truncate block">
                        {attr.charAt(0).toUpperCase() + attr.slice(1)}
                      </Label>
                      <Input
                        id={attr}
                        name={attr}
                        value={productData.attributes[attr] || ""}
                        onChange={handleAttributeChange}
                        placeholder={`Enter ${attr}`}
                        className="h-8 sm:h-9 text-xs bg-white border-slate-200"
                      />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Images Section */}
          <Card className="border-slate-200 shadow-sm rounded-xl">
            <CardContent className="p-3.5 sm:p-5">
              <SectionHeader icon={ImageIcon} title="Product Images" />
              <Separator className="mb-3 sm:mb-4 bg-slate-100" />

              <div
                className={`border-2 border-dashed rounded-xl p-4 sm:p-6 mb-3 sm:mb-4 text-center transition-colors bg-slate-50 ${
                  errors.images ? "border-red-400 bg-red-50" : "border-slate-300 hover:border-indigo-400 hover:bg-indigo-50/30"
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
                <label htmlFor="image-upload" className="cursor-pointer flex flex-col items-center">
                  <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-2xs border border-slate-200 mb-2">
                    <Upload className="w-4 h-4 text-indigo-600" />
                  </div>
                  <span className="text-xs sm:text-sm font-bold text-indigo-600 hover:text-indigo-700">Click to Upload Images</span>
                  <p className="text-[10px] sm:text-xs text-slate-500 mt-1">JPEG, PNG, WEBP allowed</p>
                </label>
                {errors.images && <p className="text-[10px] text-red-500 mt-2 font-medium">{errors.images}</p>}
              </div>

              {images.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2 sm:gap-3">
                  {images.map((img, idx) => (
                    <div key={idx} className="relative aspect-square group border border-slate-200 rounded-lg bg-white p-1">
                      <Image
                        src={img}
                        alt={`Preview ${idx}`}
                        fill
                        className="object-contain rounded-md"
                        unoptimized
                      />
                      <button
                        type="button"
                        onClick={() => removeImage(idx)}
                        className="absolute -top-1.5 -right-1.5 bg-white rounded-full p-1 shadow-md border border-slate-200 text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors cursor-pointer z-10"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Featured Product Switch */}
          <Card className="border-slate-200 shadow-sm rounded-xl">
            <CardContent className="p-3.5 sm:p-4 flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-1.5">
                  <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                  <Label htmlFor="isFeatured" className="text-sm font-bold text-slate-800 cursor-pointer">
                    Feature this product
                  </Label>
                </div>
                <p className="text-[10px] sm:text-xs text-slate-500 mt-0.5 ml-5.5">
                  Highlights this item prominently in your store
                </p>
              </div>
              <Switch
                id="isFeatured"
                checked={productData.isFeatured}
                onCheckedChange={handleIsFeaturedChange}
                className="data-[state=checked]:bg-indigo-600"
              />
            </CardContent>
          </Card>

          {/* Submit Button */}
          <div className="pt-2 pb-6">
            <Button
              type="submit"
              size="lg"
              disabled={loading}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white shadow-md rounded-xl h-11 sm:h-12 text-sm sm:text-base font-bold transition-all active:scale-[0.98]"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 sm:h-5 sm:w-5 animate-spin" />
                  <span>Creating Sale...</span>
                </>
              ) : (
                <>
                  <Plus className="mr-1.5 h-4 w-4 sm:h-5 sm:w-5" />
                  <span>Create Flash Sale</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateFlashSale;