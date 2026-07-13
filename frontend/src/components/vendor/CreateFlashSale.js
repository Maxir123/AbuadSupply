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
  Loader2
} from "lucide-react";

// Local imports
import { createSale } from "@/redux/slices/saleSlice";
import { fetchCategories } from "@/redux/slices/categorySlice";
import { fetchAllBrands } from "@/redux/slices/brandSlice";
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

// Nigerian Naira formatter
const formatNaira = (amount) => {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 2,
  }).format(amount);
};

// Helper: Section header with icon
const SectionHeader = ({ icon: Icon, title }) => (
  <div className="flex items-center gap-2 mb-2 mt-4">
    <Icon size={20} className="text-blue-600" />
    <h3 className="text-lg font-bold">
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
    if (!productData.name.trim()) newErrors.name = "Product name is required";
    if (!productData.mainCategory) newErrors.mainCategory = "Category is required";
    if (!productData.subCategory) newErrors.subCategory = "Subcategory is required";
    if (!productData.originalPrice) newErrors.originalPrice = "Original price is required";
    if (!productData.stock) newErrors.stock = "Stock is required";
    if (!productData.startDate) newErrors.startDate = "Start date is required";
    if (!productData.endDate) newErrors.endDate = "End date is required";
    if (images.length === 0) newErrors.images = "At least one image is required";
    if (productData.discountPrice && Number(productData.discountPrice) >= Number(productData.originalPrice)) {
      newErrors.discountPrice = "Discount price must be less than original price";
    }
    if (new Date(productData.startDate) >= new Date(productData.endDate)) {
      newErrors.dates = "End date must be after start date";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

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
    <div className="p-4 sm:p-6 md:p-8 bg-gray-50 min-h-screen">
      {/* Header */}
      <Card className="mb-6 border-gray-100 shadow-sm rounded-xl">
        <CardContent className="p-4 sm:p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
              <Plus size={22} className="text-blue-600" />
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
              Create Flash Sale
            </h1>
            <Badge variant="default" className="bg-blue-600 hover:bg-blue-700">New</Badge>
          </div>
          <p className="text-sm text-gray-500">
            Fill in the details to launch your sale product
          </p>
        </CardContent>
      </Card>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Product Information Section */}
        <Card className="border-gray-100 shadow-sm rounded-xl">
          <CardContent className="p-6">
            <SectionHeader icon={Tag} title="Product Information" />
            <Separator className="mb-6" />

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Product Name <span className="text-red-500">*</span></Label>
                <Input
                  id="name"
                  name="name"
                  value={productData.name}
                  onChange={handleInputChange}
                  placeholder="Enter product name"
                  className={errors.name ? "border-red-500" : ""}
                />
                {errors.name && (
                  <p className="text-xs text-red-500">{errors.name}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label>Description</Label>
                <RichTextEditor
                  as="text"
                  value={productData.description}
                  onChange={handleDescriptionChange}
                  className="w-full border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Category & Brand Section */}
        <Card className="border-gray-100 shadow-sm rounded-xl">
          <CardContent className="p-6">
            <SectionHeader icon={ShoppingCart} title="Category & Brand" />
            <Separator className="mb-6" />

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              <div className="space-y-2">
                <Label>Main Category <span className="text-red-500">*</span></Label>
                <Select value={productData.mainCategory} onValueChange={handleCategoryChange}>
                  <SelectTrigger className={errors.mainCategory ? "border-red-500" : ""}>
                    <SelectValue placeholder="Choose a category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((category) => (
                      <SelectItem key={category.slug} value={category.slug}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.mainCategory && (
                  <p className="text-xs text-red-500">{errors.mainCategory}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label>Subcategory <span className="text-red-500">*</span></Label>
                <Select 
                  value={productData.subCategory} 
                  onValueChange={(value) => setProductData({ ...productData, subCategory: value })}
                  disabled={!productData.mainCategory}
                >
                  <SelectTrigger className={errors.subCategory ? "border-red-500" : ""}>
                    <SelectValue placeholder="Choose a subcategory" />
                  </SelectTrigger>
                  <SelectContent>
                    {subcategories.map((sub) => (
                      <SelectItem key={sub.slug} value={sub.slug}>
                        {sub.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.subCategory && (
                  <p className="text-xs text-red-500">{errors.subCategory}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label>Sub-Subcategory</Label>
                <Select 
                  value={productData.subSubCategory} 
                  onValueChange={(value) => setProductData({ ...productData, subSubCategory: value })}
                  disabled={!productData.subCategory}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a sub-subcategory" />
                  </SelectTrigger>
                  <SelectContent>
                    {subSubcategories.map((subSub) => (
                      <SelectItem key={subSub.slug} value={subSub.slug}>
                        {subSub.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Brand <span className="text-red-500">*</span></Label>
                <Select 
                  value={productData.brand} 
                  onValueChange={(value) => setProductData({ ...productData, brand: value })}
                >
                  <SelectTrigger className={errors.brand ? "border-red-500" : ""}>
                    <SelectValue placeholder="Choose a brand" />
                  </SelectTrigger>
                  <SelectContent>
                    {brands?.map((brand) => (
                      <SelectItem key={brand.name} value={brand.name}>
                        {brand.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.brand && (
                  <p className="text-xs text-red-500">{errors.brand}</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Price & Stock Section */}
        <Card className="border-gray-100 shadow-sm rounded-xl">
          <CardContent className="p-6">
            <SectionHeader icon={DollarSign} title="Pricing & Stock" />
            <Separator className="mb-6" />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="originalPrice">Original Price (₦) <span className="text-red-500">*</span></Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">₦</span>
                  <Input
                    id="originalPrice"
                    name="originalPrice"
                    type="number"
                    value={productData.originalPrice}
                    onChange={handleInputChange}
                    className={`pl-8 ${errors.originalPrice ? "border-red-500" : ""}`}
                    placeholder="0.00"
                  />
                </div>
                {errors.originalPrice && (
                  <p className="text-xs text-red-500">{errors.originalPrice}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="discountPrice">Discount Price (₦)</Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">₦</span>
                  <Input
                    id="discountPrice"
                    name="discountPrice"
                    type="number"
                    value={productData.discountPrice}
                    onChange={handleInputChange}
                    className={`pl-8 ${errors.discountPrice ? "border-red-500" : ""}`}
                    placeholder="0.00"
                  />
                </div>
                {errors.discountPrice && (
                  <p className="text-xs text-red-500">{errors.discountPrice}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="stock">Stock Quantity <span className="text-red-500">*</span></Label>
                <Input
                  id="stock"
                  name="stock"
                  type="number"
                  value={productData.stock}
                  onChange={handleInputChange}
                  className={errors.stock ? "border-red-500" : ""}
                  placeholder="0"
                />
                {errors.stock && (
                  <p className="text-xs text-red-500">{errors.stock}</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Sale Dates Section */}
        <Card className="border-gray-100 shadow-sm rounded-xl">
          <CardContent className="p-6">
            <SectionHeader icon={Calendar} title="Sale Period" />
            <Separator className="mb-6" />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="startDate">Start Date <span className="text-red-500">*</span></Label>
                <Input
                  id="startDate"
                  type="date"
                  name="startDate"
                  value={productData.startDate}
                  onChange={handleInputChange}
                  className={errors.startDate ? "border-red-500" : ""}
                />
                {errors.startDate && (
                  <p className="text-xs text-red-500">{errors.startDate}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="endDate">End Date <span className="text-red-500">*</span></Label>
                <Input
                  id="endDate"
                  type="date"
                  name="endDate"
                  value={productData.endDate}
                  onChange={handleInputChange}
                  className={errors.endDate ? "border-red-500" : ""}
                />
                {errors.endDate && (
                  <p className="text-xs text-red-500">{errors.endDate}</p>
                )}
              </div>

              {errors.dates && (
                <div className="col-span-1 sm:col-span-2">
                  <Alert variant="destructive">
                    <AlertDescription>{errors.dates}</AlertDescription>
                  </Alert>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Attributes Section */}
        {categoryAttributes[productData.mainCategory]?.length > 0 && (
          <Card className="border-gray-100 shadow-sm rounded-xl">
            <CardContent className="p-6">
              <SectionHeader icon={Tag} title="Product Attributes" />
              <Separator className="mb-6" />
              
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {categoryAttributes[productData.mainCategory].map((attr) => (
                  <div key={attr} className="space-y-2">
                    <Label htmlFor={attr}>
                      {attr.charAt(0).toUpperCase() + attr.slice(1)}
                    </Label>
                    <Input
                      id={attr}
                      name={attr}
                      value={productData.attributes[attr] || ""}
                      onChange={handleAttributeChange}
                      placeholder={`Enter ${attr}`}
                    />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Images Section */}
        <Card className="border-gray-100 shadow-sm rounded-xl">
          <CardContent className="p-6">
            <SectionHeader icon={ImageIcon} title="Product Images" />
            <Separator className="mb-6" />

            <div
              className={`border-2 border-dashed rounded-xl p-6 mb-4 text-center ${
                errors.images ? "border-red-500" : "border-gray-300"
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
              <label htmlFor="image-upload">
                <Button variant="outline" className="cursor-pointer" asChild>
                  <span>
                    <Upload className="mr-2 h-4 w-4" />
                    Upload Images
                  </span>
                </Button>
              </label>
              {errors.images && (
                <p className="text-xs text-red-500 mt-2">{errors.images}</p>
              )}
              <p className="text-xs text-gray-500 mt-2">
                You can select multiple images (JPEG, PNG, WEBP)
              </p>
            </div>

            {images.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {images.map((img, idx) => (
                  <div key={idx} className="relative aspect-square">
                    <Image
                      src={img}
                      alt={`Preview ${idx}`}
                      fill
                      className="object-cover rounded-lg"
                      unoptimized
                    />
                    <button
                      type="button"
                      onClick={() => removeImage(idx)}
                      className="absolute -top-2 -right-2 bg-white rounded-full p-1 shadow-md hover:bg-gray-100"
                    >
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Featured Product Switch */}
        <Card className="border-gray-100 shadow-sm rounded-xl">
          <CardContent className="p-6">
            <SectionHeader icon={Star} title="Featured" />
            <Separator className="mb-6" />
            
            <div className="flex items-center space-x-2">
              <Switch
                id="isFeatured"
                checked={productData.isFeatured}
                onCheckedChange={handleIsFeaturedChange}
              />
              <Label htmlFor="isFeatured" className="font-medium cursor-pointer">
                Feature this product
              </Label>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Featured products appear prominently in your store
            </p>
          </CardContent>
        </Card>

        {/* Submit Button */}
        <div className="flex justify-center pb-8">
          <Button
            type="submit"
            size="lg"
            disabled={loading}
            className="w-full sm:w-auto px-8 rounded-lg text-base font-semibold"
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Creating...
              </>
            ) : (
              <>
                <Plus className="mr-2 h-5 w-5" />
                Create Sale Product
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default CreateFlashSale;