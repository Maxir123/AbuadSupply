import React from "react";
import {
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
  MenuItem,
  Button,
  Autocomplete,
  Grid,
} from "@mui/material";

const EditProductModal = ({
  open,
  onClose,
  data,
  onInputChange,
  onSave,
  mainCategory,
  subCategory,
  subSubCategory,
  selectedBrand,
  categories,
  subcategories,
  subSubcategories,
  brands,
  handleCategoryChange,
  handleSubCategoryChange,
  handleSubSubCategoryChange,
  handleBrandChange,
  isOrderEdit,
  isVendorEdit,
  isCustomerEdit,
  isCategoryEdit,
  isCouponEdit,
}) => {
  const getTitle = () => {
    if (isOrderEdit) return "Edit Order";
    if (isCustomerEdit) return "Edit Customer";
    if (isVendorEdit) return "Edit Vendor";
    if (isCategoryEdit) return "Edit Category";
    if (isCouponEdit) return "Edit Coupon";
    return "Edit Product";
  };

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
        {getTitle()}
      </DialogTitle>
      <DialogContent
        sx={{
          p: { xs: 2, sm: 3 },
          pt: 1,
        }}
      >
        <Grid container spacing={{ xs: 1, sm: 2 }}>
          {/* Customer Edit */}
          {isCustomerEdit && (
            <>
              <Grid item xs={12}>
                <TextField label="Name" name="name" value={data.name || ""} onChange={onInputChange} fullWidth size="small" margin="dense" />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField label="Email" name="email" value={data.email || ""} onChange={onInputChange} fullWidth size="small" margin="dense" />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField label="Phone" name="phoneNumber" value={data.phoneNumber || ""} onChange={onInputChange} fullWidth size="small" margin="dense" />
              </Grid>
              {data.addresses?.length > 0 && (
                <>
                  <Grid item xs={12}>
                    <TextField
                      select
                      label="Select Address"
                      name="selectedAddress"
                      value={data.selectedAddress || data.addresses[0]?._id || ""}
                      onChange={onInputChange}
                      fullWidth
                      size="small"
                      margin="dense"
                    >
                      {data.addresses.map((addr) => (
                        <MenuItem key={addr._id} value={addr._id}>
                          {addr.addressType || "Address"} - {addr.street}, {addr.city}
                        </MenuItem>
                      ))}
                    </TextField>
                  </Grid>
                  {data.selectedAddress && data.addresses.find(a => a._id === data.selectedAddress) && (
                    <>
                      {["addressType", "street", "city", "zipCode", "country"].map((field) => (
                        <Grid item xs={12} sm={6} key={field}>
                          <TextField
                            label={field === "zipCode" ? "Postal Code" : field.charAt(0).toUpperCase() + field.slice(1)}
                            name={`${field}`}
                            value={data.addresses.find(a => a._id === data.selectedAddress)?.[field] || ""}
                            onChange={(e) => {
                              const addrIndex = data.addresses.findIndex(a => a._id === data.selectedAddress);
                              const updatedAddresses = [...data.addresses];
                              updatedAddresses[addrIndex] = { ...updatedAddresses[addrIndex], [field]: e.target.value };
                              onInputChange({
                                target: { name: "addresses", value: updatedAddresses }
                              });
                            }}
                            fullWidth
                            size="small"
                            margin="dense"
                          />
                        </Grid>
                      ))}
                    </>
                  )}
                </>
              )}
            </>
          )}

          {/* Order Edit */}
          {isOrderEdit && (
            <>
              <Grid item xs={12}>
                <TextField label="Full Name" name="shippingAddress.fullName" value={data.shippingAddress?.fullName || ""} onChange={onInputChange} fullWidth size="small" margin="dense" />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField label="Address" name="shippingAddress.address" value={data.shippingAddress?.address || ""} onChange={onInputChange} fullWidth size="small" margin="dense" />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField label="City" name="shippingAddress.city" value={data.shippingAddress?.city || ""} onChange={onInputChange} fullWidth size="small" margin="dense" />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField label="Postal Code" name="shippingAddress.postalCode" value={data.shippingAddress?.postalCode || ""} onChange={onInputChange} fullWidth size="small" margin="dense" />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField label="Country" name="shippingAddress.country" value={data.shippingAddress?.country || ""} onChange={onInputChange} fullWidth size="small" margin="dense" />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField label="Total" name="totalAmount" type="number" value={data.totalAmount || ""} onChange={onInputChange} fullWidth size="small" margin="dense" />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField select label="Payment Method" name="paymentInfo.method" value={data.paymentInfo?.method || ""} onChange={onInputChange} fullWidth size="small" margin="dense">
                  <MenuItem value="cash-on-delivery">Cash on Delivery</MenuItem>
                  <MenuItem value="credit-card">Credit Card</MenuItem>
                </TextField>
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField select label="Payment Status" name="paymentInfo.status" value={data.paymentInfo?.status || ""} onChange={onInputChange} fullWidth size="small" margin="dense">
                  <MenuItem value="Pending">Pending</MenuItem>
                  <MenuItem value="Completed">Completed</MenuItem>
                  <MenuItem value="Failed">Failed</MenuItem>
                </TextField>
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField select label="Order Status" name="status" value={data.status || ""} onChange={onInputChange} fullWidth size="small" margin="dense">
                  <MenuItem value="processing">Processing</MenuItem>
                  <MenuItem value="shipped">Shipped</MenuItem>
                  <MenuItem value="delivered">Delivered</MenuItem>
                  <MenuItem value="cancelled">Cancelled</MenuItem>
                </TextField>
              </Grid>
            </>
          )}

          {/* Vendor Edit */}
          {isVendorEdit && (
            <>
              <Grid item xs={12}>
                <TextField label="Vendor Name" name="name" value={data.name || ""} onChange={onInputChange} fullWidth size="small" margin="dense" />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField label="Email" name="email" value={data.email || ""} onChange={onInputChange} fullWidth size="small" margin="dense" />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField label="Phone" name="phoneNumber" value={data.phoneNumber || ""} onChange={onInputChange} fullWidth size="small" margin="dense" />
              </Grid>
            </>
          )}

          {/* Category Edit */}
          {isCategoryEdit && (
            <>
              <Grid item xs={12}>
                <TextField label="Category Name" name="name" value={data.name || ""} onChange={onInputChange} fullWidth size="small" margin="dense" />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField label="Slug" name="slug" value={data.slug || ""} onChange={onInputChange} fullWidth size="small" margin="dense" />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField label="Image URL" name="imageUrl" value={data.imageUrl || ""} onChange={onInputChange} fullWidth size="small" margin="dense" />
              </Grid>
            </>
          )}

          {/* Coupon Edit */}
          {isCouponEdit && (
            <>
              <Grid item xs={12} sm={6}>
                <TextField label="Coupon Code" name="name" value={data.name || ""} onChange={onInputChange} fullWidth size="small" margin="dense" />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField label="Discount" name="value" type="number" value={data.value || ""} onChange={onInputChange} fullWidth size="small" margin="dense" />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField select label="Type" name="type" value={data.type || ""} onChange={onInputChange} fullWidth size="small" margin="dense">
                  <MenuItem value="Purchase">Purchase</MenuItem>
                  <MenuItem value="Delivery">Delivery</MenuItem>
                </TextField>
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField label="Status" name="status" value={data.status || ""} onChange={onInputChange} fullWidth size="small" margin="dense" select>
                  <MenuItem value="active">Active</MenuItem>
                  <MenuItem value="inactive">Inactive</MenuItem>
                </TextField>
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField label="Valid From" name="validityStart" type="date" value={data.validityStart || ""} onChange={onInputChange} fullWidth size="small" margin="dense" InputLabelProps={{ shrink: true }} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField label="Valid To" name="validityEnd" type="date" value={data.validityEnd || ""} onChange={onInputChange} fullWidth size="small" margin="dense" InputLabelProps={{ shrink: true }} />
              </Grid>
            </>
          )}

          {/* Product Edit (default) */}
          {!isOrderEdit && !isCustomerEdit && !isVendorEdit && !isCategoryEdit && !isCouponEdit && (
            <>
              <Grid item xs={12}>
                <TextField label="Name" name="name" value={data?.name || ""} onChange={onInputChange} fullWidth size="small" margin="dense" />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField label="Orig. Price" name="originalPrice" type="number" value={data?.originalPrice || ""} onChange={onInputChange} fullWidth size="small" margin="dense" />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField label="Disc. Price" name="discountPrice" type="number" value={data?.discountPrice || ""} onChange={onInputChange} fullWidth size="small" margin="dense" />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField label="Stock" name="stock" type="number" value={data?.stock || ""} onChange={onInputChange} fullWidth size="small" margin="dense" />
              </Grid>
              <Grid item xs={12} sm={6}>
                <Autocomplete
                  freeSolo
                  options={brands?.map((b) => b.name) || []}
                  value={selectedBrand || ""}
                  onInputChange={(event, newInputValue) => {
                    handleBrandChange({ target: { name: "brand", value: newInputValue || "" } });
                  }}
                  renderInput={(params) => (
                    <TextField {...params} label="Brand (Optional)" name="brand" fullWidth size="small" margin="dense" />
                  )}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField select label="Main Category" name="mainCategory" value={mainCategory || ""} onChange={handleCategoryChange} fullWidth size="small" margin="dense">
                  {categories?.map((cat) => (
                    <MenuItem key={cat.slug} value={cat.slug}>{cat.name}</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField select label="Sub Category" name="subCategory" value={subCategory || ""} onChange={handleSubCategoryChange} fullWidth size="small" margin="dense" disabled={!mainCategory}>
                  {subcategories?.map((sub) => (
                    <MenuItem key={sub.slug} value={sub.slug}>{sub.name}</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12}>
                <TextField select label="Sub-Sub Category" name="subSubCategory" value={subSubCategory || ""} onChange={handleSubSubCategoryChange} fullWidth size="small" margin="dense" disabled={!subCategory}>
                  {subSubcategories?.map((subSub) => (
                    <MenuItem key={subSub.slug} value={subSub.slug}>{subSub.name}</MenuItem>
                  ))}
                </TextField>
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
          Save
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default EditProductModal;