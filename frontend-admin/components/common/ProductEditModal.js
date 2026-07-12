import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const FormInput = ({ label, name, value, onChange, type = "text", ...props }) => (
  <div className="grid gap-2 mt-4">
    <Label htmlFor={name}>{label}</Label>
    <Input
      id={name}
      name={name}
      type={type}
      value={value}
      onChange={onChange}
      {...props}
    />
  </div>
);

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
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="sm:max-w-[900px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-semibold">{getTitle()}</DialogTitle>
        </DialogHeader>

        <div className="py-4">
          {/* Customer */}
          {isCustomerEdit && (
            <>
              <FormInput label="Name" name="name" value={data.name || ""} onChange={onInputChange} />
              <FormInput label="Email" name="email" value={data.email || ""} onChange={onInputChange} />
              <FormInput label="Phone Number" name="phoneNumber" value={data.phoneNumber || ""} onChange={onInputChange} />

              {/* Dropdown for selecting an address */}
              {data.addresses && data.addresses.length > 0 && (
                <div className="grid gap-2 mt-4">
                  <Label htmlFor="selectedAddress">Select Address</Label>
                  <Select
                    value={data.selectedAddress || data.addresses[0]._id}
                    onValueChange={(value) => onInputChange({ target: { name: "selectedAddress", value } })}
                  >
                    <SelectTrigger id="selectedAddress">
                      <SelectValue placeholder="Select Address" />
                    </SelectTrigger>
                    <SelectContent>
                      {data.addresses.map((address) => (
                        <SelectItem key={address._id} value={address._id}>
                          {address.addressType || "No Type"} - {address.street},{" "}
                          {address.city}, {address.zipCode}, {address.country}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {data.selectedAddress && (
                <div>
                  {data.addresses.map((address, index) =>
                    address._id === data.selectedAddress ? (
                      <div key={address._id} className="mt-4 p-4 border rounded-md space-y-4">
                        <FormInput label="Address Type" name={`addressType_${index}`} value={address.addressType || ""} onChange={onInputChange} />
                        <FormInput label="Street" name={`street_${index}`} value={address.street || ""} onChange={onInputChange} />
                        <FormInput label="City" name={`city_${index}`} value={address.city || ""} onChange={onInputChange} />
                        <FormInput label="Postal Code" name={`postalCode_${index}`} value={address.zipCode || ""} onChange={onInputChange} />
                        <FormInput label="Country" name={`country_${index}`} value={address.country || ""} onChange={onInputChange} />
                      </div>
                    ) : null
                  )}
                </div>
              )}
            </>
          )}

          {/* Order */}
          {isOrderEdit && (
            <>
              <FormInput label="Customer Full Name" name="shippingAddress.fullName" value={data.shippingAddress?.fullName || ""} onChange={onInputChange} />
              <FormInput label="Shipping Address" name="shippingAddress.address" value={data.shippingAddress?.address || ""} onChange={onInputChange} />
              <FormInput label="City" name="shippingAddress.city" value={data.shippingAddress?.city || ""} onChange={onInputChange} />
              <FormInput label="Postal Code" name="shippingAddress.postalCode" value={data.shippingAddress?.postalCode || ""} onChange={onInputChange} />
              <FormInput label="Country" name="shippingAddress.country" value={data.shippingAddress?.country || ""} onChange={onInputChange} />
              <FormInput label="Total Amount" name="totalAmount" type="number" value={data.totalAmount || ""} onChange={onInputChange} />

              <div className="grid gap-2 mt-4">
                <Label htmlFor="paymentInfo.method">Payment Method</Label>
                <Select
                  value={data.paymentInfo?.method || undefined}
                  onValueChange={(value) => onInputChange({ target: { name: "paymentInfo.method", value } })}
                >
                  <SelectTrigger id="paymentInfo.method">
                    <SelectValue placeholder="Payment Method" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cash-on-delivery">Cash on Delivery</SelectItem>
                    <SelectItem value="credit-card">Credit Card</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-2 mt-4">
                <Label htmlFor="paymentInfo.status">Payment Status</Label>
                <Select
                  value={data.paymentInfo?.status || undefined}
                  onValueChange={(value) => onInputChange({ target: { name: "paymentInfo.status", value } })}
                >
                  <SelectTrigger id="paymentInfo.status">
                    <SelectValue placeholder="Payment Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Pending">Pending</SelectItem>
                    <SelectItem value="Completed">Completed</SelectItem>
                    <SelectItem value="Failed">Failed</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-2 mt-4">
                <Label htmlFor="status">Order Status</Label>
                <Select
                  value={data.status || undefined}
                  onValueChange={(value) => onInputChange({ target: { name: "status", value } })}
                >
                  <SelectTrigger id="status">
                    <SelectValue placeholder="Order Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="processing">Processing</SelectItem>
                    <SelectItem value="shipped">Shipped</SelectItem>
                    <SelectItem value="delivered">Delivered</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </>
          )}

          {/* Vendor */}
          {isVendorEdit && (
            <>
              <FormInput label="Vendor Name" name="name" value={data.name || ""} onChange={onInputChange} />
              <FormInput label="Email" name="email" value={data.email || ""} onChange={onInputChange} />
              <FormInput label="Contact Number" name="phoneNumber" value={data.phoneNumber || ""} onChange={onInputChange} />
            </>
          )}

          {/* Category */}
          {isCategoryEdit && (
            <>
              <FormInput label="Category Name" name="name" value={data.name || ""} onChange={onInputChange} />
              <FormInput label="Category Slug" name="slug" value={data.slug || ""} onChange={onInputChange} />
              <FormInput label="Image URL" name="imageUrl" value={data.imageUrl || ""} onChange={onInputChange} />
            </>
          )}

          {/* Coupon */}
          {isCouponEdit && (
            <>
              <FormInput label="Coupon Name" name="name" value={data.name || ""} onChange={onInputChange} />
              <FormInput label="Discount" name="value" type="number" value={data.value || ""} onChange={onInputChange} />

              <div className="grid gap-2 mt-4">
                <Label htmlFor="type">Type</Label>
                <Select
                  value={data.type || undefined}
                  onValueChange={(value) => onInputChange({ target: { name: "type", value } })}
                >
                  <SelectTrigger id="type">
                    <SelectValue placeholder="Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Purchase">Purchase</SelectItem>
                    <SelectItem value="Delivery">Delivery</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <FormInput label="Validity Start" name="validityStart" type="date" value={data.validityStart || ""} onChange={onInputChange} />
              <FormInput label="Validity End" name="validityEnd" type="date" value={data.validityEnd || ""} onChange={onInputChange} />

              <div className="grid gap-2 mt-4">
                <Label htmlFor="status">Status</Label>
                <Select
                  value={data.status || undefined}
                  onValueChange={(value) => onInputChange({ target: { name: "status", value } })}
                >
                  <SelectTrigger id="status">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </>
          )}

          {/* Product Data */}
          {!isOrderEdit && !isCustomerEdit && !isVendorEdit && !isCategoryEdit && !isCouponEdit && (
            <>
              <FormInput label="Name" name="name" value={data?.name || ""} onChange={onInputChange} />
              <FormInput label="Original Price" name="originalPrice" type="number" value={data?.originalPrice || ""} onChange={onInputChange} />
              <FormInput label="Discount Price" name="discountPrice" type="number" value={data?.discountPrice || ""} onChange={onInputChange} />
              <FormInput label="Stock" name="stock" type="number" value={data?.stock || ""} onChange={onInputChange} />

              <div className="grid gap-2 mt-4">
                <Label htmlFor="brand">Brand (Optional)</Label>
                <Input
                  id="brand"
                  name="brand"
                  list="brand-options"
                  value={selectedBrand || ""}
                  onChange={(e) => handleBrandChange({ target: { name: "brand", value: e.target.value || "" } })}
                />
                <datalist id="brand-options">
                  {brands?.map((b) => (
                    <option key={b.name} value={b.name} />
                  ))}
                </datalist>
              </div>

              <div className="grid gap-2 mt-4">
                <Label htmlFor="mainCategory">Main Category</Label>
                <Select
                  value={mainCategory || undefined}
                  onValueChange={(value) => handleCategoryChange({ target: { name: "mainCategory", value } })}
                >
                  <SelectTrigger id="mainCategory">
                    <SelectValue placeholder="Main Category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories && categories.map((category) => (
                      <SelectItem key={category._id} value={category._id}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-2 mt-4">
                <Label htmlFor="subCategory">Sub Category</Label>
                <Select
                  disabled={!mainCategory}
                  value={subCategory || undefined}
                  onValueChange={(value) => handleSubCategoryChange({ target: { name: "subCategory", value } })}
                >
                  <SelectTrigger id="subCategory">
                    <SelectValue placeholder="Sub Category" />
                  </SelectTrigger>
                  <SelectContent>
                    {subcategories && subcategories.map((subcategory) => (
                      <SelectItem key={subcategory._id} value={subcategory._id}>
                        {subcategory.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-2 mt-4">
                <Label htmlFor="subSubCategory">Sub Sub Category</Label>
                <Select
                  disabled={!subCategory}
                  value={subSubCategory || undefined}
                  onValueChange={(value) => handleSubSubCategoryChange({ target: { name: "subSubCategory", value } })}
                >
                  <SelectTrigger id="subSubCategory">
                    <SelectValue placeholder="Sub Sub Category" />
                  </SelectTrigger>
                  <SelectContent>
                    {subSubcategories && subSubcategories.map((subSubcategory) => (
                      <SelectItem key={subSubcategory._id} value={subSubcategory._id}>
                        {subSubcategory.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </>
          )}
        </div>

        <DialogFooter>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={onSave} variant="default">
            Save Changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default EditProductModal;