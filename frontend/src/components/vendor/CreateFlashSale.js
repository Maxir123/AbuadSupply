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
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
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
} from "lucide-react";

// Local imports
import { createSale } from "@/redux/slices/saleSlice";
import { fetchCategories } from "@/redux/slices/categorySlice";
import { fetchAllBrands } from "@/redux/slices/brandSlice";
import RichTextEditor from "../common/RichTextEditor";
import { nairaToKobo } from "@/utils/format";

// (Category-specific attributes removed in favor of dynamic specifications array)

const SectionHeader = ({ icon: Icon, title }) => (
  <div className="flex items-center gap-2 mb-3">
    <Icon className="w-5 h-5 text-blue-600" />
    <h3 className="text-sm md:text-base font-bold text-gray-800">{title}</h3>
  </div>
);

const CreateFlashSale = () => {
  const dispatch = useDispatch();
  const router = useRouter();
  const { vendorInfo } = useSelector((state) => state.vendors);
  const { categories } = useSelector((state) => state.categories);
  const { brands } = useSelector((state) => state.brands);

  const [imageFiles, setImageFiles] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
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
    specifications: [],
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
    });
    setErrors((prev) => ({ ...prev, mainCategory: "" }));
  };

  const handleDescriptionChange = (text) => {
    setProductData((prev) => ({ ...prev, description: text }));
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setProductData({
      ...productData,
      [name]: value,
    });
  };

  const handleAddSpecification = () => {
    setProductData((prev) => ({
      ...prev,
      specifications: [...prev.specifications, { name: "", value: "", group: "" }]
    }));
  };

  const handleSpecificationChange = (index, field, value) => {
    const newSpecs = [...productData.specifications];
    newSpecs[index][field] = value;
    setProductData((prev) => ({ ...prev, specifications: newSpecs }));
  };

  const handleRemoveSpecification = (index) => {
    const newSpecs = productData.specifications.filter((_, i) => i !== index);
    setProductData((prev) => ({ ...prev, specifications: newSpecs }));
  };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length + imageFiles.length > 10) {
      toast.error("You can upload up to 10 images");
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
    if (imageFiles.length === 0) newErrors.images = "Image required";
    if (productData.discountPrice && Number(productData.discountPrice) >= Number(productData.originalPrice)) {
      newErrors.discountPrice = "Must be less than original price";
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

    // Append all scalar fields
    newForm.append("name", productData.name);
    newForm.append("description", productData.description);
    newForm.append("mainCategory", productData.mainCategory);
    newForm.append("subCategory", productData.subCategory);
    newForm.append("subSubCategory", productData.subSubCategory || "");
    newForm.append("brand", productData.brand || "");
    newForm.append("originalPrice", String(nairaToKobo(productData.originalPrice)));
    newForm.append("discountPrice", productData.discountPrice ? String(nairaToKobo(productData.discountPrice)) : "");
    newForm.append("stock", productData.stock);
    newForm.append("startDate", productData.startDate);
    newForm.append("endDate", productData.endDate);
    newForm.append("isFeatured", productData.isFeatured);
    newForm.append("vendorId", vendorInfo._id);

    // Append specifications as JSON string
    newForm.append("specifications", JSON.stringify(productData.specifications));

    // Append actual file objects (not base64)
    imageFiles.forEach((file) => newForm.append("images", file));

    try {
      const result = await dispatch(createSale(newForm));
      if (result.type === "sales/createSale/fulfilled") {
        toast.success("Sale created successfully!");
        router.push("/vendor/sales");
      } else {
        toast.error(result.payload || "Sale creation failed.");
      }
    } catch (error) {
      console.error("Sale creation error:", error);
      toast.error("An error occurred while creating the sale.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full">
      <div className="p-4 md:p-6 mb-6 rounded-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white border border-gray-200 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
            <Plus className="w-6 h-6 text-blue-600" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg md:text-xl font-bold text-gray-900">Create Flash Sale</h2>
              <span className="px-2 py-0.5 text-sm md:text-xs font-semibold text-blue-700 bg-blue-100 rounded-full">New</span>
            </div>
            <p className="text-sm md:text-xs md:text-sm text-gray-500 mt-0.5">Launch a promotional product</p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card className="border-gray-200 shadow-sm rounded-xl overflow-hidden">
          <CardContent className="p-4 sm:p-6">
            <SectionHeader icon={Tag} title="Product Information" />
            <hr className="mb-4 border-gray-100" />

            <div className="space-y-4">
              <div>
                <Label htmlFor="name" className="text-sm font-medium block mb-1.5 text-gray-700">
                  Product Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="name"
                  name="name"
                  value={productData.name}
                  onChange={handleInputChange}
                  placeholder="Enter product name"
                  className={`h-10 text-base ${errors.name ? "border-red-500" : ""}`}
                />
                {errors.name && <p className="text-sm md:text-xs text-red-500 mt-1">{errors.name}</p>}
              </div>

              <div>
                <Label className="text-gray-700 text-xs sm:text-sm font-semibold mb-1 sm:mb-1.5 block">
                  Product Description (Marketing Copy Only)
                </Label>
                <div className="flex items-start gap-1.5 bg-blue-50 border border-blue-100 rounded-md px-2 py-1 mb-1.5 text-[11px] sm:text-xs text-blue-700 leading-snug">
                  <span aria-hidden="true">💡</span>
                 <span><strong>Tip:</strong> Skip long spec lists here — add those (RAM, Processor, Display, etc.) in <strong>Specifications</strong> below. Use this box to sell the product&apos;s features.</span>
                </div>
                <div className={`prose max-w-none [&_.ql-container]:min-h-[110px] [&_.ql-editor]:min-h-[110px] [&_.ql-editor]:max-h-[260px] [&_.ql-editor]:overflow-y-auto [&_.ql-editor]:text-sm sm:[&_.ql-editor]:text-base ${errors.description ? "border-red-500 rounded-md" : ""}`}>
                  <RichTextEditor
                    value={productData.description}
                    onChange={handleDescriptionChange}
                    placeholder="Write a compelling description..."
                  />
                </div>
                {errors.description && <p className="text-red-500 text-xs mt-1">{errors.description}</p>}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-gray-200 shadow-sm rounded-xl overflow-hidden">
          <CardContent className="p-4 sm:p-6">
            <SectionHeader icon={ShoppingCart} title="Category & Brand" />
            <hr className="mb-4 border-gray-100" />

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <Label className="text-sm font-medium block mb-1.5 text-gray-700">
                  Main Category <span className="text-red-500">*</span>
                </Label>
                <Select value={productData.mainCategory} onValueChange={handleCategoryChange}>
                  <SelectTrigger className={`h-10 text-base ${errors.mainCategory ? "border-red-500" : ""}`}>
                    <SelectValue placeholder="Select" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat.slug} value={cat.slug} className="text-base">
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.mainCategory && <p className="text-sm md:text-xs text-red-500 mt-1">{errors.mainCategory}</p>}
              </div>

              <div>
                <Label className="text-sm font-medium block mb-1.5 text-gray-700">
                  Subcategory <span className="text-red-500">*</span>
                </Label>
                <Select
                  value={productData.subCategory}
                  onValueChange={(value) => setProductData({ ...productData, subCategory: value })}
                  disabled={!productData.mainCategory}
                >
                  <SelectTrigger className={`h-10 text-base ${errors.subCategory ? "border-red-500" : ""}`}>
                    <SelectValue placeholder="Select" />
                  </SelectTrigger>
                  <SelectContent>
                    {subcategories.map((sub) => (
                      <SelectItem key={sub.slug} value={sub.slug} className="text-base">
                        {sub.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.subCategory && <p className="text-sm md:text-xs text-red-500 mt-1">{errors.subCategory}</p>}
              </div>

              <div>
                <Label className="text-sm font-medium block mb-1.5 text-gray-700">Sub-Subcategory</Label>
                <Select
                  value={productData.subSubCategory}
                  onValueChange={(value) => setProductData({ ...productData, subSubCategory: value })}
                  disabled={!productData.subCategory}
                >
                  <SelectTrigger className="h-10 text-base">
                    <SelectValue placeholder="Optional" />
                  </SelectTrigger>
                  <SelectContent>
                    {subSubcategories.map((subSub) => (
                      <SelectItem key={subSub.slug} value={subSub.slug} className="text-base">
                        {subSub.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-sm font-medium block mb-1.5 text-gray-700">Brand (Optional)</Label>
                <div className="flex items-center gap-2">
                  <Input
                    list="brands-list-sale"
                    name="brand"
                    value={productData.brand}
                    onChange={handleInputChange}
                    placeholder="Type or select"
                    className={`h-10 text-base flex-1 ${errors.brand ? "border-red-500" : ""}`}
                  />
                  <datalist id="brands-list-sale">
                    {brands?.map((b) => <option key={b._id || b.name} value={b.name} />)}
                  </datalist>
                </div>
                {errors.brand && <p className="text-sm md:text-xs text-red-500 mt-1">{errors.brand}</p>}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-gray-200 shadow-sm rounded-xl overflow-hidden">
          <CardContent className="p-4 sm:p-6">
            <SectionHeader icon={DollarSign} title="Pricing & Stock" />
            <hr className="mb-4 border-gray-100" />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="originalPrice" className="text-sm font-medium block mb-1.5 text-gray-700">
                  Original Price <span className="text-red-500">*</span>
                </Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm font-medium">₦</span>
                  <Input
                    id="originalPrice"
                    name="originalPrice"
                    type="number"
                    value={productData.originalPrice}
                    onChange={handleInputChange}
                    className={`pl-8 h-10 text-base ${errors.originalPrice ? "border-red-500" : ""}`}
                  />
                </div>
                {errors.originalPrice && <p className="text-sm md:text-xs text-red-500 mt-1">{errors.originalPrice}</p>}
              </div>

              <div>
                <Label htmlFor="discountPrice" className="text-sm font-medium block mb-1.5 text-gray-700">
                  Discount Price
                </Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm font-medium">₦</span>
                  <Input
                    id="discountPrice"
                    name="discountPrice"
                    type="number"
                    value={productData.discountPrice}
                    onChange={handleInputChange}
                    className={`pl-8 h-10 text-base ${errors.discountPrice ? "border-red-500" : ""}`}
                  />
                </div>
                {errors.discountPrice && <p className="text-sm md:text-xs text-red-500 mt-1">{errors.discountPrice}</p>}
              </div>

              <div>
                <Label htmlFor="stock" className="text-sm font-medium block mb-1.5 text-gray-700">
                  Stock Quantity <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="stock"
                  name="stock"
                  type="number"
                  value={productData.stock}
                  onChange={handleInputChange}
                  className={`h-10 text-base ${errors.stock ? "border-red-500" : ""}`}
                />
                {errors.stock && <p className="text-sm md:text-xs text-red-500 mt-1">{errors.stock}</p>}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-gray-200 shadow-sm rounded-xl overflow-hidden">
          <CardContent className="p-4 sm:p-6">
            <SectionHeader icon={Calendar} title="Sale Period" />
            <hr className="mb-4 border-gray-100" />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="startDate" className="text-sm font-medium block mb-1.5 text-gray-700">
                  Start Date <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="startDate"
                  type="datetime-local"
                  name="startDate"
                  value={productData.startDate}
                  onChange={handleInputChange}
                  className={`h-10 text-base ${errors.startDate ? "border-red-500" : ""}`}
                />
                {errors.startDate && <p className="text-sm md:text-xs text-red-500 mt-1">{errors.startDate}</p>}
              </div>

              <div>
                <Label htmlFor="endDate" className="text-sm font-medium block mb-1.5 text-gray-700">
                  End Date <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="endDate"
                  type="datetime-local"
                  name="endDate"
                  value={productData.endDate}
                  onChange={handleInputChange}
                  className={`h-10 text-base ${errors.endDate ? "border-red-500" : ""}`}
                />
                {errors.endDate && <p className="text-sm md:text-xs text-red-500 mt-1">{errors.endDate}</p>}
              </div>

              {errors.dates && (
                <div className="col-span-1 sm:col-span-2">
                  <Alert variant="destructive" className="py-2 px-3">
                    <AlertDescription className="text-sm md:text-xs font-medium">{errors.dates}</AlertDescription>
                  </Alert>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Specifications */}
        <Card className="border-gray-200 shadow-sm rounded-xl overflow-hidden">
          <CardContent className="p-4 sm:p-6">
            <SectionHeader icon={Tag} title="Specifications" />
            <div className="space-y-3 sm:space-y-4 mt-3 sm:mt-4">
              {productData.specifications.map((spec, index) => (
                <div key={index} className="flex flex-wrap sm:flex-nowrap gap-2 sm:gap-4 items-start sm:items-end p-3 bg-gray-50 rounded-lg border border-gray-200">
                  <div className="w-full sm:w-1/3">
                    <Label className="text-xs sm:text-sm font-semibold text-gray-700 block mb-1">Label (e.g. Memory)</Label>
                    <Input
                      placeholder="Label"
                      className="bg-white text-base"
                      value={spec.name}
                      onChange={(e) => handleSpecificationChange(index, "name", e.target.value)}
                    />
                  </div>
                  <div className="w-full sm:w-1/3">
                    <Label className="text-xs sm:text-sm font-semibold text-gray-700 block mb-1">Value (e.g. 16GB)</Label>
                    <Input
                      placeholder="Value"
                      className="bg-white text-base"
                      value={spec.value}
                      onChange={(e) => handleSpecificationChange(index, "value", e.target.value)}
                    />
                  </div>
                  <div className="w-full sm:w-1/4">
                    <Label className="text-xs sm:text-sm font-semibold text-gray-700 block mb-1">Group (Optional)</Label>
                    <Input
                      placeholder="e.g. Performance"
                      className="bg-white text-base"
                      value={spec.group || ""}
                      onChange={(e) => handleSpecificationChange(index, "group", e.target.value)}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => handleRemoveSpecification(index)}
                    className="w-full sm:w-auto mt-2 sm:mt-0 text-red-500 hover:text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4 sm:mr-0" />
                    <span className="sm:hidden ml-2">Remove</span>
                  </Button>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                onClick={handleAddSpecification}
                className="w-full sm:w-auto text-emerald-600 border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Specification
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* ── Images ── */}
        <Card className="border-gray-200 shadow-sm rounded-xl overflow-hidden">
          <CardContent className="p-4 sm:p-6">
            <SectionHeader icon={ImageIcon} title="Product Images" />
            <hr className="mb-4 border-gray-100" />

            <div
              className={`border-2 border-dashed rounded-xl p-6 mb-4 text-center transition-colors ${
                errors.images ? "border-red-500 bg-red-50/50" : "border-gray-300 bg-gray-50 hover:bg-gray-100/50"
              }`}
            >
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={handleImageChange}
                className="hidden text-base"
                id="image-upload"
              />
              <label
                htmlFor="image-upload"
                className="cursor-pointer inline-flex items-center justify-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-lg text-gray-700 bg-white hover:bg-gray-50 transition-all"
              >
                <Upload className="w-5 md:w-4 h-5 md:h-4 mr-2 text-gray-500" />
                Upload Images
              </label>
              {errors.images && <p className="text-sm md:text-xs text-red-500 mt-2 font-medium">{errors.images}</p>}
              <p className="text-sm md:text-xs text-gray-400 mt-1">JPEG, PNG, WEBP allowed</p>
            </div>

            {imagePreviews.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
                {imagePreviews.map((img, idx) => (
                  <div key={idx} className="relative aspect-square border border-gray-200 rounded-lg bg-white p-1 shadow-sm">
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
                      className="absolute -top-2 -right-2 bg-white rounded-full p-1 shadow-md border border-gray-200 text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors z-10"
                    >
                      <Trash2 className="w-5 md:w-4 md:w-3.5 h-5 md:h-4 md:h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* ── Featured Product Switch ── */}
        <Card className="border-gray-200 shadow-sm rounded-xl overflow-hidden">
          <CardContent className="p-4 sm:p-6">
            <SectionHeader icon={Star} title="Featured" />
            <hr className="mb-4 border-gray-100" />

            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="isFeatured" className="text-sm font-medium text-gray-800">
                  Feature this product
                </Label>
                <p className="text-sm md:text-xs text-gray-500 mt-0.5">
                  Highlights this item prominently in your promotional store section
                </p>
              </div>
              <Switch
                id="isFeatured"
                checked={productData.isFeatured}
                onCheckedChange={handleIsFeaturedChange}
                className="data-[state=checked]:bg-blue-600"
              />
            </div>
          </CardContent>
        </Card>

        {/* ── Submit Button ── */}
        <div className="flex justify-end pt-2 pb-2">
          <Button
            type="submit"
            size="default"
            disabled={loading}
            className="w-full sm:w-auto h-11 text-base px-8 bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-md rounded-lg transition-all"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 md:w-4 h-5 md:h-4 mr-2 animate-spin" />
                Creating Sale...
              </>
            ) : (
              <>
                <Plus className="w-5 md:w-4 h-5 md:h-4 mr-2" />
                Create Flash Sale
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default CreateFlashSale;