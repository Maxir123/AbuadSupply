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

  // ─── Desktop columns (minimised) ──────────────────────────────
  const columns = [
    {
      accessorKey: 'name',
      header: 'Name',
      cell: ({ row }) => <span className="text-[8px]">{row.original.name}</span>,
    },
    {
      accessorKey: 'slug',
      header: 'Slug',
      cell: ({ row }) => <span className="text-[8px]">{row.original.slug}</span>,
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
            width={24}
            height={24}
            className="rounded object-cover"
          />
        ) : (
          <span className="text-[7px] text-gray-400">No image</span>
        );
      },
    },
    {
      accessorKey: 'mainCategory',
      header: 'Main Category',
      cell: ({ row }) => {
        const value = row.original.mainCategory;
        const mainCat = categories.find((cat) => cat._id === value);
        return <span className="text-[8px]">{mainCat?.name || 'No Category'}</span>;
      },
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => (
        <div className="flex gap-0.5">
          <button
            onClick={() => handleOpenForm(row.original)}
            className="p-0.5 text-blue-600 hover:bg-blue-100 rounded transition"
            title="Edit"
          >
            <Edit size={12} />
          </button>
          <button
            onClick={() => openDeleteConfirmation(row.original._id)}
            className="p-0.5 text-red-600 hover:bg-red-100 rounded transition"
            title="Delete"
          >
            <Trash2 size={12} />
          </button>
        </div>
      ),
    },
  ];

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[200px]">
        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="p-0.5 sm:p-1 bg-gray-50 min-h-screen space-y-0.5">
      {/* ── Header – ultra compact ── */}
      <div className="flex items-center justify-between gap-1 p-1 bg-white rounded border border-gray-100 shadow-sm">
        <div className="flex items-center gap-1">
          <div className="w-5 h-5 rounded bg-blue-100 flex items-center justify-center text-blue-600">
            <Layers className="w-3 h-3" />
          </div>
          <h2 className="text-[9px] font-bold text-gray-800">Sub Categories</h2>
          <span className="text-[8px] bg-blue-100 text-blue-800 px-1.5 py-0 rounded-full">
            {subcategories?.length || 0}
          </span>
        </div>
        <Button
          size="sm"
          className="h-6 text-[8px] px-1.5 rounded"
          onClick={() => handleOpenForm()}
        >
          Create
        </Button>
      </div>

      {/* ── DataTable – micro cells ── */}
      <div className="bg-white rounded border border-gray-100 shadow-sm overflow-hidden">
        <DataTable columns={columns} data={subcategories || []} searchKey="name" />
      </div>

      {/* ── Create/Edit Modal (already minimised in its own component) ── */}
      <EditSubcategoryModal
        open={openFormModal}
        onClose={handleCloseForm}
        data={subcategoryData}
        onInputChange={handleInputChange}
        onSave={handleFormSubmit}
        categories={categories}
      />

      {/* ── Delete Confirmation Dialog – compact ── */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="max-w-xs p-2">
          <DialogHeader>
            <DialogTitle className="text-[10px] font-bold">Confirm Deletion</DialogTitle>
          </DialogHeader>
          <p className="text-[8px] text-gray-600 my-1">
            This action cannot be undone.
          </p>
          <div className="flex justify-end gap-1 mt-1">
            <Button variant="outline" size="sm" className="h-5 text-[7px] px-1.5" onClick={() => setDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" size="sm" className="h-5 text-[7px] px-1.5" onClick={handleDeleteSubcategory}>
              Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SubcategoryTable;