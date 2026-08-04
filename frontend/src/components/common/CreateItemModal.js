import React from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  MenuItem,
  Grid,
  Typography,
} from "@mui/material";
import { categoryAttributes } from "@/lib/categoryAttributes";

const CreateItemModal = ({
  open,
  onClose,
  newItem,
  onInputChange,
  onAttributeChange,
  onVariantChange,
  onAddVariant,
  onRemoveVariant,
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
  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      // remove maxWidth – we control width via PaperProps
      PaperProps={{
        sx: {
          bgcolor: 'background.paper', // solid background
          borderRadius: 2,
          m: 1,
          width: {
            xs: '95%',
            sm: '80%',
            md: '600px',
          },
          maxWidth: '100%',
        },
      }}
    >
      <DialogTitle
        sx={{
          fontSize: { xs: '1rem', sm: '1.25rem' },
          fontWeight: 600,
          p: { xs: 2, sm: 3 },
          pb: 0,
        }}
      >
        {isSale ? "Create Sale" : "Create Product"}
      </DialogTitle>
      <DialogContent
        sx={{
          p: { xs: 2, sm: 3 },
          pt: 1,
        }}
      >
        <Grid container spacing={{ xs: 1, sm: 2 }}>
          <Grid item xs={12}>
            <TextField
              label="Name"
              name="name"
              value={newItem.name}
              onChange={onInputChange}
              fullWidth
              size="small"
              margin="dense"
              sx={{ fontSize: { xs: '0.875rem', sm: '1rem' } }}
            />
          </Grid>
          <Grid item xs={12}>
            <TextField
              label="Description"
              name="description"
              value={newItem.description}
              onChange={onInputChange}
              fullWidth
              size="small"
              margin="dense"
              multiline
              rows={2}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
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
              size="small"
              margin="dense"
            >
              {categories.map((cat) => (
                <MenuItem key={cat._id} value={cat.slug}>
                  {cat.name}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={12} sm={6}>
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
              size="small"
              margin="dense"
              disabled={!newItem.mainCategory}
            >
              {subcategories.map((subcat) => (
                <MenuItem key={subcat._id} value={subcat.slug}>
                  {subcat.name}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              select
              label="Sub-Sub"
              name="subSubCategory"
              value={newItem.subSubCategory}
              onChange={(e) => {
                onInputChange(e);
                handleSubSubCategoryChange(e);
              }}
              fullWidth
              size="small"
              margin="dense"
              disabled={!newItem.subCategory}
            >
              {subSubcategories.map((subsub) => (
                <MenuItem key={subsub._id} value={subsub.slug}>
                  {subsub.name}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              select
              label="Brand"
              name="brand"
              value={selectedBrand || ""}
              onChange={(e) => {
                onInputChange(e);
                handleBrandChange(e);
              }}
              fullWidth
              size="small"
              margin="dense"
            >
              {brands.map((brand) => (
                <MenuItem key={brand.id} value={brand.name}>
                  {brand.name}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              select
              label="Vendor"
              name="vendorId"
              value={newItem.vendorId}
              onChange={onInputChange}
              fullWidth
              size="small"
              margin="dense"
            >
              {vendors.map((vendor) => (
                <MenuItem key={vendor._id} value={vendor._id}>
                  {vendor.name}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              label="Stock"
              name="stock"
              type="number"
              value={newItem.stock}
              onChange={onInputChange}
              fullWidth
              size="small"
              margin="dense"
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              label="Orig. Price"
              name="originalPrice"
              type="number"
              value={newItem.originalPrice}
              onChange={onInputChange}
              fullWidth
              size="small"
              margin="dense"
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              label="Disc. Price"
              name="discountPrice"
              type="number"
              value={newItem.discountPrice}
              onChange={onInputChange}
              fullWidth
              size="small"
              margin="dense"
            />
          </Grid>

          {/* Attributes */}
          {categoryAttributes[newItem.mainCategory]?.map((attribute) => (
            <Grid item xs={12} sm={6} key={attribute}>
              <TextField
                label={attribute.charAt(0).toUpperCase() + attribute.slice(1)}
                name={attribute}
                value={newItem.attributes?.[attribute] || ""}
                onChange={onAttributeChange}
                fullWidth
                size="small"
                margin="dense"
              />
            </Grid>
          ))}

          {/* Variants */}
          {onVariantChange && onAddVariant && onRemoveVariant && (
            <Grid item xs={12}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', marginTop: '16px' }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>Product Variants (Optional)</Typography>
                <Button size="small" variant="outlined" onClick={onAddVariant}>+ Add Variant</Button>
              </div>
              {(!newItem.variants || newItem.variants.length === 0) ? (
                <Typography variant="caption" color="textSecondary">No variants added. Base price/stock will be used.</Typography>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {newItem.variants.map((variant, idx) => (
                    <div key={idx} style={{ display: 'flex', gap: '8px', alignItems: 'center', padding: '8px', border: '1px solid #eee', borderRadius: '4px', backgroundColor: '#fafafa', flexWrap: 'wrap' }}>
                      <TextField
                        label="Size"
                        value={variant.size}
                        onChange={(e) => onVariantChange(idx, 'size', e.target.value)}
                        size="small"
                        sx={{ flex: '1 1 60px' }}
                      />
                      <TextField
                        label="Color"
                        value={variant.color}
                        onChange={(e) => onVariantChange(idx, 'color', e.target.value)}
                        size="small"
                        sx={{ flex: '1 1 80px' }}
                      />
                      <input
                        type="color"
                        value={variant.colorHex || "#000000"}
                        onChange={(e) => onVariantChange(idx, 'colorHex', e.target.value)}
                        style={{ height: '40px', width: '40px', padding: '2px' }}
                      />
                      <TextField
                        label="Price (₦)"
                        type="number"
                        value={variant.amount}
                        onChange={(e) => onVariantChange(idx, 'amount', e.target.value)}
                        size="small"
                        sx={{ flex: '1 1 80px' }}
                      />
                      <TextField
                        label="Stock"
                        type="number"
                        value={variant.quantity}
                        onChange={(e) => onVariantChange(idx, 'quantity', e.target.value)}
                        size="small"
                        sx={{ flex: '1 1 60px' }}
                      />
                      <Button color="error" onClick={() => onRemoveVariant(idx)} size="small" sx={{ minWidth: '40px', p: 1 }}>X</Button>
                    </div>
                  ))}
                </div>
              )}
            </Grid>
          )}

          {/* File input */}
          <Grid item xs={12}>
            <input
              type="file"
              name="images"
              multiple
              accept="image/*"
              onChange={handleFileChange}
              style={{
                fontSize: 'clamp(0.75rem, 1.5vw, 0.875rem)',
                width: '100%',
                padding: '4px 0',
              }}
            />
          </Grid>

          {/* Sale fields */}
          {isSale && (
            <>
              <Grid item xs={12} sm={6}>
                <TextField
                  label="Sale Start"
                  name="saleStart"
                  type="date"
                  value={newItem.saleStart || ""}
                  onChange={onInputChange}
                  fullWidth
                  size="small"
                  margin="dense"
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  label="Sale End"
                  name="saleEnd"
                  type="date"
                  value={newItem.saleEnd || ""}
                  onChange={onInputChange}
                  fullWidth
                  size="small"
                  margin="dense"
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
            </>
          )}
        </Grid>
      </DialogContent>
      <DialogActions
        sx={{
          p: { xs: 1.5, sm: 2 },
          pt: 0,
          gap: 0.5,
        }}
      >
        <Button
          onClick={onClose}
          size="small"
          color="secondary"
          sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}
        >
          Cancel
        </Button>
        <Button
          onClick={onSave}
          variant="contained"
          color="primary"
          size="small"
          sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}
        >
          {isSale ? "Create Sale" : "Create"}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default CreateItemModal;