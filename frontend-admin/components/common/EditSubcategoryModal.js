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
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {data._id ? 'Edit Subcategory' : 'Create Subcategory'}
          </DialogTitle>
        </DialogHeader>

        <div className="py-4">
          {/* Subcategory Name */}
          <div className="grid gap-2 mb-4">
            <Label htmlFor="name">Subcategory Name</Label>
            <Input
              id="name"
              name="name"
              value={data.name || ''}
              onChange={onInputChange}
              className="w-full"
            />
          </div>

          {/* Subcategory Slug */}
          <div className="grid gap-2 mb-4">
            <Label htmlFor="slug">Subcategory Slug</Label>
            <Input
              id="slug"
              name="slug"
              value={data.slug || ''}
              onChange={onInputChange}
              className="w-full"
            />
          </div>

          {/* Image URL */}
          <div className="grid gap-2 mb-4">
            <Label htmlFor="imageUrl">Image URL</Label>
            <Input
              id="imageUrl"
              name="imageUrl"
              value={data.imageUrl || ''}
              onChange={onInputChange}
              className="w-full"
            />
          </div>

          {/* Main Category Dropdown */}
          <div className="grid gap-2 mb-4">
            <Label htmlFor="mainCategory">Main Category</Label>
            <Select
              value={data.mainCategory || ''}
              onValueChange={(value) =>
                onInputChange({ target: { name: 'mainCategory', value } })
              }
            >
              <SelectTrigger id="mainCategory" className="w-full">
                <SelectValue placeholder="Select Main Category" />
              </SelectTrigger>
              <SelectContent>
                {categories && categories.map((cat) => (
                  <SelectItem key={cat._id} value={cat._id}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <DialogFooter>
          <Button variant="secondary" onClick={onClose}>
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

export default EditSubcategoryModal;
