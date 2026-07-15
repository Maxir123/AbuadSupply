import React, { useState } from "react";
import { AiOutlinePlus, AiOutlineUpload } from "react-icons/ai";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";
import { createBrand } from "@/redux/brandSlice";
import { categoryAttributes } from "@/lib/categoryAttributes";

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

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
      <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
        <DialogContent className="max-w-sm p-2 max-h-[90vh] overflow-y-auto">
          <DialogHeader className="p-0">
            <DialogTitle className="text-[10px] font-bold">
              {isSale ? "Create Sale Product" : "Create Product"}
            </DialogTitle>
          </DialogHeader>

          <div className="grid gap-1.5 py-1">
            {/* Name */}
            <div className="grid gap-0.5">
              <Label className="text-[8px] font-medium">Name</Label>
              <Input
                name="name"
                value={newItem.name || ""}
                onChange={onInputChange}
                className="h-6 text-[8px] px-1.5 rounded"
              />
            </div>

            {/* Description */}
            <div className="grid gap-0.5">
              <Label className="text-[8px] font-medium">Description</Label>
              <Input
                name="description"
                value={newItem.description || ""}
                onChange={onInputChange}
                className="h-6 text-[8px] px-1.5 rounded"
              />
            </div>

            {/* Main Category */}
            <div className="grid gap-0.5">
              <Label className="text-[8px] font-medium">Main Category</Label>
              <Select
                value={newItem.mainCategory || ""}
                onValueChange={(value) => {
                  const e = { target: { name: "mainCategory", value } };
                  onInputChange(e);
                  handleCategoryChange(e);
                }}
              >
                <SelectTrigger className="h-6 text-[8px] px-1.5 rounded">
                  <SelectValue placeholder="Select" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat._id} value={cat._id} className="text-[8px]">
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Sub Category */}
            <div className="grid gap-0.5">
              <Label className="text-[8px] font-medium">Sub Category</Label>
              <Select
                disabled={!newItem.mainCategory}
                value={newItem.subCategory || ""}
                onValueChange={(value) => {
                  const e = { target: { name: "subCategory", value } };
                  onInputChange(e);
                  handleSubCategoryChange(e);
                }}
              >
                <SelectTrigger className="h-6 text-[8px] px-1.5 rounded">
                  <SelectValue placeholder="Select" />
                </SelectTrigger>
                <SelectContent>
                  {subcategories.map((subcat) => (
                    <SelectItem key={subcat._id} value={subcat._id} className="text-[8px]">
                      {subcat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Sub Sub Category */}
            <div className="grid gap-0.5">
              <Label className="text-[8px] font-medium">Sub Sub Category</Label>
              <Select
                disabled={!newItem.subCategory}
                value={newItem.subSubCategory || ""}
                onValueChange={(value) => {
                  const e = { target: { name: "subSubCategory", value } };
                  onInputChange(e);
                  handleSubSubCategoryChange(e);
                }}
              >
                <SelectTrigger className="h-6 text-[8px] px-1.5 rounded">
                  <SelectValue placeholder="Select" />
                </SelectTrigger>
                <SelectContent>
                  {subSubcategories.map((subsub) => (
                    <SelectItem key={subsub._id} value={subsub._id} className="text-[8px]">
                      {subsub.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Brand */}
            <div className="flex items-end gap-1">
              <div className="grid gap-0.5 flex-grow">
                <Label className="text-[8px] font-medium">Brand (Optional)</Label>
                <Input
                  list="brands-list"
                  name="brand"
                  value={selectedBrand || ""}
                  onChange={(e) => {
                    onInputChange(e);
                    handleBrandChange(e);
                  }}
                  placeholder="Type or select"
                  className="h-6 text-[8px] px-1.5 rounded"
                />
                <datalist id="brands-list">
                  {brands?.map((b) => (
                    <option key={b.name} value={b.name} />
                  ))}
                </datalist>
              </div>
              <Button
                type="button"
                variant="outline"
                className="h-6 w-6 p-0 shrink-0"
                onClick={() => setBrandModalOpen(true)}
                title="Add New Brand"
              >
                <AiOutlinePlus className="h-3 w-3" />
              </Button>
            </div>

            {/* Vendor */}
            <div className="grid gap-0.5">
              <Label className="text-[8px] font-medium">Vendor</Label>
              <Select
                value={newItem.vendorId || ""}
                onValueChange={(value) => {
                  const e = { target: { name: "vendorId", value } };
                  onInputChange(e);
                }}
              >
                <SelectTrigger className="h-6 text-[8px] px-1.5 rounded">
                  <SelectValue placeholder="Select" />
                </SelectTrigger>
                <SelectContent>
                  {vendors.map((vendor) => (
                    <SelectItem key={vendor._id} value={vendor._id} className="text-[8px]">
                      {vendor.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Stock */}
            <div className="grid gap-0.5">
              <Label className="text-[8px] font-medium">Stock</Label>
              <Input
                name="stock"
                type="number"
                value={newItem.stock || ""}
                onChange={onInputChange}
                className="h-6 text-[8px] px-1.5 rounded"
              />
            </div>

            {/* Original Price */}
            <div className="grid gap-0.5">
              <Label className="text-[8px] font-medium">Original Price</Label>
              <Input
                name="originalPrice"
                type="number"
                value={newItem.originalPrice || ""}
                onChange={onInputChange}
                className="h-6 text-[8px] px-1.5 rounded"
              />
            </div>

            {/* Discount Price */}
            <div className="grid gap-0.5">
              <Label className="text-[8px] font-medium">Discount Price</Label>
              <Input
                name="discountPrice"
                type="number"
                value={newItem.discountPrice || ""}
                onChange={onInputChange}
                className="h-6 text-[8px] px-1.5 rounded"
              />
            </div>

            {/* Attributes */}
            {categoryAttributes[newItem.mainCategory]?.map((attribute) => (
              <div key={attribute} className="grid gap-0.5">
                <Label className="text-[8px] font-medium">
                  {attribute.charAt(0).toUpperCase() + attribute.slice(1)}
                </Label>
                <Input
                  name={attribute}
                  value={newItem.attributes?.[attribute] || ""}
                  onChange={onAttributeChange}
                  className="h-6 text-[8px] px-1.5 rounded"
                />
              </div>
            ))}

            {/* Images */}
            <div className="grid gap-0.5">
              <Label className="text-[8px] font-medium">Images</Label>
              <Input
                type="file"
                name="images"
                multiple
                accept="image/*"
                onChange={handleFileChange}
                className="h-6 text-[8px] px-1.5 rounded file:mr-1 file:py-0.5 file:px-1 file:text-[7px] file:rounded"
              />
            </div>

            {/* Sale fields */}
            {isSale && (
              <>
                <div className="grid gap-0.5">
                  <Label className="text-[8px] font-medium">Sale Start</Label>
                  <Input
                    type="date"
                    name="saleStart"
                    value={newItem.saleStart || ""}
                    onChange={onInputChange}
                    className="h-6 text-[8px] px-1.5 rounded"
                  />
                </div>
                <div className="grid gap-0.5">
                  <Label className="text-[8px] font-medium">Sale End</Label>
                  <Input
                    type="date"
                    name="saleEnd"
                    value={newItem.saleEnd || ""}
                    onChange={onInputChange}
                    className="h-6 text-[8px] px-1.5 rounded"
                  />
                </div>
              </>
            )}
          </div>

          <DialogFooter className="p-0 pt-1 gap-1">
            <Button variant="secondary" size="sm" className="h-6 text-[8px] px-2" onClick={onClose}>
              Cancel
            </Button>
            <Button size="sm" className="h-6 text-[8px] px-2" onClick={onSave}>
              {isSale ? "Create Sale" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Brand Modal – compact */}
      <Dialog open={brandModalOpen} onOpenChange={setBrandModalOpen}>
        <DialogContent className="max-w-xs p-2">
          <DialogHeader>
            <DialogTitle className="text-[10px] font-bold">Add New Brand</DialogTitle>
          </DialogHeader>
          <div className="grid gap-1.5 py-1">
            <div className="grid gap-0.5">
              <Label className="text-[8px] font-medium">Brand Name <span className="text-destructive">*</span></Label>
              <Input
                required
                value={newBrand.name}
                onChange={(e) => setNewBrand((prev) => ({ ...prev, name: e.target.value }))}
                className="h-6 text-[8px] px-1.5 rounded"
              />
            </div>
            <div className="grid gap-0.5">
              <Label className="text-[8px] font-medium">Description (Optional)</Label>
              <Textarea
                rows={2}
                value={newBrand.description}
                onChange={(e) => setNewBrand((prev) => ({ ...prev, description: e.target.value }))}
                className="h-12 text-[8px] px-1.5 py-1 rounded resize-none"
              />
            </div>
            <div className="grid gap-0.5">
              <Label className="text-[8px] font-medium">Logo (Optional)</Label>
              <div className="flex items-center gap-2">
                <Button variant="outline" type="button" className="relative h-6 text-[8px] px-1.5">
                  <AiOutlineUpload className="mr-0.5 h-3 w-3" />
                  Upload
                  <input
                    type="file"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    accept="image/*"
                    onChange={handleBrandLogoUpload}
                  />
                </Button>
                {newBrand.logo && (
                  <img
                    src={newBrand.logo}
                    alt="Brand Logo Preview"
                    className="w-10 h-10 object-contain rounded border"
                  />
                )}
              </div>
            </div>
          </div>
          <DialogFooter className="p-0 pt-1 gap-1">
            <Button variant="secondary" size="sm" className="h-6 text-[8px] px-2" onClick={() => setBrandModalOpen(false)} disabled={newBrandLoading}>
              Cancel
            </Button>
            <Button size="sm" className="h-6 text-[8px] px-2" onClick={handleCreateBrand} disabled={newBrandLoading || !newBrand.name.trim()}>
              {newBrandLoading ? "..." : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </React.Fragment>
  );
};

export default CreateItemModal;