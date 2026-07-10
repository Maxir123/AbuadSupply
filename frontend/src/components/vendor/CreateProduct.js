// Third-party library imports
import "quill/dist/quill.snow.css";
import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useDispatch, useSelector } from "react-redux";
import { useRouter } from "next/router";
import { toast } from "react-toastify";
import {
  AiOutlinePlus,
  AiOutlineUpload,
  AiOutlineDelete,
  AiOutlineTag,
  AiOutlineShoppingCart,
  AiOutlineDollar,
  AiOutlinePicture,
  AiOutlineStar,
} from "react-icons/ai";

// MUI Imports
import {
  Box,
  Paper,
  Typography,
  TextField,
  Button,
  Grid,
  Chip,
  IconButton,
  Tooltip,
  useMediaQuery,
  useTheme,
  CircularProgress,
  FormControlLabel,
  Switch,
  MenuItem,
  Select,
  InputLabel,
  FormControl,
  Divider,
  InputAdornment,
  Autocomplete,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Stack,
} from "@mui/material";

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
  <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
    <Icon size={20} color="#1976d2" />
    <Typography variant="h6" fontWeight="bold">
      {title}
    </Typography>
  </Box>
);

const CreateProduct = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const dispatch = useDispatch();
  const router = useRouter();
  const { vendorInfo } = useSelector((state) => state.vendors);
  const { categories } = useSelector((state) => state.categories);
  const { brands } = useSelector((state) => state.brands);

  const [imageFiles, setImageFiles] = useState([]); // Store actual File objects
  const [imagePreviews, setImagePreviews] = useState([]); // For preview only
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  // Brand Modal State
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

  // Fetch initial data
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

    // Store actual file objects for submission
    setImageFiles((prev) => [...prev, ...files]);

    // Create preview URLs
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

    // Basic fields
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

    // Attributes as JSON string
    formData.append("attributes", JSON.stringify(productData.attributes));

    // Append image files (raw File objects)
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
    <Box sx={{ maxWidth: 1200, mx: "auto", p: { xs: 2, md: 4 } }}>
      {/* Header */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2, sm: 3 },
          mb: 3,
          borderRadius: 3,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 2,
          bgcolor: "white",
          border: "1px solid",
          borderColor: "grey.100",
          flexDirection: isMobile ? "column" : "row",
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <Box
            sx={{
              width: 40,
              height: 40,
              borderRadius: 2,
              bgcolor: "primary.light",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <AiOutlinePlus size={22} color="#1976d2" />
          </Box>
          <Typography variant="h5" fontWeight="bold" color="text.primary">
            Create Product
          </Typography>
          <Chip label="New" size="small" color="primary" />
        </Box>
        <Typography variant="body2" color="text.secondary">
          Fill in the details to add a new product
        </Typography>
      </Paper>

      <form onSubmit={handleSubmit}>
        <Grid container spacing={3}>
          {/* Product Information */}
          <Grid item xs={12}>
            <Paper elevation={0} sx={{ p: 3, borderRadius: 3, bgcolor: "white", border: "1px solid", borderColor: "grey.100" }}>
              <SectionHeader icon={AiOutlineTag} title="Product Information" />
              <Divider sx={{ mb: 3 }} />

              <TextField
                fullWidth
                label="Product Name"
                name="name"
                value={productData.name}
                onChange={handleInputChange}
                error={!!errors.name}
                helperText={errors.name}
                required
                sx={{ mb: 3 }}
              />

              <Typography variant="subtitle2" gutterBottom>
                Description
              </Typography>
              <RichTextEditor as="text" value={productData.description} onChange={handleDescriptionChange} />
            </Paper>
          </Grid>

          {/* Category & Brand */}
          <Grid item xs={12}>
            <Paper elevation={0} sx={{ p: 3, borderRadius: 3, bgcolor: "white", border: "1px solid", borderColor: "grey.100" }}>
              <SectionHeader icon={AiOutlineShoppingCart} title="Category & Brand" />
              <Divider sx={{ mb: 3 }} />

              <Grid container spacing={2}>
                <Grid item xs={12} sm={6} md={3}>
                  <FormControl fullWidth error={!!errors.mainCategory}>
                    <InputLabel>Main Category</InputLabel>
                    <Select
                      value={productData.mainCategory}
                      onChange={handleCategoryChange}
                      label="Main Category"
                      required
                    >
                      <MenuItem value="">Choose a category</MenuItem>
                      {categories?.map((category) => (
                        <MenuItem key={category.slug} value={category.slug}>
                          {category.name}
                        </MenuItem>
                      ))}
                    </Select>
                    {errors.mainCategory && (
                      <Typography variant="caption" color="error">{errors.mainCategory}</Typography>
                    )}
                  </FormControl>
                </Grid>

                <Grid item xs={12} sm={6} md={3}>
                  <FormControl fullWidth error={!!errors.subCategory}>
                    <InputLabel>Subcategory</InputLabel>
                    <Select
                      value={productData.subCategory}
                      onChange={(e) => setProductData((prev) => ({ ...prev, subCategory: e.target.value }))}
                      label="Subcategory"
                      required
                      disabled={!productData.mainCategory}
                    >
                      <MenuItem value="">Choose a subcategory</MenuItem>
                      {subcategories.map((sub) => (
                        <MenuItem key={sub.slug} value={sub.slug}>
                          {sub.name}
                        </MenuItem>
                      ))}
                    </Select>
                    {errors.subCategory && (
                      <Typography variant="caption" color="error">{errors.subCategory}</Typography>
                    )}
                  </FormControl>
                </Grid>

                <Grid item xs={12} sm={6} md={3}>
                  <FormControl fullWidth>
                    <InputLabel>Sub-Subcategory</InputLabel>
                    <Select
                      value={productData.subSubCategory}
                      onChange={(e) => setProductData((prev) => ({ ...prev, subSubCategory: e.target.value }))}
                      label="Sub-Subcategory"
                      disabled={!productData.subCategory}
                    >
                      <MenuItem value="">Choose a sub-subcategory</MenuItem>
                      {subSubcategories.map((ssc) => (
                        <MenuItem key={ssc.slug} value={ssc.slug}>
                          {ssc.name}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12} sm={6} md={3}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Autocomplete
                      freeSolo
                      options={brands?.map((b) => b.name) || []}
                      value={productData.brand}
                      onInputChange={(event, newInputValue) => {
                        setProductData((prev) => ({ ...prev, brand: newInputValue || "" }));
                      }}
                      sx={{ flexGrow: 1 }}
                      renderInput={(params) => (
                        <TextField
                          {...params}
                          label="Brand (Optional)"
                          error={!!errors.brand}
                          helperText={errors.brand}
                        />
                      )}
                    />
                    <Tooltip title="Add New Brand">
                      <IconButton 
                        onClick={() => setBrandModalOpen(true)} 
                        color="primary" 
                        sx={{ border: '1px solid', borderColor: 'divider', height: 56, width: 56, borderRadius: 2 }}
                      >
                        <AiOutlinePlus />
                      </IconButton>
                    </Tooltip>
                  </Box>
                </Grid>
              </Grid>
            </Paper>
          </Grid>

          {/* Price & Stock */}
          <Grid item xs={12}>
            <Paper elevation={0} sx={{ p: 3, borderRadius: 3, bgcolor: "white", border: "1px solid", borderColor: "grey.100" }}>
              <SectionHeader icon={AiOutlineDollar} title="Pricing & Stock" />
              <Divider sx={{ mb: 3 }} />

              <Grid container spacing={2}>
                <Grid item xs={12} sm={4}>
                  <TextField
                    fullWidth
                    label="Original Price (₦)"
                    name="originalPrice"
                    type="number"
                    value={productData.originalPrice}
                    onChange={handleInputChange}
                    error={!!errors.originalPrice}
                    helperText={errors.originalPrice}
                    required
                    InputProps={{ startAdornment: <InputAdornment position="start">₦</InputAdornment> }}
                  />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField
                    fullWidth
                    label="Discount Price (₦)"
                    name="discountPrice"
                    type="number"
                    value={productData.discountPrice}
                    onChange={handleInputChange}
                    error={!!errors.discountPrice}
                    helperText={errors.discountPrice}
                    InputProps={{ startAdornment: <InputAdornment position="start">₦</InputAdornment> }}
                  />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField
                    fullWidth
                    label="Stock Quantity"
                    name="stock"
                    type="number"
                    value={productData.stock}
                    onChange={handleInputChange}
                    error={!!errors.stock}
                    helperText={errors.stock}
                    required
                  />
                </Grid>
              </Grid>
            </Paper>
          </Grid>

          {/* Attributes */}
          {categoryAttributes[productData.mainCategory]?.length > 0 && (
            <Grid item xs={12}>
              <Paper elevation={0} sx={{ p: 3, borderRadius: 3, bgcolor: "white", border: "1px solid", borderColor: "grey.100" }}>
                <SectionHeader icon={AiOutlineTag} title="Product Attributes" />
                <Divider sx={{ mb: 3 }} />
                <Grid container spacing={2}>
                  {categoryAttributes[productData.mainCategory].map((attr) => (
                    <Grid item xs={12} sm={6} md={4} key={attr}>
                      <TextField
                        fullWidth
                        label={attr.charAt(0).toUpperCase() + attr.slice(1)}
                        name={attr}
                        value={productData.attributes[attr] || ""}
                        onChange={handleAttributeChange}
                      />
                    </Grid>
                  ))}
                </Grid>
              </Paper>
            </Grid>
          )}

          {/* Images */}
          <Grid item xs={12}>
            <Paper elevation={0} sx={{ p: 3, borderRadius: 3, bgcolor: "white", border: "1px solid", borderColor: "grey.100" }}>
              <SectionHeader icon={AiOutlinePicture} title="Product Images" />
              <Divider sx={{ mb: 3 }} />

              <Box
                sx={{
                  border: "1px dashed",
                  borderColor: errors.images ? "error.main" : "grey.400",
                  borderRadius: 2,
                  p: 2,
                  mb: 2,
                  textAlign: "center",
                }}
              >
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleImageChange}
                  style={{ display: "none" }}
                  id="image-upload"
                />
                <label htmlFor="image-upload">
                  <Button variant="outlined" component="span" startIcon={<AiOutlineUpload />}>
                    Upload Images
                  </Button>
                </label>
                {errors.images && (
                  <Typography variant="caption" color="error" display="block" sx={{ mt: 1 }}>
                    {errors.images}
                  </Typography>
                )}
                <Typography variant="caption" color="text.secondary" display="block">
                  You can select multiple images (JPEG, PNG, WEBP) – max 10 images
                </Typography>
              </Box>

              {imagePreviews.length > 0 && (
                <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(100px, 1fr))", gap: 2 }}>
                  {imagePreviews.map((src, idx) => (
                    <Box key={idx} sx={{ position: "relative", aspectRatio: "1/1" }}>
                      <Image
                        src={src}
                        alt={`Preview ${idx}`}
                        fill
                        style={{ objectFit: "cover", borderRadius: 8 }}
                        unoptimized
                      />
                      <IconButton
                        size="small"
                        sx={{ position: "absolute", top: -8, right: -8, bgcolor: "white", boxShadow: 1 }}
                        onClick={() => removeImage(idx)}
                      >
                        <AiOutlineDelete size={16} />
                      </IconButton>
                    </Box>
                  ))}
                </Box>
              )}
            </Paper>
          </Grid>

          {/* Featured Product Switch */}
          <Grid item xs={12}>
            <Paper elevation={0} sx={{ p: 3, borderRadius: 3, bgcolor: "white", border: "1px solid", borderColor: "grey.100" }}>
              <SectionHeader icon={AiOutlineStar} title="Featured" />
              <Divider sx={{ mb: 3 }} />
              <FormControlLabel
                control={
                  <Switch
                    checked={productData.isFeatured}
                    onChange={handleIsFeaturedChange}
                    color="primary"
                  />
                }
                label="Feature this product"
              />
              <Typography variant="caption" color="text.secondary" display="block">
                Featured products appear prominently in your store
              </Typography>
            </Paper>
          </Grid>

          {/* Submit Button */}
          <Grid item xs={12}>
            <Box sx={{ display: "flex", justifyContent: "center" }}>
              <Button
                type="submit"
                variant="contained"
                size="large"
                disabled={loading}
                startIcon={loading ? <CircularProgress size={20} /> : <AiOutlinePlus />}
                sx={{
                  py: 1.5,
                  px: 4,
                  borderRadius: 2,
                  textTransform: "none",
                  fontSize: "1rem",
                  fontWeight: 600,
                  width: { xs: "100%", sm: "auto" },
                }}
              >
                {loading ? "Creating..." : "Create Product"}
              </Button>
            </Box>
          </Grid>
        </Grid>
      </form>

      {/* Create Brand Modal */}
      <Dialog open={brandModalOpen} onClose={() => setBrandModalOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Add New Brand</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={3} sx={{ mt: 1 }}>
            <TextField
              label="Brand Name"
              required
              fullWidth
              value={newBrand.name}
              onChange={(e) => setNewBrand((prev) => ({ ...prev, name: e.target.value }))}
            />
            <TextField
              label="Description (Optional)"
              multiline
              rows={3}
              fullWidth
              value={newBrand.description}
              onChange={(e) => setNewBrand((prev) => ({ ...prev, description: e.target.value }))}
            />
            <Box>
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                Brand Logo (Optional)
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Button
                  variant="outlined"
                  component="label"
                  startIcon={<AiOutlineUpload />}
                >
                  Upload Logo
                  <input
                    type="file"
                    hidden
                    accept="image/*"
                    onChange={handleBrandLogoUpload}
                  />
                </Button>
                {newBrand.logo && (
                  <Box
                    component="img"
                    src={newBrand.logo}
                    alt="Brand Logo Preview"
                    sx={{ width: 60, height: 60, objectFit: 'contain', borderRadius: 1, border: '1px solid', borderColor: 'divider' }}
                  />
                )}
              </Box>
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setBrandModalOpen(false)} color="inherit" disabled={newBrandLoading}>
            Cancel
          </Button>
          <Button 
            onClick={handleCreateBrand} 
            variant="contained" 
            disabled={newBrandLoading || !newBrand.name.trim()}
          >
            {newBrandLoading ? "Creating..." : "Create Brand"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default CreateProduct;