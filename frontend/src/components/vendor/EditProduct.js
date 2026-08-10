// Third-party library imports
import "quill/dist/quill.snow.css";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useRouter } from "next/router";
import { toast } from "react-toastify";
import {
  Plus,
  Trash2,
  Tag,
  ShoppingCart,
  DollarSign,
  Star,
  Loader2,
  Search,
  Info,
  Package,
  Globe,
  X,
} from "lucide-react";

// Shadcn UI Imports
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// Local imports
import { vendorUpdateProduct, fetchVendorSingleProduct } from "@/redux/slices/productSlice";
import { fetchCategories } from "@/redux/slices/categorySlice";
import { fetchAllBrands } from "@/redux/slices/brandSlice";
import RichTextEditor from "../common/RichTextEditor";

const CONDITION_OPTIONS = [
  { value: "new", label: "New" },
  { value: "refurbished", label: "Refurbished" },
  { value: "used", label: "Used" },
  { value: "open_box", label: "Open Box" },
];

// ── Section Header ────────────────────────────────────────────────────────────
const SectionHeader = ({ icon: Icon, title }) => (
  <div className="flex items-center gap-2 mb-3">
    <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center shrink-0">
      <Icon className="w-4 h-4 text-blue-600" />
    </div>
    <h3 className="text-base sm:text-lg font-bold text-gray-800">{title}</h3>
  </div>
);

// ── Chip/Tag Input ────────────────────────────────────────────────────────────
const ChipInput = ({ values = [], onChange, placeholder = "Type and press Enter" }) => {
  const [input, setInput] = useState("");

  const addChip = useCallback(() => {
    const trimmed = input.trim();
    if (trimmed && !values.includes(trimmed)) {
      onChange([...values, trimmed]);
    }
    setInput("");
  }, [input, values, onChange]);

  const removeChip = (chip) => onChange(values.filter((v) => v !== chip));

  const handleKeyDown = (e) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addChip();
    } else if (e.key === "Backspace" && !input && values.length > 0) {
      removeChip(values[values.length - 1]);
    }
  };

  return (
    <div className="min-h-[42px] flex flex-wrap gap-1.5 items-center border border-input rounded-md px-3 py-2 bg-background focus-within:ring-2 focus-within:ring-ring">
      {values.map((chip) => (
        <span
          key={chip}
          className="inline-flex items-center gap-1 bg-blue-100 text-blue-800 text-xs font-medium px-2 py-0.5 rounded-full"
        >
          {chip}
          <button
            type="button"
            onClick={() => removeChip(chip)}
            className="text-blue-500 hover:text-blue-800"
          >
            <X className="w-3 h-3" />
          </button>
        </span>
      ))}
      <input
        className="flex-1 min-w-[120px] bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={addChip}
        placeholder={values.length === 0 ? placeholder : ""}
      />
    </div>
  );
};

