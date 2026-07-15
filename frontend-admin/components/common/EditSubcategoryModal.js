import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '../ui/dialog';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';

const EditSubcategoryModal = ({
  open,
  onClose,
  data,
  onInputChange,
  onSave,
  categories,
}) => {
  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="max-w-xs p-2">
        <DialogHeader className="p-0">
          <DialogTitle className="text-[10px] font-bold">
            {data._id ? 'Edit Subcategory' : 'Create Subcategory'}
          </DialogTitle>
        </DialogHeader>

        <div className="py-1 grid gap-1.5">
          {/* Subcategory Name */}
          <div className="grid gap-0.5">
            <Label htmlFor="name" className="text-[8px] font-medium">Subcategory Name</Label>
            <Input
              id="name"
              name="name"
              value={data.name || ''}
              onChange={onInputChange}
              className="h-6 text-[8px] px-1.5 rounded"
            />
          </div>

          {/* Subcategory Slug */}
          <div className="grid gap-0.5">
            <Label htmlFor="slug" className="text-[8px] font-medium">Slug</Label>
            <Input
              id="slug"
              name="slug"
              value={data.slug || ''}
              onChange={onInputChange}
              className="h-6 text-[8px] px-1.5 rounded"
            />
          </div>

          {/* Image URL */}
          <div className="grid gap-0.5">
            <Label htmlFor="imageUrl" className="text-[8px] font-medium">Image URL</Label>
            <Input
              id="imageUrl"
              name="imageUrl"
              value={data.imageUrl || ''}
              onChange={onInputChange}
              className="h-6 text-[8px] px-1.5 rounded"
            />
          </div>

          {/* Main Category Dropdown */}
          <div className="grid gap-0.5">
            <Label htmlFor="mainCategory" className="text-[8px] font-medium">Main Category</Label>
            <Select
              value={data.mainCategory || ''}
              onValueChange={(value) =>
                onInputChange({ target: { name: 'mainCategory', value } })
              }
            >
              <SelectTrigger id="mainCategory" className="h-6 text-[8px] px-1.5 rounded">
                <SelectValue placeholder="Select Main Category" />
              </SelectTrigger>
              <SelectContent>
                {categories && categories.map((cat) => (
                  <SelectItem key={cat._id} value={cat._id} className="text-[8px]">
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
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

export default EditSubcategoryModal;