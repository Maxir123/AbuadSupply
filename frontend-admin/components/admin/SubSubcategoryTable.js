import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import Image from 'next/image';
import { Edit, Trash2, Tag, Search } from 'lucide-react';

import {
  fetchSubSubcategories,
  fetchSubcategories,
  createSubSubcategory,
  updateSubSubcategory,
  deleteSubSubcategory,
} from '@/redux/adminSlice';
import EditSubSubCategoryModal from '../common/EditSubSubCategoryModal';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DataTable } from '@/components/ui/data-table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';

const SubSubCategoryTable = () => {
  const dispatch = useDispatch();

  // Redux state
  const { subSubcategories, subcategories, loading } = useSelector((state) => state.admin);

  // Local state
  const [openFormModal, setOpenFormModal] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filtered, setFiltered] = useState([]);
  const [subSubCategoryData, setSubSubCategoryData] = useState({
    name: '',
    slug: '',
    imageUrl: '',
    subCategory: '',
  });

  const handleInputChange = (e) => {
    setSubSubCategoryData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  // Fetch data
  useEffect(() => {
    dispatch(fetchSubSubcategories());
    dispatch(fetchSubcategories());
  }, [dispatch]);

  // Filter sub-subcategories by search
  useEffect(() => {
    const result = subSubcategories?.filter((item) =>
      item.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
    setFiltered(result);
  }, [subSubcategories, searchQuery]);

  // Open create/edit modal
  const handleOpenForm = (subsubcat = null) => {
    if (subsubcat) {
      setIsEditMode(true);
      setSelectedId(subsubcat._id);
      setSubSubCategoryData({
        name: subsubcat.name,
        slug: subsubcat.slug,
        imageUrl: subsubcat.imageUrl,
        subCategory: subsubcat.subCategory?._id || subsubcat.subCategory,
      });
    } else {
      setIsEditMode(false);
      setSubSubCategoryData({
        name: '',
        slug: '',
        imageUrl: '',
        subCategory: '',
      });
    }
    setOpenFormModal(true);
  };

  const handleCloseForm = () => {
    setOpenFormModal(false);
    setSelectedId(null);
    setSubSubCategoryData({ name: '', slug: '', imageUrl: '', subCategory: '' });
  };

  // Create / update sub-subcategory
  const handleFormSubmit = async () => {
    const action = isEditMode
      ? updateSubSubcategory({ id: selectedId, formData: subSubCategoryData })
      : createSubSubcategory(subSubCategoryData);

    const result = await dispatch(action);
    if (result.meta.requestStatus === 'fulfilled') {
      toast.success(`Sub-subcategory ${isEditMode ? 'updated' : 'created'} successfully!`);
      handleCloseForm();
    } else {
      toast.error(result.payload || 'Something went wrong.');
    }
  };

  // Delete
  const handleDelete = async () => {
    const result = await dispatch(deleteSubSubcategory(selectedId));
    if (result.meta.requestStatus === 'fulfilled') {
      toast.success('Sub-subcategory deleted!');
    } else {
      toast.error(result.payload || 'Failed to delete.');
    }
    setDeleteDialogOpen(false);
  };

  const openDeleteDialog = (id) => {
    setSelectedId(id);
    setDeleteDialogOpen(true);
  };

  const columns = [
    { accessorKey: 'name', header: 'Name' },
    { accessorKey: 'slug', header: 'Slug' },
    {
      accessorKey: 'imageUrl',
      header: 'Image',
      cell: ({ row }) => {
        const value = row.original.imageUrl;
        return value ? (
          <Image
            src={value}
            alt="Sub-subcategory"
            width={50}
            height={50}
            className="rounded object-cover"
          />
        ) : (
          'No Image'
        );
      },
    },
    {
      accessorKey: 'subCategory',
      header: 'Subcategory',
      cell: ({ row }) => {
        const value = row.original.subCategory;
        const subcatId = value?._id || value;
        const parent = subcategories?.find((sc) => sc._id === subcatId);
        return parent?.name || 'No Subcategory';
      },
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => (
        <div className="flex gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => handleOpenForm(row.original)}
            className="text-blue-600 hover:text-blue-800"
            title="Edit"
          >
            <Edit className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => openDeleteDialog(row.original._id)}
            className="text-red-600 hover:text-red-800"
            title="Delete"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  const data = filtered?.map((item) => ({
    id: item._id,
    name: item.name,
    slug: item.slug,
    imageUrl: item.imageUrl,
    subCategory: item.subCategory,
    _id: item._id,
  }));

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 md:p-8 bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="p-6 mb-6 rounded-xl bg-white border border-gray-100 flex justify-between items-center flex-wrap gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
            <Tag className="h-5 w-5 text-blue-600" />
          </div>
          <h2 className="text-2xl font-bold">Sub-Subcategories</h2>
          <span className="bg-blue-100 text-blue-800 text-sm font-medium px-2.5 py-0.5 rounded">
            {subSubcategories?.length || 0}
          </span>
        </div>
        <Button onClick={() => handleOpenForm()} className="rounded-lg">
          Create Sub-Subcategory
        </Button>
      </div>

      {/* Search */}
      <div className="p-4 mb-6 rounded-xl bg-white border border-gray-100">
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-gray-400" />
          </div>
          <Input
            className="pl-10 rounded-lg w-full"
            placeholder="Search by name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Content: DataTable */}
      <div className="rounded-xl overflow-auto border border-gray-100 bg-white">
        <DataTable columns={columns} data={data || []} searchKey="name" />
      </div>

      {/* Modal for create/edit */}
      <EditSubSubCategoryModal
        open={openFormModal}
        onClose={handleCloseForm}
        data={subSubCategoryData}
        onInputChange={handleInputChange}
        onSave={handleFormSubmit}
        subcategories={subcategories}
      />

      {/* Delete confirmation dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-bold">Confirm Deletion</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this sub-subcategory? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0 mt-4">
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SubSubCategoryTable;