// ── Main Component ────────────────────────────────────────────────────────────
const EditProduct = ({ productId }) => {
  const dispatch = useDispatch();
  const router = useRouter();
  const { vendorInfo } = useSelector((state) => state.vendors);
  const { product, isLoading } = useSelector((state) => state.products);
  const { categories } = useSelector((state) => state.categories);
  const { brands } = useSelector((state) => state.brands);

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const [productData, setProductData] = useState({
    name: "",
    description: "",
    shortDescription: "",
    tags: [],
    brand: "",
    manufacturer: "",
    warranty: "",
    condition: "new",
    mainCategory: "",
    subCategory: "",
    subSubCategory: "",
    originalPrice: "",
    discountPrice: "",
    stock: "",
    saleStart: "",
    saleEnd: "",
    metaTitle: "",
    metaDescription: "",
    metaKeywords: [],
    specifications: [],
    variants: [],
    isFeatured: false,
  });

  // ── Category Derivations ─────────────────────────────────────────────────
  const subcategories = useMemo(() => {
    if (!productData.mainCategory || !categories) return [];
    const main = categories.find(
      (c) => String(c._id) === productData.mainCategory || c.slug === productData.mainCategory
    );
    return main?.subcategories || [];
  }, [categories, productData.mainCategory]);

  const subSubcategories = useMemo(() => {
    if (!productData.subCategory) return [];
    const sub = subcategories.find(
      (s) => String(s._id) === productData.subCategory || s.slug === productData.subCategory
    );
    return sub?.subsubcategories || [];
  }, [subcategories, productData.subCategory]);

  // ── Initial Loads ─────────────────────────────────────────────────────────
  useEffect(() => {
    dispatch(fetchCategories());
    dispatch(fetchAllBrands());
    if (productId) dispatch(fetchVendorSingleProduct(productId));
  }, [dispatch, productId]);

  // ── Pre-fill form from loaded product ────────────────────────────────────
  useEffect(() => {
    if (!product || product._id !== productId) return;

    const toDateInput = (d) => {
      if (!d) return "";
      const date = new Date(d);
      if (isNaN(date)) return "";
      return date.toISOString().slice(0, 16); // "YYYY-MM-DDTHH:mm"
    };

    const resolveId = (field) => {
      if (!field) return "";
      if (typeof field === "string") return field;
      return String(field._id || field);
    };

    setProductData({
      name: product.name || "",
      description: product.description || "",
      shortDescription: product.shortDescription || "",
      tags: Array.isArray(product.tags) ? product.tags : [],
      brand: product.brand || "",
      manufacturer: product.manufacturer || "",
      warranty: product.warranty || "",
      condition: product.condition || "new",
      mainCategory: resolveId(product.mainCategory),
      subCategory: resolveId(product.subCategory),
      subSubCategory: resolveId(product.subSubCategory),
      originalPrice: product.compareAtPrice || product.price || "",
      discountPrice: product.compareAtPrice ? product.price : "",
      stock: product.stock || "",
      saleStart: toDateInput(product.saleStart),
      saleEnd: toDateInput(product.saleEnd),
      metaTitle: product.metaTitle || "",
      metaDescription: product.metaDescription || "",
      metaKeywords: Array.isArray(product.metaKeywords) ? product.metaKeywords : [],
      specifications: Array.isArray(product.specifications) ? product.specifications : [],
      variants: Array.isArray(product.variants) ? product.variants : [],
      isFeatured: product.isFeatured || false,
    });
  }, [product, productId]);

  // ── Handlers ──────────────────────────────────────────────────────────────
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setProductData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleSelectChange = (name, value) => {
    setProductData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleDescriptionChange = (text) => {
    setProductData((prev) => ({ ...prev, description: text }));
  };

  const handleCategoryChange = (value) => {
    setProductData((prev) => ({
      ...prev,
      mainCategory: value,
      subCategory: "",
      subSubCategory: "",
    }));
  };

  // Specifications
  const addSpecification = () =>
    setProductData((prev) => ({
      ...prev,
      specifications: [...prev.specifications, { name: "", value: "", group: "" }],
    }));

  const updateSpecification = (index, field, value) => {
    const updated = [...productData.specifications];
    updated[index] = { ...updated[index], [field]: value };
    setProductData((prev) => ({ ...prev, specifications: updated }));
  };

  const removeSpecification = (index) =>
    setProductData((prev) => ({
      ...prev,
      specifications: prev.specifications.filter((_, i) => i !== index),
    }));

  // Variants
  const addVariant = () =>
    setProductData((prev) => ({
      ...prev,
      variants: [...prev.variants, { size: "", color: "", colorHex: "#000000", amount: "", quantity: 0 }],
    }));

  const updateVariant = (index, field, value) => {
    const updated = [...productData.variants];
    updated[index] = { ...updated[index], [field]: value };
    setProductData((prev) => ({ ...prev, variants: updated }));
  };

  const removeVariant = (index) =>
    setProductData((prev) => ({
      ...prev,
      variants: prev.variants.filter((_, i) => i !== index),
    }));

  const hasVariants = productData.variants.length > 0;

  // ── Validation ────────────────────────────────────────────────────────────
  const validateForm = () => {
    const newErrors = {};
    if (!productData.name.trim()) newErrors.name = "Name is required.";
    if (!productData.originalPrice || isNaN(productData.originalPrice))
      newErrors.originalPrice = "A valid original price is required.";
    if (
      productData.discountPrice &&
      Number(productData.discountPrice) >= Number(productData.originalPrice)
    )
      newErrors.discountPrice = "Discount price must be less than original price.";
    if (!hasVariants && !productData.stock && productData.stock !== 0)
      newErrors.stock = "Stock is required when no variants are set.";
    if (productData.saleStart && productData.saleEnd) {
      if (new Date(productData.saleEnd) <= new Date(productData.saleStart))
        newErrors.saleEnd = "Sale end date must be after sale start date.";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // ── Submit ────────────────────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setLoading(true);
    const formData = new FormData();
    formData.append("id", productId);
    formData.append("vendorId", vendorInfo?._id || "");
    formData.append("name", productData.name);
    formData.append("description", productData.description);
    formData.append("shortDescription", productData.shortDescription);
    formData.append("tags", JSON.stringify(productData.tags));
    formData.append("brand", productData.brand);
    formData.append("manufacturer", productData.manufacturer);
    formData.append("warranty", productData.warranty);
    formData.append("condition", productData.condition);
    formData.append("mainCategory", productData.mainCategory);
    formData.append("subCategory", productData.subCategory);
    formData.append("subSubCategory", productData.subSubCategory);
    formData.append("originalPrice", productData.originalPrice);
    formData.append("discountPrice", productData.discountPrice || "");
    if (!hasVariants) formData.append("stock", productData.stock);
    formData.append("saleStart", productData.saleStart || "");
    formData.append("saleEnd", productData.saleEnd || "");
    formData.append("metaTitle", productData.metaTitle);
    formData.append("metaDescription", productData.metaDescription);
    formData.append("metaKeywords", JSON.stringify(productData.metaKeywords));
    formData.append("specifications", JSON.stringify(productData.specifications));
    formData.append("variants", JSON.stringify(productData.variants));
    formData.append("isFeatured", productData.isFeatured);
    // NOTE: No images appended — existing images are preserved untouched by backend

    try {
      const result = await dispatch(vendorUpdateProduct(formData));
      if (result.type === "products/vendorUpdateProduct/fulfilled") {
        toast.success("Product updated successfully!");
        router.push("/vendor/products");
      } else {
        toast.error(result.payload?.message || "Update failed");
      }
    } catch {
      toast.error("Unexpected error");
    } finally {
      setLoading(false);
    }
  };

  // ── Loading ───────────────────────────────────────────────────────────────
  if (isLoading && !productData.name) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="max-w-6xl mx-auto p-1 sm:p-2 md:p-4 lg:p-6">
      {/* Header */}
      <div className="p-3 sm:p-4 mb-4 rounded-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 bg-white border border-gray-100 shadow-sm">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-gray-900">Edit Product</h2>
          <p className="text-sm text-gray-500 mt-0.5">
            Update product details — images can be managed separately.
          </p>
        </div>
        <Badge variant="outline" className="text-blue-600 border-blue-200 bg-blue-50 shrink-0">
          Editing
        </Badge>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">

        {/* ── Product Information ── */}
        <Card className="border-gray-100 shadow-sm rounded-xl">
          <CardContent className="p-4 sm:p-5">
            <SectionHeader icon={Tag} title="Product Information" />
            <hr className="mb-4 border-gray-100" />
            <div className="space-y-4">
              {/* Name */}
              <div>
                <Label htmlFor="name" className="text-sm font-medium block mb-1">
                  Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="name"
                  name="name"
                  value={productData.name}
                  onChange={handleInputChange}
                  placeholder="Product name"
                  className={`h-10 ${errors.name ? "border-red-500" : ""}`}
                />
                {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
              </div>

              {/* Description */}
              <div>
                <Label className="text-sm font-medium block mb-1">
                  Description <span className="text-red-500">*</span>
                </Label>
                <div className="flex items-start gap-1.5 bg-blue-50 border border-blue-100 rounded-md px-2 py-1.5 mb-2 text-xs text-blue-700">
                  <Info className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                  <span>Write your marketing copy here. Spec lists go in Specifications below.</span>
                </div>
                <div className={`prose max-w-none [&_.ql-container]:min-h-[110px] [&_.ql-editor]:min-h-[110px] [&_.ql-editor]:max-h-[260px] [&_.ql-editor]:overflow-y-auto [&_.ql-editor]:text-sm ${errors.description ? "border-red-500 rounded-md" : ""}`}>
                  <RichTextEditor
                    value={productData.description}
                    onChange={handleDescriptionChange}
                    placeholder="Write a compelling description..."
                  />
                </div>
                {errors.description && <p className="text-xs text-red-500 mt-1">{errors.description}</p>}
              </div>

              {/* Short Description */}
              <div>
                <Label htmlFor="shortDescription" className="text-sm font-medium block mb-1">
                  Short Description
                  <span className="text-gray-400 font-normal ml-1">(shown in product cards)</span>
                </Label>
                <Textarea
                  id="shortDescription"
                  name="shortDescription"
                  value={productData.shortDescription}
                  onChange={handleInputChange}
                  rows={2}
                  placeholder="One-liner summary shown in listings…"
                  className="resize-none text-sm"
                />
              </div>

              {/* Tags */}
              <div>
                <Label className="text-sm font-medium block mb-1">
                  Tags
                  <span className="text-gray-400 font-normal ml-1">(press Enter after each)</span>
                </Label>
                <ChipInput
                  values={productData.tags}
                  onChange={(val) => setProductData((prev) => ({ ...prev, tags: val }))}
                  placeholder="e.g. electronics, laptop, wireless…"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ── Product Details ── */}
        <Card className="border-gray-100 shadow-sm rounded-xl">
          <CardContent className="p-4 sm:p-5">
            <SectionHeader icon={Package} title="Product Details" />
            <hr className="mb-4 border-gray-100" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Brand */}
              <div>
                <Label htmlFor="brand" className="text-sm font-medium block mb-1">Brand</Label>
                <Input
                  list="brands-list"
                  id="brand"
                  name="brand"
                  value={productData.brand}
                  onChange={handleInputChange}
                  placeholder="Type or select brand"
                  className="h-10"
                />
                <datalist id="brands-list">
                  {brands?.map((b) => <option key={b._id} value={b.name} />)}
                </datalist>
              </div>

              {/* Manufacturer */}
              <div>
                <Label htmlFor="manufacturer" className="text-sm font-medium block mb-1">Manufacturer</Label>
                <Input
                  id="manufacturer"
                  name="manufacturer"
                  value={productData.manufacturer}
                  onChange={handleInputChange}
                  placeholder="e.g. Samsung, Nike…"
                  className="h-10"
                />
              </div>

              {/* Condition — locked Select */}
              <div>
                <Label className="text-sm font-medium block mb-1">Condition</Label>
                <Select
                  value={productData.condition}
                  onValueChange={(val) => handleSelectChange("condition", val)}
                >
                  <SelectTrigger className="h-10">
                    <SelectValue placeholder="Select condition" />
                  </SelectTrigger>
                  <SelectContent>
                    {CONDITION_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Warranty */}
              <div>
                <Label htmlFor="warranty" className="text-sm font-medium block mb-1">Warranty</Label>
                <Input
                  id="warranty"
                  name="warranty"
                  value={productData.warranty}
                  onChange={handleInputChange}
                  placeholder="e.g. 1 year manufacturer warranty"
                  className="h-10"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ── Categories ── */}
        <Card className="border-gray-100 shadow-sm rounded-xl">
          <CardContent className="p-4 sm:p-5">
            <SectionHeader icon={ShoppingCart} title="Categories" />
            <hr className="mb-4 border-gray-100" />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Main Category */}
              <div>
                <Label className="text-sm font-medium block mb-1">
                  Main Category <span className="text-red-500">*</span>
                </Label>
                <Select
                  value={productData.mainCategory}
                  onValueChange={handleCategoryChange}
                >
                  <SelectTrigger className={`h-10 ${errors.mainCategory ? "border-red-500" : ""}`}>
                    <SelectValue placeholder="Choose category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories?.map((cat) => (
                      <SelectItem key={String(cat._id)} value={String(cat._id)}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.mainCategory && <p className="text-xs text-red-500 mt-1">{errors.mainCategory}</p>}
              </div>

              {/* Subcategory */}
              <div>
                <Label className="text-sm font-medium block mb-1">Subcategory</Label>
                <Select
                  value={productData.subCategory}
                  onValueChange={(val) => handleSelectChange("subCategory", val)}
                  disabled={!productData.mainCategory || subcategories.length === 0}
                >
                  <SelectTrigger className="h-10">
                    <SelectValue placeholder="Choose subcategory" />
                  </SelectTrigger>
                  <SelectContent>
                    {subcategories.map((sub) => (
                      <SelectItem key={String(sub._id)} value={String(sub._id)}>
                        {sub.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Sub-subcategory */}
              <div>
                <Label className="text-sm font-medium block mb-1">Sub-Subcategory</Label>
                <Select
                  value={productData.subSubCategory}
                  onValueChange={(val) => handleSelectChange("subSubCategory", val)}
                  disabled={!productData.subCategory || subSubcategories.length === 0}
                >
                  <SelectTrigger className="h-10">
                    <SelectValue placeholder="Choose" />
                  </SelectTrigger>
                  <SelectContent>
                    {subSubcategories.map((ssc) => (
                      <SelectItem key={String(ssc._id)} value={String(ssc._id)}>
                        {ssc.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ── Pricing & Stock ── */}
        <Card className="border-gray-100 shadow-sm rounded-xl">
          <CardContent className="p-4 sm:p-5">
            <SectionHeader icon={DollarSign} title="Pricing & Stock" />
            <hr className="mb-4 border-gray-100" />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Original Price */}
              <div>
                <Label htmlFor="originalPrice" className="text-sm font-medium block mb-1">
                  Original Price (₦) <span className="text-red-500">*</span>
                </Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">₦</span>
                  <Input
                    id="originalPrice"
                    name="originalPrice"
                    type="number"
                    value={productData.originalPrice}
                    onChange={handleInputChange}
                    className={`pl-7 h-10 ${errors.originalPrice ? "border-red-500" : ""}`}
                    placeholder="0.00"
                  />
                </div>
                {errors.originalPrice && <p className="text-xs text-red-500 mt-1">{errors.originalPrice}</p>}
              </div>

              {/* Discount Price */}
              <div>
                <Label htmlFor="discountPrice" className="text-sm font-medium block mb-1">
                  Discount Price (₦)
                  <span className="text-gray-400 font-normal ml-1">(leave empty for no discount)</span>
                </Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">₦</span>
                  <Input
                    id="discountPrice"
                    name="discountPrice"
                    type="number"
                    value={productData.discountPrice}
                    onChange={handleInputChange}
                    className={`pl-7 h-10 ${errors.discountPrice ? "border-red-500" : ""}`}
                    placeholder="0.00"
                  />
                </div>
                {errors.discountPrice && <p className="text-xs text-red-500 mt-1">{errors.discountPrice}</p>}
              </div>

              {/* Stock — hidden when variants exist */}
              {!hasVariants && (
                <div>
                  <Label htmlFor="stock" className="text-sm font-medium block mb-1">
                    Stock <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="stock"
                    name="stock"
                    type="number"
                    value={productData.stock}
                    onChange={handleInputChange}
                    className={`h-10 ${errors.stock ? "border-red-500" : ""}`}
                    placeholder="0"
                  />
                  {errors.stock && <p className="text-xs text-red-500 mt-1">{errors.stock}</p>}
                </div>
              )}

              {/* Sale Start */}
              <div>
                <Label htmlFor="saleStart" className="text-sm font-medium block mb-1">
                  Sale Start Date
                </Label>
                <Input
                  id="saleStart"
                  name="saleStart"
                  type="datetime-local"
                  value={productData.saleStart}
                  onChange={handleInputChange}
                  className="h-10"
                />
              </div>

              {/* Sale End */}
              <div>
                <Label htmlFor="saleEnd" className="text-sm font-medium block mb-1">
                  Sale End Date
                </Label>
                <Input
                  id="saleEnd"
                  name="saleEnd"
                  type="datetime-local"
                  value={productData.saleEnd}
                  onChange={handleInputChange}
                  className={`h-10 ${errors.saleEnd ? "border-red-500" : ""}`}
                />
                {errors.saleEnd && <p className="text-xs text-red-500 mt-1">{errors.saleEnd}</p>}
              </div>
            </div>

            {hasVariants && (
              <p className="mt-3 text-xs text-blue-600 bg-blue-50 border border-blue-100 rounded-md px-3 py-2">
                Stock is managed per-variant below. Total stock will be calculated automatically.
              </p>
            )}
          </CardContent>
        </Card>

        {/* ── Specifications ── */}
        <Card className="border-gray-100 shadow-sm rounded-xl">
          <CardContent className="p-4 sm:p-5">
            <SectionHeader icon={Search} title="Specifications" />
            <hr className="mb-4 border-gray-100" />
            <div className="space-y-3">
              {productData.specifications.map((spec, index) => (
                <div
                  key={index}
                  className="flex flex-wrap sm:flex-nowrap gap-2 items-end p-3 bg-gray-50 rounded-lg border border-gray-200"
                >
                  <div className="w-full sm:w-1/3">
                    <Label className="text-xs font-semibold text-gray-700 block mb-1">Label</Label>
                    <Input
                      placeholder="e.g. Memory"
                      className="bg-white"
                      value={spec.name}
                      onChange={(e) => updateSpecification(index, "name", e.target.value)}
                    />
                  </div>
                  <div className="w-full sm:w-1/3">
                    <Label className="text-xs font-semibold text-gray-700 block mb-1">Value</Label>
                    <Input
                      placeholder="e.g. 16GB"
                      className="bg-white"
                      value={spec.value}
                      onChange={(e) => updateSpecification(index, "value", e.target.value)}
                    />
                  </div>
                  <div className="w-full sm:w-1/4">
                    <Label className="text-xs font-semibold text-gray-700 block mb-1">Group (Optional)</Label>
                    <Input
                      placeholder="e.g. Performance"
                      className="bg-white"
                      value={spec.group || ""}
                      onChange={(e) => updateSpecification(index, "group", e.target.value)}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => removeSpecification(index)}
                    className="w-full sm:w-auto text-red-500 hover:text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4 sm:mr-0" />
                    <span className="sm:hidden ml-2">Remove</span>
                  </Button>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                onClick={addSpecification}
                className="w-full sm:w-auto text-emerald-600 border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Specification
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* ── Variants ── */}
        <Card className="border-gray-100 shadow-sm rounded-xl">
          <CardContent className="p-4 sm:p-5">
            <div className="flex justify-between items-center mb-3">
              <SectionHeader icon={Tag} title="Product Variants" />
              <Button type="button" size="sm" variant="outline" onClick={addVariant} className="h-9 shrink-0">
                <Plus className="w-4 h-4 mr-1" />
                Add Variant
              </Button>
            </div>
            <hr className="mb-4 border-gray-100" />

            {productData.variants.length === 0 ? (
              <p className="text-sm text-gray-400">No variants. Base price and stock will be used.</p>
            ) : (
              <div className="space-y-3">
                {productData.variants.map((variant, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-6 sm:grid-cols-12 gap-2 items-end border p-3 rounded-lg bg-gray-50"
                  >
                    <div className="col-span-3 sm:col-span-2">
                      <Label className="text-xs font-medium mb-1 block">Size</Label>
                      <Input
                        placeholder="e.g. M, 42"
                        value={variant.size}
                        onChange={(e) => updateVariant(idx, "size", e.target.value)}
                        className="h-9"
                      />
                    </div>
                    <div className="col-span-3 sm:col-span-3">
                      <Label className="text-xs font-medium mb-1 block">Color Name</Label>
                      <Input
                        placeholder="e.g. Red"
                        value={variant.color}
                        onChange={(e) => updateVariant(idx, "color", e.target.value)}
                        className="h-9"
                      />
                    </div>
                    <div className="col-span-2 sm:col-span-2">
                      <Label className="text-xs font-medium mb-1 block">Color Hex</Label>
                      <Input
                        type="color"
                        value={variant.colorHex || "#000000"}
                        onChange={(e) => updateVariant(idx, "colorHex", e.target.value)}
                        className="h-8 p-1 w-full"
                      />
                    </div>
                    <div className="col-span-2 sm:col-span-2">
                      <Label className="text-xs font-medium mb-1 block">Price (₦)</Label>
                      <Input
                        type="number"
                        placeholder="Base"
                        value={variant.amount}
                        onChange={(e) => updateVariant(idx, "amount", e.target.value)}
                        className="h-9"
                      />
                    </div>
                    <div className="col-span-1 sm:col-span-2">
                      <Label className="text-xs font-medium mb-1 block">Stock</Label>
                      <Input
                        type="number"
                        value={variant.quantity}
                        onChange={(e) => updateVariant(idx, "quantity", e.target.value)}
                        className="h-9"
                      />
                    </div>
                    <div className="col-span-1 sm:col-span-1 flex justify-end">
                      <Button
                        type="button"
                        variant="destructive"
                        size="icon"
                        className="h-8 w-8 rounded-full"
                        onClick={() => removeVariant(idx)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* ── Featured ── */}
        <Card className="border-gray-100 shadow-sm rounded-xl">
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-yellow-50 flex items-center justify-center">
                  <Star className="w-4 h-4 text-yellow-500" />
                </div>
                <div>
                  <Label htmlFor="isFeatured" className="text-sm font-semibold cursor-pointer">
                    Featured Product
                  </Label>
                  <p className="text-xs text-gray-400">Appears prominently in your store listing</p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  id="isFeatured"
                  className="sr-only peer"
                  checked={productData.isFeatured}
                  onChange={(e) => setProductData((prev) => ({ ...prev, isFeatured: e.target.checked }))}
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-5 peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600" />
              </label>
            </div>
          </CardContent>
        </Card>

        {/* ── SEO ── */}
        <Card className="border-gray-100 shadow-sm rounded-xl">
          <CardContent className="p-4 sm:p-5">
            <SectionHeader icon={Globe} title="SEO & Search" />
            <hr className="mb-4 border-gray-100" />
            <div className="space-y-4">
              <div>
                <Label htmlFor="metaTitle" className="text-sm font-medium block mb-1">
                  Meta Title
                  <span className="text-gray-400 font-normal ml-1">(max 60 chars)</span>
                </Label>
                <Input
                  id="metaTitle"
                  name="metaTitle"
                  value={productData.metaTitle}
                  onChange={handleInputChange}
                  placeholder="SEO page title"
                  maxLength={60}
                  className="h-10"
                />
              </div>
              <div>
                <Label htmlFor="metaDescription" className="text-sm font-medium block mb-1">
                  Meta Description
                  <span className="text-gray-400 font-normal ml-1">(max 160 chars)</span>
                </Label>
                <Textarea
                  id="metaDescription"
                  name="metaDescription"
                  value={productData.metaDescription}
                  onChange={handleInputChange}
                  rows={2}
                  placeholder="Brief description for search engines…"
                  maxLength={160}
                  className="resize-none text-sm"
                />
              </div>
              <div>
                <Label className="text-sm font-medium block mb-1">
                  Meta Keywords
                  <span className="text-gray-400 font-normal ml-1">(press Enter after each)</span>
                </Label>
                <ChipInput
                  values={productData.metaKeywords}
                  onChange={(val) => setProductData((prev) => ({ ...prev, metaKeywords: val }))}
                  placeholder="e.g. laptop, deal, electronics…"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ── Actions ── */}
        <div className="flex justify-end gap-3 pb-6">
          <Button
            type="button"
            variant="outline"
            className="h-11 px-6"
            onClick={() => router.push("/vendor/products")}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            className="h-11 px-8 bg-blue-600 hover:bg-blue-700 text-white"
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
                Saving…
              </>
            ) : (
              "Save Changes"
            )}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default EditProduct;
