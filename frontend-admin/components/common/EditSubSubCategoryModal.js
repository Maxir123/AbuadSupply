import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const EditSubSubCategoryModal = ({
  open,
  onClose,
  data,
  onInputChange,
  onSave,
  subcategories,
}) => {
  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="max-w-xs p-2">
        <DialogHeader className="p-0">
          <DialogTitle className="text-[10px] font-bold">
            {data._id ? 'Edit Sub-Subcategory' : 'Create Sub-Subcategory'}
          </DialogTitle>
        </DialogHeader>

        <div className="grid gap-1.5 py-1">
          <div className="grid gap-0.5">
            <Label htmlFor="name" className="text-[8px] font-medium">Name</Label>
            <Input
              id="name"
              name="name"
              value={data.name || ''}
              onChange={onInputChange}
              className="h-6 text-[8px] px-1.5 rounded"
            />
          </div>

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

          <div className="grid gap-0.5">
            <Label htmlFor="subCategory" className="text-[8px] font-medium">Parent Subcategory</Label>
            <Select
              value={data.subCategory || ''}
              onValueChange={(value) =>
                onInputChange({ target: { name: 'subCategory', value } })
              }
            >
              <SelectTrigger id="subCategory" className="h-6 text-[8px] px-1.5 rounded">
                <SelectValue placeholder="Select parent" />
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
        </div>

        <DialogFooter className="p-0 pt-1 gap-1">
          <Button variant="outline" size="sm" className="h-6 text-[8px] px-2" onClick={onClose}>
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

export default EditSubSubCategoryModal;