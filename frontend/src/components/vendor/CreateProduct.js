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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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

// Section header component
const SectionHeader = ({ icon: Icon, title }) => (
  <div className="flex items-center gap-2 mb-4">
    <Icon className="w-5 h-5 text-blue-600" />
    <h3 className="text-lg font-bold">{title}</h3>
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
  });

  // Derived data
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

  const handleIsFeaturedChange = (e) => {
    setProductData((prev) => ({ ...prev, isFeatured: e.target.checked }));
  };

  const validateForm = () => {
    const newErrors = {};
    if (!productData.name.trim()) newErrors.name = "Product name is required";
    if (!productData.mainCategory) newErrors.mainCategory = "Main category is required";
    if (!productData.subCategory) newErrors.subCategory = "Subcategory is required";
    if (!productData.originalPrice) newErrors.originalPrice = "Original price is required";
    if (!productData.stock) newErrors.stock = "Stock is required";
    if (imageFiles.length === 0) newErrors.images = "At least one image is required";
    if (productData.discountPrice && Number(productData.discountPrice) >= Number(productData.originalPrice)) {
      newErrors.discountPrice = "Discount price must be less than original price";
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
    imageFiles.forEach((file) => {
      formData.append("images", file);
    });
    try {
      const result = await dispatch(createProduct(formData));
      if (result.type === "products/createProduct/fulfilled") {
        toast.success("Product created successfully!");
        router.push("/vendor/dashboard");
      } else {
        const msg = result.payload?.message || "An error occurred while creating the product.";
        toast.error(msg);
      }
    } catch {
      toast.error("An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  const handleBrandLogoUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Brand logo must be less than 2MB");
      return;
    }
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onloadend = () => {
      setNewBrand((prev) => ({ ...prev, logo: reader.result }));
    };
  };

  const handleCreateBrand = async () => {
    if (!newBrand.name.trim()) {
      toast.error("Brand name is required");
      return;
    }
    setNewBrandLoading(true);
    try {
      const res = await dispatch(createBrand(newBrand)).unwrap();
      toast.success("Brand created successfully");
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
    <div className="max-w-6xl mx-auto p-4 md:p-8">
      {/* Header */}
      <div className="p-6 mb-6 rounded-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white border border-gray-100 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
            <Plus className="w-5 h-5 text-blue-600" />
          </div>
          <h2 className="text-xl font-bold text-gray-900">Create Product</h2>
          <span className="px-2 py-1 text-xs font-medium text-blue-700 bg-blue-100 rounded-full">New</span>
        </div>
        <p className="text-sm text-gray-500">Fill in the details to add a new product</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Product Information */}
        <Card className="border-gray-100 shadow-sm rounded-xl mb-6">
          <CardContent className="p-6">
            <SectionHeader icon={Tag} title="Product Information" />
            <hr className="mb-6 border-gray-100" />

          <div className="mb-6">
            <Label htmlFor="name" className="mb-2 block">Product Name <span className="text-red-500">*</span></Label>
            <Input
              id="name"
              name="name"
              value={productData.name}
              onChange={handleInputChange}
              required
              className={errors.name ? "border-red-500" : ""}
            />
            {errors.name && <p className="mt-1 text-sm text-red-500">{errors.name}</p>}
          </div>

          <div>
            <Label className="mb-2 block">Description</Label>
            <RichTextEditor as="text" value={productData.description} onChange={handleDescriptionChange} />
          </div>
          </CardContent>
        </Card>

        {/* Category & Brand */}
        <Card className="border-gray-100 shadow-sm rounded-xl mb-6">
          <CardContent className="p-6">
            <SectionHeader icon={ShoppingCart} title="Category & Brand" />
            <hr className="mb-6 border-gray-100" />

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <Label className="mb-2 block">Main Category <span className="text-red-500">*</span></Label>
              <Select
                value={productData.mainCategory}
                onValueChange={(val) => handleCategoryChange({ target: { value: val } })}
              >
                <SelectTrigger className={errors.mainCategory ? "border-red-500" : ""}>
                  <SelectValue placeholder="Choose a category" />
                </SelectTrigger>
                <SelectContent>
                  {categories?.map((category) => (
                    <SelectItem key={category.slug} value={category.slug}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.mainCategory && <p className="mt-1 text-sm text-red-500">{errors.mainCategory}</p>}
            </div>

            <div>
              <Label className="mb-2 block">Subcategory <span className="text-red-500">*</span></Label>
              <Select
                value={productData.subCategory}
                onValueChange={(val) => handleInputChange({ target: { name: "subCategory", value: val } })}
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
              {errors.subCategory && <p className="mt-1 text-sm text-red-500">{errors.subCategory}</p>}
            </div>

            <div>
              <Label className="mb-2 block">Sub-Subcategory</Label>
              <Select
                value={productData.subSubCategory}
                onValueChange={(val) => handleInputChange({ target: { name: "subSubCategory", value: val } })}
                disabled={!productData.subCategory}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choose a sub-subcategory" />
                </SelectTrigger>
                <SelectContent>
                  {subSubcategories.map((ssc) => (
                    <SelectItem key={ssc.slug} value={ssc.slug}>
                      {ssc.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="mb-2 block">Brand (Optional)</Label>
              <div className="flex items-center gap-2">
                <Input
                  list="brands-list"
                  name="brand"
                  value={productData.brand}
                  onChange={handleInputChange}
                  placeholder="Type or select a brand"
                  className={errors.brand ? "border-red-500 flex-grow" : "flex-grow"}
                />
                <datalist id="brands-list">
                  {brands?.map((b) => (
                    <option key={b._id} value={b.name} />
                  ))}
                </datalist>
                <button
                  type="button"
                  title="Add New Brand"
                  onClick={() => setBrandModalOpen(true)}
                  className="p-2 border border-gray-200 rounded-md text-blue-600 hover:bg-blue-50 transition-colors h-10 w-10 flex items-center justify-center shrink-0"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>
              {errors.brand && <p className="mt-1 text-sm text-red-500">{errors.brand}</p>}
            </div>
            </div>
          </CardContent>
        </Card>

        {/* Price & Stock */}
        <Card className="border-gray-100 shadow-sm rounded-xl mb-6">
          <CardContent className="p-6">
            <SectionHeader icon={DollarSign} title="Pricing & Stock" />
            <hr className="mb-6 border-gray-100" />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="originalPrice" className="mb-2 block">Original Price (₦) <span className="text-red-500">*</span></Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">₦</span>
                <Input
                  id="originalPrice"
                  name="originalPrice"
                  type="number"
                  value={productData.originalPrice}
                  onChange={handleInputChange}
                  required
                  className={`pl-8 ${errors.originalPrice ? "border-red-500" : ""}`}
                />
              </div>
              {errors.originalPrice && <p className="mt-1 text-sm text-red-500">{errors.originalPrice}</p>}
            </div>

            <div>
              <Label htmlFor="discountPrice" className="mb-2 block">Discount Price (₦)</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">₦</span>
                <Input
                  id="discountPrice"
                  name="discountPrice"
                  type="number"
                  value={productData.discountPrice}
                  onChange={handleInputChange}
                  className={`pl-8 ${errors.discountPrice ? "border-red-500" : ""}`}
                />
              </div>
              {errors.discountPrice && <p className="mt-1 text-sm text-red-500">{errors.discountPrice}</p>}
            </div>

            <div>
              <Label htmlFor="stock" className="mb-2 block">Stock Quantity <span className="text-red-500">*</span></Label>
              <Input
                id="stock"
                name="stock"
                type="number"
                value={productData.stock}
                onChange={handleInputChange}
                required
                className={errors.stock ? "border-red-500" : ""}
              />
              {errors.stock && <p className="mt-1 text-sm text-red-500">{errors.stock}</p>}
            </div>
            </div>
          </CardContent>
        </Card>

        {/* Attributes */}
        {categoryAttributes[productData.mainCategory]?.length > 0 && (
          <Card className="border-gray-100 shadow-sm rounded-xl mb-6">
            <CardContent className="p-6">
              <SectionHeader icon={Tag} title="Product Attributes" />
              <hr className="mb-6 border-gray-100" />
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {categoryAttributes[productData.mainCategory].map((attr) => (
                <div key={attr}>
                  <Label htmlFor={attr} className="mb-2 block">
                    {attr.charAt(0).toUpperCase() + attr.slice(1)}
                  </Label>
                  <Input
                    id={attr}
                    name={attr}
                    value={productData.attributes[attr] || ""}
                    onChange={handleAttributeChange}
                  />
                </div>
              ))}
            </div>
            </CardContent>
          </Card>
        )}

        {/* Images */}
        <Card className="border-gray-100 shadow-sm rounded-xl mb-6">
          <CardContent className="p-6">
          <SectionHeader icon={ImageIcon} title="Product Images" />
          <hr className="mb-6 border-gray-100" />

          <div
            className={`border-2 border-dashed rounded-lg p-6 mb-4 text-center ${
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
            <label htmlFor="image-upload" className="cursor-pointer inline-flex items-center justify-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50">
              <Upload className="w-4 h-4 mr-2" />
              Upload Images
            </label>
            {errors.images && <p className="mt-2 text-sm text-red-500">{errors.images}</p>}
            <p className="mt-2 text-xs text-gray-500">
              You can select multiple images (JPEG, PNG, WEBP) – max 10 images
            </p>
          </div>

          {imagePreviews.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {imagePreviews.map((src, idx) => (
                <div key={idx} className="relative aspect-square">
                  <NextImage
                    src={src}
                    alt={`Preview ${idx}`}
                    fill
                    className="object-cover rounded-lg"
                    unoptimized
                  />
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    className="absolute -top-2 -right-2 h-6 w-6 rounded-full"
                    onClick={() => removeImage(idx)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
          </CardContent>
        </Card>

        {/* Featured Product Switch */}
        <Card className="border-gray-100 shadow-sm rounded-xl mb-6">
          <CardContent className="p-6">
          <SectionHeader icon={Star} title="Featured" />
          <hr className="mb-6 border-gray-100" />
          
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="isFeatured" className="text-base font-medium">Feature this product</Label>
              <p className="text-sm text-gray-500">Featured products appear prominently in your store</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input 
                type="checkbox" 
                id="isFeatured"
                className="sr-only peer" 
                checked={productData.isFeatured}
                onChange={handleIsFeaturedChange}
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>
          </CardContent>
        </Card>

        {/* Submit Button */}
        <div className="flex justify-center pb-8">
          <Button
            type="submit"
            size="lg"
            disabled={loading}
            className="w-full sm:w-auto px-8"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Creating...
              </>
            ) : (
              <>
                <Plus className="w-5 h-5 mr-2" />
                Create Product
              </>
            )}
          </Button>
        </div>
      </form>

      {/* Create Brand Modal (Native HTML Dialog Overlay) */}
      <Dialog open={brandModalOpen} onOpenChange={setBrandModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add New Brand</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div>
              <Label htmlFor="brandName" className="mb-2 block">Brand Name <span className="text-red-500">*</span></Label>
              <Input
                id="brandName"
                required
                value={newBrand.name}
                onChange={(e) => setNewBrand((prev) => ({ ...prev, name: e.target.value }))}
              />
            </div>
            
            <div>
              <Label htmlFor="brandDesc" className="mb-2 block">Description (Optional)</Label>
              <Textarea
                id="brandDesc"
                rows={3}
                value={newBrand.description}
                onChange={(e) => setNewBrand((prev) => ({ ...prev, description: e.target.value }))}
              />
            </div>

            <div>
              <Label className="mb-2 block">Brand Logo (Optional)</Label>
              <div className="flex items-center gap-4">
                <Button variant="outline" className="relative">
                  <Upload className="w-4 h-4 mr-2" />
                  Upload Logo
                  <input
                    type="file"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    accept="image/*"
                    onChange={handleBrandLogoUpload}
                  />
                </Button>
                {newBrand.logo && (
                  <div className="relative w-16 h-16 border border-gray-200 rounded-md overflow-hidden">
                    <NextImage src={newBrand.logo} alt="Preview" fill className="object-contain" unoptimized />
                  </div>
                )}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setBrandModalOpen(false)}
              disabled={newBrandLoading}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleCreateBrand}
              disabled={newBrandLoading || !newBrand.name.trim()}
            >
              {newBrandLoading ? "Creating..." : "Create Brand"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CreateProduct;