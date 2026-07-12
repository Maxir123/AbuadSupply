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
        <DialogContent className="sm:max-w-[900px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{isSale ? "Create Sale Product" : "Create Product"}</DialogTitle>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                name="name"
                value={newItem.name || ""}
                onChange={onInputChange}
              />
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="description">Description</Label>
              <Input
                id="description"
                name="description"
                value={newItem.description || ""}
                onChange={onInputChange}
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="mainCategory">Main Category</Label>
              <Select
                value={newItem.mainCategory || ""}
                onValueChange={(value) => {
                  const e = { target: { name: "mainCategory", value } };
                  onInputChange(e);
                  handleCategoryChange(e);
                }}
              >
                <SelectTrigger id="mainCategory">
                  <SelectValue placeholder="Select Main Category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat._id} value={cat._id}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="subCategory">Sub Category</Label>
              <Select
                disabled={!newItem.mainCategory}
                value={newItem.subCategory || ""}
                onValueChange={(value) => {
                  const e = { target: { name: "subCategory", value } };
                  onInputChange(e);
                  handleSubCategoryChange(e);
                }}
              >
                <SelectTrigger id="subCategory">
                  <SelectValue placeholder="Select Sub Category" />
                </SelectTrigger>
                <SelectContent>
                  {subcategories.map((subcat) => (
                    <SelectItem key={subcat._id} value={subcat._id}>
                      {subcat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="subSubCategory">Sub Sub Category</Label>
              <Select
                disabled={!newItem.subCategory}
                value={newItem.subSubCategory || ""}
                onValueChange={(value) => {
                  const e = { target: { name: "subSubCategory", value } };
                  onInputChange(e);
                  handleSubSubCategoryChange(e);
                }}
              >
                <SelectTrigger id="subSubCategory">
                  <SelectValue placeholder="Select Sub Sub Category" />
                </SelectTrigger>
                <SelectContent>
                  {subSubcategories.map((subsub) => (
                    <SelectItem key={subsub._id} value={subsub._id}>
                      {subsub.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-end gap-2">
              <div className="grid gap-2 flex-grow">
                <Label htmlFor="brand">Brand (Optional)</Label>
                <Input
                  id="brand"
                  list="brands-list"
                  name="brand"
                  value={selectedBrand || ""}
                  onChange={(e) => {
                    onInputChange(e);
                    handleBrandChange(e);
                  }}
                  placeholder="Select or type a brand"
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
                className="w-10 h-10 p-0 shrink-0"
                onClick={() => setBrandModalOpen(true)}
                title="Add New Brand"
              >
                <AiOutlinePlus className="h-4 w-4" />
              </Button>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="vendorId">Vendor</Label>
              <Select
                value={newItem.vendorId || ""}
                onValueChange={(value) => {
                  const e = { target: { name: "vendorId", value } };
                  onInputChange(e);
                }}
              >
                <SelectTrigger id="vendorId">
                  <SelectValue placeholder="Select Vendor" />
                </SelectTrigger>
                <SelectContent>
                  {vendors.map((vendor) => (
                    <SelectItem key={vendor._id} value={vendor._id}>
                      {vendor.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="stock">Stock</Label>
              <Input
                id="stock"
                name="stock"
                type="number"
                value={newItem.stock || ""}
                onChange={onInputChange}
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="originalPrice">Original Price</Label>
              <Input
                id="originalPrice"
                name="originalPrice"
                type="number"
                value={newItem.originalPrice || ""}
                onChange={onInputChange}
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="discountPrice">Discount Price</Label>
              <Input
                id="discountPrice"
                name="discountPrice"
                type="number"
                value={newItem.discountPrice || ""}
                onChange={onInputChange}
              />
            </div>

            {categoryAttributes[newItem.mainCategory]?.map((attribute) => (
              <div key={attribute} className="grid gap-2">
                <Label htmlFor={attribute}>
                  {attribute.charAt(0).toUpperCase() + attribute.slice(1)}
                </Label>
                <Input
                  id={attribute}
                  name={attribute}
                  value={newItem.attributes?.[attribute] || ""}
                  onChange={onAttributeChange}
                />
              </div>
            ))}

            <div className="grid gap-2">
              <Label htmlFor="images">Images</Label>
              <Input
                id="images"
                type="file"
                name="images"
                multiple
                accept="image/*"
                onChange={handleFileChange}
              />
            </div>

            {isSale && (
              <>
                <div className="grid gap-2">
                  <Label htmlFor="saleStart">Sale Start</Label>
                  <Input
                    id="saleStart"
                    name="saleStart"
                    type="date"
                    value={newItem.saleStart || ""}
                    onChange={onInputChange}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="saleEnd">Sale End</Label>
                  <Input
                    id="saleEnd"
                    name="saleEnd"
                    type="date"
                    value={newItem.saleEnd || ""}
                    onChange={onInputChange}
                  />
                </div>
              </>
            )}
          </div>
          
          <DialogFooter>
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={onSave}>
              {isSale ? "Create Sale Product" : "Create Product"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={brandModalOpen} onOpenChange={setBrandModalOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Add New Brand</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="newBrandName">Brand Name <span className="text-destructive">*</span></Label>
              <Input
                id="newBrandName"
                required
                value={newBrand.name}
                onChange={(e) => setNewBrand((prev) => ({ ...prev, name: e.target.value }))}
              />
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="newBrandDesc">Description (Optional)</Label>
              <Textarea
                id="newBrandDesc"
                rows={3}
                value={newBrand.description}
                onChange={(e) => setNewBrand((prev) => ({ ...prev, description: e.target.value }))}
              />
            </div>
            
            <div className="grid gap-2">
              <Label>Brand Logo (Optional)</Label>
              <div className="flex items-center gap-4">
                <Button variant="outline" type="button" className="relative">
                  <AiOutlineUpload className="mr-2 h-4 w-4" />
                  Upload Logo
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
                    className="w-16 h-16 object-contain rounded-md border"
                  />
                )}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setBrandModalOpen(false)} disabled={newBrandLoading}>
              Cancel
            </Button>
            <Button 
              onClick={handleCreateBrand} 
              disabled={newBrandLoading || !newBrand.name.trim()}
            >
              {newBrandLoading ? "Creating..." : "Create Brand"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </React.Fragment>
  );
};

export default CreateItemModal;
