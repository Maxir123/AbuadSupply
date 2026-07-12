import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { createSubcategory, deleteSubcategory, fetchSubcategories, fetchCategories, updateSubcategory } from '@/redux/adminSlice';
import { toast } from 'react-toastify';
import { Trash2, Edit, Layers } from 'lucide-react';
import EditSubcategoryModal from '../common/EditSubcategoryModal';
import Image from 'next/image';
import { DataTable } from '@/components/ui/data-table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

const SubcategoryTable = () => {
  const dispatch = useDispatch();
  const { categories, subcategories, loading } = useSelector((state) => state.admin);

  const [openFormModal, setOpenFormModal] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedSubcategoryId, setSelectedSubcategoryId] = useState(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [mainCategoryId, setMainCategoryId] = useState('');
  const [subcategoryData, setSubcategoryData] = useState({
    name: '',
    slug: '',
    imageUrl: '',
    mainCategory: '',
  });

  const handleInputChange = (e) => {
    setSubcategoryData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  useEffect(() => {
    dispatch(fetchCategories());
  }, [dispatch]);

  useEffect(() => {
    if (mainCategoryId) {
      dispatch(fetchSubcategories(mainCategoryId));
    } else {
      dispatch(fetchSubcategories());
    }
  }, [dispatch, mainCategoryId]);

  const handleOpenForm = (subcategory = null) => {
    if (subcategory) {
      setIsEditMode(true);
      setSelectedSubcategoryId(subcategory._id);
      setSubcategoryData({
        name: subcategory.name,
        slug: subcategory.slug,
        imageUrl: subcategory.imageUrl,
        mainCategory: subcategory.mainCategory || '',
      });
    } else {
      setIsEditMode(false);
      setSubcategoryData({
        name: '',
        slug: '',
        imageUrl: '',
        mainCategory: '',
      });
    }
    setOpenFormModal(true);
  };

  const handleFormSubmit = async () => {
    const action = isEditMode
      ? updateSubcategory({ subcategoryId: selectedSubcategoryId, subcategoryData })
      : createSubcategory(subcategoryData);

    const result = await dispatch(action);
    if (result.meta.requestStatus === 'fulfilled') {
      toast.success(`Subcategory ${isEditMode ? 'updated' : 'created'} successfully!`);
      handleCloseForm();
    } else {
      toast.error(result.payload || 'Something went wrong.');
    }
  };

  const handleCloseForm = () => {
    setOpenFormModal(false);
    setSelectedSubcategoryId(null);
    setSubcategoryData({ name: '', slug: '', imageUrl: '', mainCategory: '' });
  };

  const handleDeleteSubcategory = async () => {
    const result = await dispatch(deleteSubcategory(selectedSubcategoryId));
    if (result.meta.requestStatus === 'fulfilled') {
      toast.success('Subcategory deleted!');
    } else {
      toast.error(result.payload || 'Failed to delete.');
    }
    setDeleteDialogOpen(false);
  };

  const openDeleteConfirmation = (id) => {
    setSelectedSubcategoryId(id);
    setDeleteDialogOpen(true);
  };

  const columns = [
    {
      accessorKey: 'name',
      header: 'Name',
    },
    {
      accessorKey: 'slug',
      header: 'Slug',
    },
    {
      accessorKey: 'imageUrl',
      header: 'Image',
      cell: ({ row }) => {
        const value = row.original.imageUrl;
        return value ? (
          <Image
            src={value}
            alt="Subcategory"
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
      accessorKey: 'mainCategory',
      header: 'Main Category',
      cell: ({ row }) => {
        const value = row.original.mainCategory;
        const mainCat = categories.find((cat) => cat._id === value);
        return mainCat?.name || 'No Category';
      },
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => (
        <div className="flex gap-2">
          <button
            onClick={() => handleOpenForm(row.original)}
            className="p-1 text-blue-600 hover:text-blue-800 transition-colors"
            title="Edit"
          >
            <Edit size={18} />
          </button>
          <button
            onClick={() => openDeleteConfirmation(row.original._id)}
            className="p-1 text-red-600 hover:text-red-800 transition-colors"
            title="Delete"
          >
            <Trash2 size={18} />
          </button>
        </div>
      ),
    },
  ];

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 md:p-8 bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="p-6 mb-6 rounded-xl bg-white border border-gray-100 flex justify-between items-center flex-wrap gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600">
            <Layers className="w-5 h-5" />
          </div>
          <h2 className="text-xl font-bold text-gray-800">
            Sub Categories
          </h2>
          <span className="px-2 py-1 text-xs font-semibold bg-blue-100 text-blue-800 rounded-full">
            {subcategories?.length || 0}
          </span>
        </div>
        <Button onClick={() => handleOpenForm()} className="rounded-lg">
          Create Subcategory
        </Button>
      </div>

      {/* Content */}
      <div className="rounded-xl overflow-hidden border border-gray-100 bg-white">
        <DataTable columns={columns} data={subcategories || []} searchKey="name" />
      </div>

      {/* Create/Edit Modal */}
      <EditSubcategoryModal
        open={openFormModal}
        onClose={handleCloseForm}
        data={subcategoryData}
        onInputChange={handleInputChange}
        onSave={handleFormSubmit}
        categories={categories}
      />

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle className="font-bold">Confirm Deletion</DialogTitle>
          </DialogHeader>
          <p className="text-gray-600 my-4">
            Are you sure you want to delete this subcategory? This action cannot be undone.
          </p>
          <div className="flex justify-end gap-3 mt-4">
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteSubcategory}>
              Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SubcategoryTable;