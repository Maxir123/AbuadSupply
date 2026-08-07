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
  Loader2,
  Sparkles,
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

// (Category-specific attributes removed in favor of dynamic specifications array)

// Section header component – responsive
const SectionHeader = ({ icon: Icon, title }) => (
  <div className="flex items-center gap-1.5 sm:gap-2 md:gap-3 mb-1.5 sm:mb-2 md:mb-3">
    <Icon className="w-5 md:w-4 md:w-3.5 h-5 md:h-4 md:h-3.5 sm:w-4 sm:h-4 md:w-5 md:h-5 lg:w-6 lg:h-6 text-blue-600" />
    <h3 className="text-sm sm:text-base md:text-lg lg:text-xl font-bold text-gray-800">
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

  // AI generation state
  const [aiLoading, setAiLoading] = useState(false);
  const [rawNotes, setRawNotes] = useState("");
  const [showNotesBox, setShowNotesBox] = useState(false);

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
    specifications: [],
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
      specifications: [],
    }));
    if (errors.mainCategory) setErrors((prev) => ({ ...prev, mainCategory: "" }));
  };

  const handleDescriptionChange = (text) => {
    setProductData((prev) => ({ ...prev, description: text }));
  };

  // ── AI: Generate description & attributes ─────────────────────────────────
  const handleGenerateWithAI = async () => {
    if (!productData.name || !productData.mainCategory) {
      toast.warning("Please fill in the product name and main category first.");
      return;
    }
    setAiLoading(true);
    try {
      const payload = {
        name: productData.name,
        mainCategory: productData.mainCategory,
        subCategory: productData.subCategory || "",
        brand: productData.brand || "",
        existingAttributes: {},
        rawNotes: rawNotes || "",
      };

      const res = await fetch("/api/products/generate-details", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        toast.error(data?.message || "AI generation failed. Please try again.");
        return;
      }

      // Overwrite description
      if (data.description) {
        setProductData((prev) => ({ ...prev, description: data.description }));
      }

      // Merge suggested specs — only add ones the vendor hasn't filled in yet
      if (data.suggestedAttributes && Object.keys(data.suggestedAttributes).length > 0) {
        const newSpecs = Object.entries(data.suggestedAttributes).map(
          ([key, value]) => ({ name: key, value: String(value), group: "" })
        );
        setProductData((prev) => {
          const existingNames = new Set(prev.specifications.map((s) => s.name.toLowerCase()));
          const toAdd = newSpecs.filter((s) => !existingNames.has(s.name.toLowerCase()));
          return { ...prev, specifications: [...prev.specifications, ...toAdd] };
        });
      }

      toast.success("Draft generated — review and edit before publishing!");
    } catch (err) {
      console.error("[AI Generate] error:", err);
      toast.error("Could not connect to AI service. Please try again.");
    } finally {
      setAiLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setProductData((prev) => ({ ...prev, [name]: value }));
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
    formData.append("specifications", JSON.stringify(productData.specifications));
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
            <Plus className="w-5 md:w-4 md:w-3.5 h-5 md:h-4 md:h-3.5 sm:w-4 sm:h-4 md:w-5 md:h-5 lg:w-6 lg:h-6 text-blue-600" />
          </div>
          <h2 className="text-sm sm:text-base md:text-lg lg:text-xl font-bold text-gray-900">Create Product</h2>
          <span className="px-2 md:px-1.5 sm:px-2 md:px-3 py-0 sm:py-0.5 text-sm md:text-xs font-medium text-blue-700 bg-blue-100 rounded-full">New</span>
        </div>
        <p className="text-sm md:text-xs sm:text-sm text-gray-500">Fill in details</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-1.5 sm:space-y-2 md:space-y-3 lg:space-y-4">
        {/* ── Product Information ── */}
        <Card className="border-gray-100 shadow-sm rounded-lg">
          <CardContent className="p-2 sm:p-3 md:p-4 lg:p-5">
            <SectionHeader icon={Tag} title="Product Information" />
            <hr className="mb-1.5 sm:mb-2 md:mb-3 border-gray-100" />

            <div className="mb-1.5 sm:mb-2 md:mb-3">
              <Label htmlFor="name" className="text-sm font-medium block mb-0.5 sm:mb-1">
                Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="name"
                name="name"
                value={productData.name}
                onChange={handleInputChange}
                required
                className={`h-10 text-base ${
                  errors.name ? "border-red-500" : ""
                }`}
              />
              {errors.name && <p className="text-sm md:text-xs text-red-500 mt-0.5">{errors.name}</p>}
            </div>

            <div>
              <Label className="text-sm font-medium block mb-0.5 sm:mb-1">
                <div>
                  {/* Description header row */}
                  <div className="flex items-center justify-between mb-1 sm:mb-1.5 flex-wrap gap-2">
                    <Label className="text-gray-700 text-xs sm:text-sm font-semibold">
                      Product Description (Marketing Copy Only)
                    </Label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        className="text-xs text-blue-500 underline"
                        onClick={() => setShowNotesBox((v) => !v)}
                      >
                        {showNotesBox ? "Hide notes" : "Paste specs/notes (optional)"}
                      </button>
                      <Button
                        type="button"
                        size="sm"
                        disabled={aiLoading || !productData.name || !productData.mainCategory}
                        onClick={handleGenerateWithAI}
                        className="h-8 px-3 text-xs bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                      >
                        {aiLoading ? (
                          <><Loader2 className="w-3 h-3 mr-1.5 animate-spin" /> Generating…</>
                        ) : (
                          <><Sparkles className="w-3 h-3 mr-1.5" /> Generate with AI</>
                        )}
                      </Button>
                    </div>
                  </div>

                  {/* Optional raw notes textarea */}
                  {showNotesBox && (
                    <div className="mb-3">
                      <Textarea
                        rows={3}
                        placeholder="Paste a spec sheet, bullet points, or any raw notes here — the AI will use these to write a better description and suggest specifications..."
                        value={rawNotes}
                        onChange={(e) => setRawNotes(e.target.value)}
                        className="text-sm resize-y"
                        maxLength={3000}
                      />
                      <p className="text-xs text-gray-400 mt-0.5 text-right">{rawNotes.length}/3000</p>
                    </div>
                  )}

                  {/* AI hint banner */}
                  {!productData.name || !productData.mainCategory ? (
                    <div className="bg-amber-50 border-l-4 border-amber-300 p-2 sm:p-3 mb-3 text-xs sm:text-sm text-amber-700 rounded-r-md shadow-sm">
                      <strong>✨ AI Tip:</strong> Fill in the product <strong>name</strong> and <strong>main category</strong> above, then click <em>Generate with AI</em> to auto-write your description.
                    </div>
                  ) : (
                    <div className="bg-blue-50 border-l-4 border-blue-400 p-2 sm:p-3 mb-3 text-xs sm:text-sm text-blue-700 rounded-r-md shadow-sm">
                      <strong>Tip:</strong> Do not paste long lists of technical specifications here! Use the <strong>Specifications</strong> section below to add structured details. Use this box to sell the product features to the buyer!
                    </div>
                  )}

                  <div className={`prose max-w-none [&_.ql-container]:min-h-[150px] sm:[&_.ql-container]:min-h-[200px] [&_.ql-editor]:text-sm sm:[&_.ql-editor]:text-base ${errors.description ? "border-red-500 rounded-md" : ""}`}>
                    <RichTextEditor
                      value={productData.description}
                      onChange={handleDescriptionChange}
                      placeholder="Write a compelling description to sell this product..."
                    />
                  </div>
                  {errors.description && <p className="text-red-500 text-xs mt-1">{errors.description}</p>}
                </div>
              </Label>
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
                <Label className="text-sm font-medium block mb-0.5 sm:mb-1">
                  Main Category <span className="text-red-500">*</span>
                </Label>
                <Select
                  value={productData.mainCategory}
                  onValueChange={(val) => handleCategoryChange({ target: { value: val } })}
                >
                  <SelectTrigger
                    className={`h-10 text-base ${
                      errors.mainCategory ? "border-red-500" : ""
                    }`}
                  >
                    <SelectValue placeholder="Choose" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories?.map((cat) => (
                      <SelectItem key={cat.slug} value={cat.slug} className="text-base">
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.mainCategory && <p className="text-sm md:text-xs text-red-500 mt-0.5">{errors.mainCategory}</p>}
              </div>

              <div>
                <Label className="text-sm font-medium block mb-0.5 sm:mb-1">
                  Subcategory <span className="text-red-500">*</span>
                </Label>
                <Select
                  value={productData.subCategory}
                  onValueChange={(val) => handleInputChange({ target: { name: "subCategory", value: val } })}
                  disabled={!productData.mainCategory}
                >
                  <SelectTrigger
                    className={`h-10 text-base ${
                      errors.subCategory ? "border-red-500" : ""
                    }`}
                  >
                    <SelectValue placeholder="Choose" />
                  </SelectTrigger>
                  <SelectContent>
                    {subcategories.map((sub) => (
                      <SelectItem key={sub.slug} value={sub.slug} className="text-base">
                        {sub.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.subCategory && <p className="text-sm md:text-xs text-red-500 mt-0.5">{errors.subCategory}</p>}
              </div>

              <div>
                <Label className="text-sm font-medium block mb-0.5 sm:mb-1">Sub-Subcategory</Label>
                <Select
                  value={productData.subSubCategory}
                  onValueChange={(val) => handleInputChange({ target: { name: "subSubCategory", value: val } })}
                  disabled={!productData.subCategory}
                >
                  <SelectTrigger className="h-10 text-base">
                    <SelectValue placeholder="Choose" />
                  </SelectTrigger>
                  <SelectContent>
                    {subSubcategories.map((ssc) => (
                      <SelectItem key={ssc.slug} value={ssc.slug} className="text-base">
                        {ssc.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-sm font-medium block mb-0.5 sm:mb-1">Brand (Optional)</Label>
                <div className="flex items-center gap-1 sm:gap-2">
                  <Input
                    list="brands-list"
                    name="brand"
                    value={productData.brand}
                    onChange={handleInputChange}
                    placeholder="Type or select"
                    className={`h-10 text-base flex-1 ${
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
                    <Plus className="w-5 md:w-4 md:w-3.5 h-5 md:h-4 md:h-3.5 sm:w-4 sm:h-4 md:w-5 md:h-5" />
                  </button>
                </div>
                {errors.brand && <p className="text-sm md:text-xs text-red-500 mt-0.5">{errors.brand}</p>}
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
                <Label htmlFor="originalPrice" className="text-sm font-medium block mb-0.5 sm:mb-1">
                  Original (₦) <span className="text-red-500">*</span>
                </Label>
                <div className="relative">
                  <span className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">₦</span>
                  <Input
                    id="originalPrice"
                    name="originalPrice"
                    type="number"
                    value={productData.originalPrice}
                    onChange={handleInputChange}
                    required
                    className={`pl-8 h-10 text-base ${
                      errors.originalPrice ? "border-red-500" : ""
                    }`}
                  />
                </div>
                {errors.originalPrice && <p className="text-sm md:text-xs text-red-500 mt-0.5">{errors.originalPrice}</p>}
              </div>

              <div>
                <Label htmlFor="discountPrice" className="text-sm font-medium block mb-0.5 sm:mb-1">
                  Discount (₦)
                </Label>
                <div className="relative">
                  <span className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">₦</span>
                  <Input
                    id="discountPrice"
                    name="discountPrice"
                    type="number"
                    value={productData.discountPrice}
                    onChange={handleInputChange}
                    className={`pl-8 h-10 text-base ${
                      errors.discountPrice ? "border-red-500" : ""
                    }`}
                  />
                </div>
                {errors.discountPrice && <p className="text-sm md:text-xs text-red-500 mt-0.5">{errors.discountPrice}</p>}
              </div>

              <div>
                <Label htmlFor="stock" className="text-sm font-medium block mb-0.5 sm:mb-1">
                  Stock <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="stock"
                  name="stock"
                  type="number"
                  value={productData.stock}
                  onChange={handleInputChange}
                  required
                  className={`h-10 text-base ${
                    errors.stock ? "border-red-500" : ""
                  }`}
                />
                {errors.stock && <p className="text-sm md:text-xs text-red-500 mt-0.5">{errors.stock}</p>}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Specifications */}
        <Card className="border-gray-100 shadow-sm rounded-lg">
          <CardContent className="p-2 sm:p-3 md:p-4 lg:p-5">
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

        {/* ── Variants ── */}
        <Card className="border-gray-100 shadow-sm rounded-lg">
          <CardContent className="p-2 sm:p-3 md:p-4 lg:p-5">
            <div className="flex justify-between items-center mb-1.5 sm:mb-2 md:mb-3">
              <SectionHeader icon={Tag} title="Product Variants (Optional)" />
              <Button type="button" size="sm" variant="outline" onClick={addVariant} className="h-8 sm:h-9 text-sm md:text-xs sm:text-sm">
                + Add Variant
              </Button>
            </div>
            <hr className="mb-1.5 sm:mb-2 md:mb-3 border-gray-100" />
            
            {productData.variants.length === 0 ? (
              <p className="text-sm md:text-xs sm:text-sm text-gray-400">No variants added. The base price and stock will be used.</p>
            ) : (
              <div className="space-y-3">
                {productData.variants.map((variant, idx) => (
                  <div key={idx} className="grid grid-cols-6 sm:grid-cols-12 gap-2 items-end border p-2 rounded-lg bg-gray-50">
                    <div className="col-span-3 sm:col-span-2">
                      <Label className="text-sm md:text-xs sm:text-sm font-medium mb-1">Size</Label>
                      <Input 
                        placeholder="e.g. M, 42" 
                        value={variant.size} 
                        onChange={(e) => handleVariantChange(idx, 'size', e.target.value)} 
                        className="h-9 text-base" 
                      />
                    </div>
                    <div className="col-span-3 sm:col-span-3">
                      <Label className="text-sm md:text-xs sm:text-sm font-medium mb-1">Color Name</Label>
                      <Input 
                        placeholder="e.g. Red" 
                        value={variant.color} 
                        onChange={(e) => handleVariantChange(idx, 'color', e.target.value)} 
                        className="h-9 text-base" 
                      />
                    </div>
                    <div className="col-span-2 sm:col-span-2">
                      <Label className="text-sm md:text-xs sm:text-sm font-medium mb-1">Color Hex</Label>
                      <Input 
                        type="color" 
                        value={variant.colorHex} 
                        onChange={(e) => handleVariantChange(idx, 'colorHex', e.target.value)} 
                        className="h-7 sm:h-8 p-1 w-full" 
                      />
                    </div>
                    <div className="col-span-2 sm:col-span-2">
                      <Label className="text-sm md:text-xs sm:text-sm font-medium mb-1">Price (₦)</Label>
                      <Input 
                        type="number" 
                        placeholder="Base" 
                        value={variant.amount} 
                        onChange={(e) => handleVariantChange(idx, 'amount', e.target.value)} 
                        className="h-9 text-base" 
                      />
                    </div>
                    <div className="col-span-1 sm:col-span-2">
                      <Label className="text-sm md:text-xs sm:text-sm font-medium mb-1">Stock</Label>
                      <Input 
                        type="number" 
                        value={variant.quantity} 
                        onChange={(e) => handleVariantChange(idx, 'quantity', e.target.value)} 
                        className="h-9 text-base" 
                      />
                    </div>
                    <div className="col-span-1 sm:col-span-1 text-right">
                      <Button type="button" variant="destructive" size="icon" className="h-7 w-7 sm:h-8 sm:w-8 rounded-full" onClick={() => removeVariant(idx)}>
                        <Trash2 className="w-5 md:w-4 md:w-3 h-5 md:h-4 md:h-3 sm:w-4 sm:h-4" />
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
                className="hidden text-base"
                id="image-upload"
              />
              <label
                htmlFor="image-upload"
                className="cursor-pointer inline-flex items-center justify-center px-2 sm:px-3 md:px-4 py-1.5 md:py-1 sm:py-1.5 md:py-2 border border-gray-300 shadow-sm text-sm md:text-xs sm:text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
              >
                <Upload className="w-5 md:w-4 md:w-3 h-5 md:h-4 md:h-3 sm:w-4 sm:h-4 md:w-5 md:h-5 mr-1 sm:mr-2" />
                Upload Images
              </label>
              {errors.images && <p className="text-sm md:text-xs text-red-500 mt-1">{errors.images}</p>}
              <p className="text-sm md:text-xs text-gray-400 mt-0.5">Max 5 images (JPEG, PNG, WEBP)</p>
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
                      className="absolute -top-1 -right-1 h-5 md:h-4 w-5 md:w-4 sm:h-5 sm:w-5 md:h-6 md:w-6 rounded-full"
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
                <Label htmlFor="isFeatured" className="text-sm font-medium">
                  Feature this product
                </Label>
                <p className="text-sm md:text-xs text-gray-400">
                  Appears prominently in your store
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  id="isFeatured"
                  className="sr-only peer text-base"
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
            className="w-full sm:w-auto h-11 text-sm sm:text-base px-4 sm:px-5 md:px-6"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 md:w-4 md:w-3.5 h-5 md:h-4 md:h-3.5 sm:w-4 sm:h-4 md:w-5 md:h-5 mr-1 sm:mr-2 animate-spin" />
                Creating...
              </>
            ) : (
              <>
                <Plus className="w-5 md:w-4 md:w-3.5 h-5 md:h-4 md:h-3.5 sm:w-4 sm:h-4 md:w-5 md:h-5 mr-1 sm:mr-2" />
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
              <Label htmlFor="brandName" className="text-sm font-medium block mb-0.5">
                Brand Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="brandName"
                required
                value={newBrand.name}
                onChange={(e) => setNewBrand((prev) => ({ ...prev, name: e.target.value }))}
                className="h-10 text-base"
              />
            </div>
            <div>
              <Label htmlFor="brandDesc" className="text-sm font-medium block mb-0.5">
                Description (Optional)
              </Label>
              <Textarea
                id="brandDesc"
                rows={2}
                value={newBrand.description}
                onChange={(e) => setNewBrand((prev) => ({ ...prev, description: e.target.value }))}
                className="text-base resize-none"
              />
            </div>
            <div>
              <Label className="text-sm font-medium block mb-0.5">
                Brand Logo (Optional)
              </Label>
              <div className="flex items-center gap-2 sm:gap-3">
                <Button variant="outline" className="relative h-9 text-sm md:text-xs sm:text-sm px-3">
                  <Upload className="w-5 md:w-4 md:w-3 h-5 md:h-4 md:h-3 sm:w-4 sm:h-4 mr-1" />
                  Upload
                  <input
                    type="file"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer text-base"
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
              className="h-9 text-sm md:text-xs sm:text-sm px-3"
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleCreateBrand}
              disabled={newBrandLoading || !newBrand.name.trim()}
              className="h-9 text-sm md:text-xs sm:text-sm px-3"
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
