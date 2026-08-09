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
  <div className="grid gap-0.5">
    <Label htmlFor={name} className="text-[8px] font-medium text-gray-700">{label}</Label>
    <Input
      id={name}
      name={name}
      type={type}
      value={value}
      onChange={onChange}
      className="h-6 text-[8px] px-1.5 rounded"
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
      <DialogContent className="max-w-sm p-2 max-h-[90vh] overflow-y-auto">
        <DialogHeader className="p-0">
          <DialogTitle className="text-[10px] font-bold">{getTitle()}</DialogTitle>
        </DialogHeader>

        <div className="py-1 grid gap-1.5">
          {/* ── Customer Edit ── */}
          {isCustomerEdit && (
            <>
              <FormInput label="Name" name="name" value={data.name || ""} onChange={onInputChange} />
              <FormInput label="Email" name="email" value={data.email || ""} onChange={onInputChange} />
              <FormInput label="Phone" name="phoneNumber" value={data.phoneNumber || ""} onChange={onInputChange} />

              {data.addresses && data.addresses.length > 0 && (
                <div className="grid gap-0.5">
                  <Label className="text-[8px] font-medium text-gray-700">Select Address</Label>
                  <Select
                    value={data.selectedAddress || data.addresses[0]._id}
                    onValueChange={(value) => onInputChange({ target: { name: "selectedAddress", value } })}
                  >
                    <SelectTrigger className="h-6 text-[8px] px-1.5 rounded">
                      <SelectValue placeholder="Select" />
                    </SelectTrigger>
                    <SelectContent>
                      {data.addresses.map((address) => (
                        <SelectItem key={address._id} value={address._id} className="text-[8px]">
                          {address.addressType || "No Type"} - {address.street}, {address.city}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {data.selectedAddress && data.addresses.find(a => a._id === data.selectedAddress) && (
                <div className="grid grid-cols-2 gap-1 p-1 border border-gray-100 rounded">
                  {["addressType", "street", "city", "zipCode", "country"].map((field) => (
                    <div key={field} className="col-span-1">
                      <Label className="text-[7px] font-medium text-gray-500">{field === "zipCode" ? "Postal" : field}</Label>
                      <Input
                        value={data.addresses.find(a => a._id === data.selectedAddress)?.[field] || ""}
                        onChange={(e) => {
                          const idx = data.addresses.findIndex(a => a._id === data.selectedAddress);
                          const updated = [...data.addresses];
                          updated[idx] = { ...updated[idx], [field]: e.target.value };
                          onInputChange({ target: { name: "addresses", value: updated } });
                        }}
                        className="h-6 text-[8px] px-1.5 rounded"
                      />
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* ── Order Edit ── */}
          {isOrderEdit && (
            <>
              <FormInput label="Full Name" name="shippingAddress.fullName" value={data.shippingAddress?.fullName || ""} onChange={onInputChange} />
              <FormInput label="Address" name="shippingAddress.address" value={data.shippingAddress?.address || ""} onChange={onInputChange} />
              <FormInput label="City" name="shippingAddress.city" value={data.shippingAddress?.city || ""} onChange={onInputChange} />
              <FormInput label="Postal" name="shippingAddress.postalCode" value={data.shippingAddress?.postalCode || ""} onChange={onInputChange} />
              <FormInput label="Country" name="shippingAddress.country" value={data.shippingAddress?.country || ""} onChange={onInputChange} />
              <FormInput label="Total" name="totalAmount" type="number" value={data.totalAmount || ""} onChange={onInputChange} />

              <div className="grid gap-0.5">
                <Label className="text-[8px] font-medium text-gray-700">Payment Method</Label>
                <Select
                  value={data.paymentInfo?.method || ""}
                  onValueChange={(value) => onInputChange({ target: { name: "paymentInfo.method", value } })}
                >
                  <SelectTrigger className="h-6 text-[8px] px-1.5 rounded">
                    <SelectValue placeholder="Method" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cash-on-delivery" className="text-[8px]">COD</SelectItem>
                    <SelectItem value="credit-card" className="text-[8px]">Card</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-0.5">
                <Label className="text-[8px] font-medium text-gray-700">Payment Status</Label>
                <Select
                  value={data.paymentInfo?.status || ""}
                  onValueChange={(value) => onInputChange({ target: { name: "paymentInfo.status", value } })}
                >
                  <SelectTrigger className="h-6 text-[8px] px-1.5 rounded">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Pending" className="text-[8px]">Pending</SelectItem>
                    <SelectItem value="Completed" className="text-[8px]">Done</SelectItem>
                    <SelectItem value="Failed" className="text-[8px]">Failed</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-0.5">
                <Label className="text-[8px] font-medium text-gray-700">Order Status</Label>
                <Select
                  value={data.status || ""}
                  onValueChange={(value) => onInputChange({ target: { name: "status", value } })}
                >
                  <SelectTrigger className="h-6 text-[8px] px-1.5 rounded">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="processing" className="text-[8px]">Processing</SelectItem>
                    <SelectItem value="shipped" className="text-[8px]">Shipped</SelectItem>
                    <SelectItem value="delivered" className="text-[8px]">Delivered</SelectItem>
                    <SelectItem value="cancelled" className="text-[8px]">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </>
          )}

          {/* ── Vendor Edit ── */}
          {isVendorEdit && (
            <>
              <FormInput label="Vendor Name" name="name" value={data.name || ""} onChange={onInputChange} />
              <FormInput label="Email" name="email" value={data.email || ""} onChange={onInputChange} />
              <FormInput label="Phone" name="phoneNumber" value={data.phoneNumber || ""} onChange={onInputChange} />
            </>
          )}

          {/* ── Category Edit ── */}
          {isCategoryEdit && (
            <>
              <FormInput label="Category Name" name="name" value={data.name || ""} onChange={onInputChange} />
              <FormInput label="Slug" name="slug" value={data.slug || ""} onChange={onInputChange} />
              <FormInput label="Image URL" name="imageUrl" value={data.imageUrl || ""} onChange={onInputChange} />
            </>
          )}

          {/* ── Coupon Edit ── */}
          {isCouponEdit && (
            <>
              <FormInput label="Coupon Code" name="name" value={data.name || ""} onChange={onInputChange} />
              <FormInput label="Discount" name="value" type="number" value={data.value || ""} onChange={onInputChange} />

              <div className="grid gap-0.5">
                <Label className="text-[8px] font-medium text-gray-700">Type</Label>
                <Select
                  value={data.type || ""}
                  onValueChange={(value) => onInputChange({ target: { name: "type", value } })}
                >
                  <SelectTrigger className="h-6 text-[8px] px-1.5 rounded">
                    <SelectValue placeholder="Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Purchase" className="text-[8px]">Purchase</SelectItem>
                    <SelectItem value="Delivery" className="text-[8px]">Delivery</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <FormInput label="Valid From" name="validityStart" type="date" value={data.validityStart || ""} onChange={onInputChange} />
              <FormInput label="Valid To" name="validityEnd" type="date" value={data.validityEnd || ""} onChange={onInputChange} />

              <div className="grid gap-0.5">
                <Label className="text-[8px] font-medium text-gray-700">Status</Label>
                <Select
                  value={data.status || ""}
                  onValueChange={(value) => onInputChange({ target: { name: "status", value } })}
                >
                  <SelectTrigger className="h-6 text-[8px] px-1.5 rounded">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active" className="text-[8px]">Active</SelectItem>
                    <SelectItem value="inactive" className="text-[8px]">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </>
          )}

          {/* ── Product Edit (default) ── */}
          {!isOrderEdit && !isCustomerEdit && !isVendorEdit && !isCategoryEdit && !isCouponEdit && (
            <>
              <FormInput label="Name" name="name" value={data?.name || ""} onChange={onInputChange} />
              <FormInput label="Orig. Price" name="originalPrice" type="number" value={data?.originalPrice || ""} onChange={onInputChange} />
              <FormInput label="Disc. Price" name="discountPrice" type="number" value={data?.discountPrice || ""} onChange={onInputChange} />
              <FormInput label="Stock" name="stock" type="number" value={data?.stock || ""} onChange={onInputChange} />

              <div className="grid gap-0.5">
                <Label className="text-[8px] font-medium text-gray-700">Brand (Optional)</Label>
                <Input
                  list="brand-options"
                  value={selectedBrand || ""}
                  onChange={(e) => handleBrandChange({ target: { name: "brand", value: e.target.value || "" } })}
                  className="h-6 text-[8px] px-1.5 rounded"
                />
                <datalist id="brand-options">
                  {brands?.map((b) => <option key={b.name} value={b.name} />)}
                </datalist>
              </div>

              <div className="grid gap-0.5">
                <Label className="text-[8px] font-medium text-gray-700">Main Category</Label>
                <Select
                  value={data?.mainCategory || undefined}
                  onValueChange={(value) => onInputChange({ target: { name: "mainCategory", value } })}
                >
                  <SelectTrigger className="h-6 text-[8px] px-1.5 rounded">
                    <SelectValue placeholder="Main" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories?.map((cat) => (
                      <SelectItem key={cat._id} value={cat._id} className="text-[8px]">{cat.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-0.5">
                <Label className="text-[8px] font-medium text-gray-700">Sub Category</Label>
                <Select
                  disabled={!data?.mainCategory}
                  value={data?.subCategory || undefined}
                  onValueChange={(value) => onInputChange({ target: { name: "subCategory", value } })}
                >
                  <SelectTrigger className="h-6 text-[8px] px-1.5 rounded">
                    <SelectValue placeholder="Sub" />
                  </SelectTrigger>
                  <SelectContent>
                    {subcategories?.map((sub) => (
                      <SelectItem key={sub._id} value={sub._id} className="text-[8px]">{sub.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-0.5">
                <Label className="text-[8px] font-medium text-gray-700">Sub-Sub Category</Label>
                <Select
                  disabled={!data?.subCategory}
                  value={data?.subSubCategory || undefined}
                  onValueChange={(value) => onInputChange({ target: { name: "subSubCategory", value } })}
                >
                  <SelectTrigger className="h-6 text-[8px] px-1.5 rounded">
                    <SelectValue placeholder="Sub-Sub" />
                  </SelectTrigger>
                  <SelectContent>
                    {subSubcategories?.map((subSub) => (
                      <SelectItem key={subSub._id} value={subSub._id} className="text-[8px]">{subSub.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </>
          )}
        </div>

        <DialogFooter className="p-0 pt-1 gap-1">
          <Button variant="secondary" size="sm" className="h-6 text-[8px] px-2" onClick={onClose}>
            Cancel
          </Button>
          <Button size="sm" className="h-6 text-[8px] px-2" onClick={onSave}>
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default EditProductModal;