import React, { useState } from "react";
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, TextField, MenuItem, Autocomplete, Box, Tooltip, IconButton, Stack, Typography } from "@mui/material";
import { AiOutlinePlus, AiOutlineUpload } from "react-icons/ai";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";
import { createBrand } from "@/redux/brandSlice";
import { categoryAttributes } from "@/lib/categoryAttributes";

const CreateItemModal = ({
  open,
  onClose,
  newItem,              
  onInputChange,
  onAttributeChange,   
  onSave,
  selectedBrand,
  categories = [],
  subcategories = [],
  subSubcategories = [],
  brands = [],
  vendors = [],
  handleCategoryChange,
  handleSubCategoryChange,
  handleSubSubCategoryChange,
  handleBrandChange,
  handleFileChange,
  isSale = false,        
}) => {
  const dispatch = useDispatch();
  const [brandModalOpen, setBrandModalOpen] = useState(false);
  const [newBrand, setNewBrand] = useState({ name: "", description: "", logo: "" });
  const [newBrandLoading, setNewBrandLoading] = useState(false);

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
      handleBrandChange({ target: { name: "brand", value: res.name } });
      setBrandModalOpen(false);
      setNewBrand({ name: "", description: "", logo: "" });
    } catch (err) {
      toast.error(err || "Failed to create brand");
    } finally {
      setNewBrandLoading(false);
    }
  };

  return (
    <React.Fragment>
      <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
        <DialogTitle>{isSale ? "Create Sale Product" : "Create Product"}</DialogTitle>
        <DialogContent>
          <TextField
            label="Name"
            name="name"
            value={newItem.name}
            onChange={onInputChange}
            fullWidth
            margin="normal"
          />
          <TextField
            label="Description"
            name="description"
            value={newItem.description}
            onChange={onInputChange}
            fullWidth
            margin="normal"
          />
          <TextField
            select
            label="Main Category"
            name="mainCategory"
            value={newItem.mainCategory}
            onChange={(e) => {
              onInputChange(e);
              handleCategoryChange(e);
            }}
            fullWidth
            margin="normal"
          >
            {categories.map((cat) => (
              <MenuItem key={cat._id} value={cat._id}>
                {cat.name}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            label="Sub Category"
            name="subCategory"
            value={newItem.subCategory}
            onChange={(e) => {
              onInputChange(e);
              handleSubCategoryChange(e);
            }}
            fullWidth
            margin="normal"
            disabled={!newItem.mainCategory}
          >
            {subcategories.map((subcat) => (
              <MenuItem key={subcat._id} value={subcat._id}>
                {subcat.name}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            label="Sub Sub Category"
            name="subSubCategory"
            value={newItem.subSubCategory}
            onChange={(e) => {
              onInputChange(e);
              handleSubSubCategoryChange(e);
            }}
            fullWidth
            margin="normal"
            disabled={!newItem.subCategory}
          >
            {subSubcategories.map((subsub) => (
              <MenuItem key={subsub._id} value={subsub._id}>
                {subsub.name}
              </MenuItem>
            ))}
          </TextField>
          
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Autocomplete
              freeSolo
              options={brands?.map((b) => b.name) || []}
              value={selectedBrand || ""}
              onInputChange={(event, newInputValue) => {
                const e = { target: { name: "brand", value: newInputValue || "" } };
                onInputChange(e);
                handleBrandChange(e);
              }}
              sx={{ flexGrow: 1 }}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Brand (Optional)"
                  name="brand"
                  fullWidth
                  margin="normal"
                />
              )}
            />
            <Tooltip title="Add New Brand">
              <IconButton 
                onClick={() => setBrandModalOpen(true)} 
                color="primary" 
                sx={{ border: '1px solid', borderColor: 'divider', height: 56, width: 56, borderRadius: 2, mt: 1 }}
              >
                <AiOutlinePlus />
              </IconButton>
            </Tooltip>
          </Box>

          {/* Vendor Dropdown */}
          <TextField
            select
            label="Vendor"
            name="vendorId"
            value={newItem.vendorId}
            onChange={onInputChange}
            fullWidth
            margin="normal"
          >
            {vendors.map((vendor) => (
              <MenuItem key={vendor._id} value={vendor._id}>
                {vendor.name}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            label="Stock"
            name="stock"
            type="number"
            value={newItem.stock}
            onChange={onInputChange}
            fullWidth
            margin="normal"
          />
          <TextField
            label="Original Price"
            name="originalPrice"
            type="number"
            value={newItem.originalPrice}
            onChange={onInputChange}
            fullWidth
            margin="normal"
          />
          <TextField
            label="Discount Price"
            name="discountPrice"
            type="number"
            value={newItem.discountPrice}
            onChange={onInputChange}
            fullWidth
            margin="normal"
          />
          {/* Render product attributes dynamically */}
          {categoryAttributes[newItem.mainCategory]?.map((attribute) => (
            <TextField
              key={attribute}
              label={attribute.charAt(0).toUpperCase() + attribute.slice(1)}
              name={attribute}
              value={newItem.attributes?.[attribute] || ""}
              onChange={onAttributeChange}
              fullWidth
              margin="normal"
            />
          ))}
          {/* File Input for Images */}
          <input
            type="file"
            name="images"
            multiple
            accept="image/*"
            onChange={handleFileChange}
          />
          {/* Additional Sale-specific Fields */}
          {isSale && (
            <React.Fragment>
              <TextField
                label="Sale Start"
                name="saleStart"
                type="date"
                value={newItem.saleStart || ""}
                onChange={onInputChange}
                fullWidth
                margin="normal"
                InputLabelProps={{ shrink: true }}
              />
              <TextField
                label="Sale End"
                name="saleEnd"
                type="date"
                value={newItem.saleEnd || ""}
                onChange={onInputChange}
                fullWidth
                margin="normal"
                InputLabelProps={{ shrink: true }}
              />
            </React.Fragment>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} color="secondary">
            Cancel
          </Button>
          <Button onClick={onSave} variant="contained" color="primary">
            {isSale ? "Create Sale Product" : "Create Product"}
          </Button>
        </DialogActions>
      </Dialog>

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
    </React.Fragment>
  );
};

export default CreateItemModal;
