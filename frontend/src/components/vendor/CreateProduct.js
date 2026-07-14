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

// Section header component – micro
const SectionHeader = ({ icon: Icon, title }) => (
  <div className="flex items-center gap-1.5 mb-1.5">
    <Icon className="w-3.5 h-3.5 text-blue-600" />
    <h3 className="text-[10px] font-bold text-gray-800">{title}</h3>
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
    <div className="max-w-6xl mx-auto p-1 sm:p-2">
      {/* Header – ultra compact */}
      <div className="p-1.5 mb-1.5 rounded-lg flex flex-col sm:flex-row justify-between items-start sm:items-center gap-1 bg-white border border-gray-100 shadow-sm">
        <div className="flex items-center gap-1.5">
          <div className="w-6 h-6 rounded-lg bg-blue-50 flex items-center justify-center">
            <Plus className="w-3.5 h-3.5 text-blue-600" />
          </div>
          <h2 className="text-xs font-bold text-gray-900">Create Product</h2>
          <span className="px-1.5 py-0 text-[8px] font-medium text-blue-700 bg-blue-100 rounded-full">New</span>
        </div>
        <p className="text-[8px] text-gray-500">Fill in details</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-1.5">
        {/* Product Information */}
        <Card className="border-gray-100 shadow-sm rounded-lg">
          <CardContent className="p-2">
            <SectionHeader icon={Tag} title="Product Information" />
            <hr className="mb-1.5 border-gray-100" />

            <div className="mb-1.5">
              <Label htmlFor="name" className="text-[8px] font-medium block mb-0.5">Name <span className="text-red-500">*</span></Label>
              <Input
                id="name"
                name="name"
                value={productData.name}
                onChange={handleInputChange}
                required
                className={`h-7 text-[9px] ${errors.name ? "border-red-500" : ""}`}
              />
              {errors.name && <p className="text-[8px] text-red-500 mt-0.5">{errors.name}</p>}
            </div>

            <div>
              <Label className="text-[8px] font-medium block mb-0.5">Description</Label>
              <RichTextEditor as="text" value={productData.description} onChange={handleDescriptionChange} />
            </div>
          </CardContent>
        </Card>

        {/* Category & Brand */}
        <Card className="border-gray-100 shadow-sm rounded-lg">
          <CardContent className="p-2">
            <SectionHeader icon={ShoppingCart} title="Category & Brand" />
            <hr className="mb-1.5 border-gray-100" />

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-1.5">
              <div>
                <Label className="text-[8px] font-medium block mb-0.5">Main Category <span className="text-red-500">*</span></Label>
                <Select
                  value={productData.mainCategory}
                  onValueChange={(val) => handleCategoryChange({ target: { value: val } })}
                >
                  <SelectTrigger className={`h-7 text-[9px] ${errors.mainCategory ? "border-red-500" : ""}`}>
                    <SelectValue placeholder="Choose" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories?.map((cat) => (
                      <SelectItem key={cat.slug} value={cat.slug} className="text-[9px]">
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.mainCategory && <p className="text-[8px] text-red-500 mt-0.5">{errors.mainCategory}</p>}
              </div>

              <div>
                <Label className="text-[8px] font-medium block mb-0.5">Subcategory <span className="text-red-500">*</span></Label>
                <Select
                  value={productData.subCategory}
                  onValueChange={(val) => handleInputChange({ target: { name: "subCategory", value: val } })}
                  disabled={!productData.mainCategory}
                >
                  <SelectTrigger className={`h-7 text-[9px] ${errors.subCategory ? "border-red-500" : ""}`}>
                    <SelectValue placeholder="Choose" />
                  </SelectTrigger>
                  <SelectContent>
                    {subcategories.map((sub) => (
                      <SelectItem key={sub.slug} value={sub.slug} className="text-[9px]">
                        {sub.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.subCategory && <p className="text-[8px] text-red-500 mt-0.5">{errors.subCategory}</p>}
              </div>

              <div>
                <Label className="text-[8px] font-medium block mb-0.5">Sub-Subcategory</Label>
                <Select
                  value={productData.subSubCategory}
                  onValueChange={(val) => handleInputChange({ target: { name: "subSubCategory", value: val } })}
                  disabled={!productData.subCategory}
                >
                  <SelectTrigger className="h-7 text-[9px]">
                    <SelectValue placeholder="Choose" />
                  </SelectTrigger>
                  <SelectContent>
                    {subSubcategories.map((ssc) => (
                      <SelectItem key={ssc.slug} value={ssc.slug} className="text-[9px]">
                        {ssc.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-[8px] font-medium block mb-0.5">Brand (Optional)</Label>
                <div className="flex items-center gap-1">
                  <Input
                    list="brands-list"
                    name="brand"
                    value={productData.brand}
                    onChange={handleInputChange}
                    placeholder="Type or select"
                    className={`h-7 text-[9px] flex-1 ${errors.brand ? "border-red-500" : ""}`}
                  />
                  <datalist id="brands-list">
                    {brands?.map((b) => <option key={b._id} value={b.name} />)}
                  </datalist>
                  <button
                    type="button"
                    title="Add New Brand"
                    onClick={() => setBrandModalOpen(true)}
                    className="h-7 w-7 border border-gray-200 rounded-md text-blue-600 hover:bg-blue-50 flex items-center justify-center shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
                {errors.brand && <p className="text-[8px] text-red-500 mt-0.5">{errors.brand}</p>}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Price & Stock */}
        <Card className="border-gray-100 shadow-sm rounded-lg">
          <CardContent className="p-2">
            <SectionHeader icon={DollarSign} title="Pricing & Stock" />
            <hr className="mb-1.5 border-gray-100" />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
              <div>
                <Label htmlFor="originalPrice" className="text-[8px] font-medium block mb-0.5">Original (₦) <span className="text-red-500">*</span></Label>
                <div className="relative">
                  <span className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-500 text-[8px]">₦</span>
                  <Input
                    id="originalPrice"
                    name="originalPrice"
                    type="number"
                    value={productData.originalPrice}
                    onChange={handleInputChange}
                    required
                    className={`pl-5 h-7 text-[9px] ${errors.originalPrice ? "border-red-500" : ""}`}
                  />
                </div>
                {errors.originalPrice && <p className="text-[8px] text-red-500 mt-0.5">{errors.originalPrice}</p>}
              </div>

              <div>
                <Label htmlFor="discountPrice" className="text-[8px] font-medium block mb-0.5">Discount (₦)</Label>
                <div className="relative">
                  <span className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-500 text-[8px]">₦</span>
                  <Input
                    id="discountPrice"
                    name="discountPrice"
                    type="number"
                    value={productData.discountPrice}
                    onChange={handleInputChange}
                    className={`pl-5 h-7 text-[9px] ${errors.discountPrice ? "border-red-500" : ""}`}
                  />
                </div>
                {errors.discountPrice && <p className="text-[8px] text-red-500 mt-0.5">{errors.discountPrice}</p>}
              </div>

              <div>
                <Label htmlFor="stock" className="text-[8px] font-medium block mb-0.5">Stock <span className="text-red-500">*</span></Label>
                <Input
                  id="stock"
                  name="stock"
                  type="number"
                  value={productData.stock}
                  onChange={handleInputChange}
                  required
                  className={`h-7 text-[9px] ${errors.stock ? "border-red-500" : ""}`}
                />
                {errors.stock && <p className="text-[8px] text-red-500 mt-0.5">{errors.stock}</p>}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Attributes */}
        {categoryAttributes[productData.mainCategory]?.length > 0 && (
          <Card className="border-gray-100 shadow-sm rounded-lg">
            <CardContent className="p-2">
              <SectionHeader icon={Tag} title="Product Attributes" />
              <hr className="mb-1.5 border-gray-100" />
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-1.5">
                {categoryAttributes[productData.mainCategory].map((attr) => (
                  <div key={attr}>
                    <Label htmlFor={attr} className="text-[8px] font-medium block mb-0.5">
                      {attr.charAt(0).toUpperCase() + attr.slice(1)}
                    </Label>
                    <Input
                      id={attr}
                      name={attr}
                      value={productData.attributes[attr] || ""}
                      onChange={handleAttributeChange}
                      className="h-7 text-[9px]"
                    />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Images */}
        <Card className="border-gray-100 shadow-sm rounded-lg">
          <CardContent className="p-2">
            <SectionHeader icon={ImageIcon} title="Product Images" />
            <hr className="mb-1.5 border-gray-100" />

            <div
              className={`border-2 border-dashed rounded-lg p-2 mb-1.5 text-center ${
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
              <label htmlFor="image-upload" className="cursor-pointer inline-flex items-center justify-center px-2 py-1 border border-gray-300 shadow-sm text-[8px] font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50">
                <Upload className="w-3 h-3 mr-1" />
                Upload Images
              </label>
              {errors.images && <p className="text-[8px] text-red-500 mt-1">{errors.images}</p>}
              <p className="text-[7px] text-gray-400 mt-0.5">Max 10 images (JPEG, PNG, WEBP)</p>
            </div>

            {imagePreviews.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-1.5">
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
                      className="absolute -top-1 -right-1 h-4 w-4 rounded-full"
                      onClick={() => removeImage(idx)}
                    >
                      <Trash2 className="w-2.5 h-2.5" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Featured Product Switch */}
        <Card className="border-gray-100 shadow-sm rounded-lg">
          <CardContent className="p-2">
            <SectionHeader icon={Star} title="Featured" />
            <hr className="mb-1.5 border-gray-100" />
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="isFeatured" className="text-[9px] font-medium">Feature this product</Label>
                <p className="text-[7px] text-gray-400">Appears prominently in your store</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  id="isFeatured"
                  className="sr-only peer" 
                  checked={productData.isFeatured}
                  onChange={handleIsFeaturedChange}
                />
                <div className="w-8 h-4 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-4 peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>
          </CardContent>
        </Card>

        {/* Submit Button */}
        <div className="flex justify-center pb-2">
          <Button
            type="submit"
            size="sm"
            disabled={loading}
            className="w-full sm:w-auto h-7 text-[9px] px-3"
          >
            {loading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />
                Creating...
              </>
            ) : (
              <>
                <Plus className="w-3.5 h-3.5 mr-1" />
                Create Product
              </>
            )}
          </Button>
        </div>
      </form>

      {/* Create Brand Modal – micro */}
      <Dialog open={brandModalOpen} onOpenChange={setBrandModalOpen}>
        <DialogContent className="max-w-sm p-3">
          <DialogHeader>
            <DialogTitle className="text-sm">Add New Brand</DialogTitle>
          </DialogHeader>
          <div className="grid gap-2 py-2">
            <div>
              <Label htmlFor="brandName" className="text-[8px] font-medium block mb-0.5">Brand Name <span className="text-red-500">*</span></Label>
              <Input
                id="brandName"
                required
                value={newBrand.name}
                onChange={(e) => setNewBrand((prev) => ({ ...prev, name: e.target.value }))}
                className="h-7 text-[9px]"
              />
            </div>
            <div>
              <Label htmlFor="brandDesc" className="text-[8px] font-medium block mb-0.5">Description (Optional)</Label>
              <Textarea
                id="brandDesc"
                rows={2}
                value={newBrand.description}
                onChange={(e) => setNewBrand((prev) => ({ ...prev, description: e.target.value }))}
                className="text-[9px] resize-none"
              />
            </div>
            <div>
              <Label className="text-[8px] font-medium block mb-0.5">Brand Logo (Optional)</Label>
              <div className="flex items-center gap-2">
                <Button variant="outline" className="relative h-6 text-[8px] px-2">
                  <Upload className="w-3 h-3 mr-1" />
                  Upload
                  <input
                    type="file"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    accept="image/*"
                    onChange={handleBrandLogoUpload}
                  />
                </Button>
                {newBrand.logo && (
                  <div className="relative w-10 h-10 border border-gray-200 rounded-md overflow-hidden">
                    <NextImage src={newBrand.logo} alt="Preview" fill className="object-contain" unoptimized />
                  </div>
                )}
              </div>
            </div>
          </div>
          <DialogFooter className="gap-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setBrandModalOpen(false)}
              disabled={newBrandLoading}
              className="h-6 text-[8px] px-2"
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleCreateBrand}
              disabled={newBrandLoading || !newBrand.name.trim()}
              className="h-6 text-[8px] px-2"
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