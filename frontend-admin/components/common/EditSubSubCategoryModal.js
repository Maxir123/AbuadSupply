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
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {data._id ? 'Edit Sub-Subcategory' : 'Create Sub-Subcategory'}
          </DialogTitle>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="name">Name</Label>
            <Input
              id="name"
              name="name"
              value={data.name || ''}
              onChange={onInputChange}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="slug">Slug</Label>
            <Input
              id="slug"
              name="slug"
              value={data.slug || ''}
              onChange={onInputChange}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="imageUrl">Image URL</Label>
            <Input
              id="imageUrl"
              name="imageUrl"
              value={data.imageUrl || ''}
              onChange={onInputChange}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="subCategory">Parent Subcategory</Label>
            <Select
              value={data.subCategory || ''}
              onValueChange={(value) =>
                onInputChange({ target: { name: 'subCategory', value } })
              }
            >
              <SelectTrigger id="subCategory">
                <SelectValue placeholder="Select a parent subcategory" />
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
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={onSave}>
            Save Changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default EditSubSubCategoryModal;
