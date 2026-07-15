import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { createMainCategory, fetchCategories, updateMainCategory, deleteMainCategory } from '@/redux/adminSlice';
import { toast } from 'react-toastify';
import { Edit, Trash2, Search, Tags } from 'lucide-react';
import EditProductModal from '../common/ProductEditModal';
import Image from 'next/image';
import { DataTable } from '@/components/ui/data-table';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

const getSafeImageUrl = (url) => {
  if (!url) return "/fallback.jpg";
  try {
    const parsed = new URL(url);
    if (parsed.hostname === "images.unsplash.com" || parsed.hostname === "res.cloudinary.com") {
      return url;
    }
    return "/fallback.jpg";
  } catch {
    return "/fallback.jpg";
  }
};

const CategoryTable = () => {
  const dispatch = useDispatch();
  const { categories, loading } = useSelector((state) => state.admin);

  const [openFormModal, setOpenFormModal] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedCategoryId, setSelectedCategoryId] = useState(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredCategories, setFilteredCategories] = useState([]);
  const [categoryData, setCategoryData] = useState({ name: '', slug: '', imageUrl: '' });

  useEffect(() => {
    dispatch(fetchCategories());
  }, [dispatch]);

  useEffect(() => {
    const filtered = categories.filter((cat) =>
      cat.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
    setFilteredCategories(filtered);
  }, [categories, searchQuery]);

  const handleOpenForm = (category = null) => {
    if (category) {
      setIsEditMode(true);
      setSelectedCategoryId(category._id);
      setCategoryData({
        name: category.name,
        slug: category.slug,
        imageUrl: category.imageUrl,
      });
    } else {
      setIsEditMode(false);
      setCategoryData({ name: '', slug: '', imageUrl: '' });
    }
    setOpenFormModal(true);
  };

  const handleCloseForm = () => {
    setOpenFormModal(false);
    setSelectedCategoryId(null);
    setCategoryData({ name: '', slug: '', imageUrl: '' });
  };

  const handleFormSubmit = async () => {
    const action = isEditMode
      ? updateMainCategory({ categoryId: selectedCategoryId, categoryData })
      : createMainCategory(categoryData);
    const result = await dispatch(action);
    if (result.meta.requestStatus === 'fulfilled') {
      toast.success(`Category ${isEditMode ? 'updated' : 'created'} successfully!`);
      handleCloseForm();
    } else {
      toast.error(result.payload || 'Something went wrong.');
    }
  };

  const handleDeleteCategory = async () => {
    const result = await dispatch(deleteMainCategory(selectedCategoryId));
    if (result.meta.requestStatus === 'fulfilled') {
      toast.success('Category deleted!');
    } else {
      toast.error(result.payload || 'Failed to delete.');
    }
    setDeleteDialogOpen(false);
  };

  const openDeleteConfirmation = (id) => {
    setSelectedCategoryId(id);
    setDeleteDialogOpen(true);
  };

  const columns = [
    { accessorKey: 'name', header: 'Name', cell: ({ row }) => <span className="text-[8px]">{row.original.name}</span> },
    { accessorKey: 'slug', header: 'Slug', cell: ({ row }) => <span className="text-[8px]">{row.original.slug}</span> },
    {
      accessorKey: 'imageUrl',
      header: 'Image',
      cell: ({ row }) => {
        const value = row.original.imageUrl;
        return value ? (
          <Image
            src={getSafeImageUrl(value)}
            alt="Category"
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
      id: "actions",
      header: "Actions",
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

  const data = filteredCategories.map((cat) => ({
    id: cat._id,
    name: cat.name,
    slug: cat.slug,
    imageUrl: cat.imageUrl,
    _id: cat._id,
  }));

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
            <Tags size={12} />
          </div>
          <h2 className="text-[9px] font-bold text-gray-800">Main Categories</h2>
          <span className="text-[8px] bg-blue-100 text-blue-700 px-1.5 py-0 rounded-full">
            {categories?.length || 0}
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

      {/* ── Search – compact ── */}
      <div className="p-0.5 bg-white rounded border border-gray-100 shadow-sm">
        <div className="relative w-full">
          <Search size={12} className="absolute left-1.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            className="w-full pl-6 pr-2 py-0.5 h-6 text-[8px] border-0 focus:outline-none focus:ring-0 rounded"
            placeholder="Search by name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* ── DataTable – micro cells ── */}
      <div className="bg-white rounded border border-gray-100 shadow-sm overflow-hidden">
        <DataTable columns={columns} data={data} searchKey="name" />
      </div>

      {/* ── Create/Edit Modal (reuses EditProductModal, which is already minimised) ── */}
      <EditProductModal
        open={openFormModal}
        onClose={handleCloseForm}
        data={categoryData}
        onInputChange={(e) =>
          setCategoryData((prev) => ({ ...prev, [e.target.name]: e.target.value }))
        }
        onSave={handleFormSubmit}
        isCategoryEdit={true}
      />

      {/* ── Delete Confirmation Dialog – compact ── */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="max-w-xs p-2">
          <DialogHeader>
            <DialogTitle className="text-[10px] font-bold">Confirm Deletion</DialogTitle>
          </DialogHeader>
          <div className="py-1">
            <p className="text-[8px] text-gray-600">This action cannot be undone.</p>
          </div>
          <div className="flex justify-end gap-1 mt-1">
            <Button variant="outline" size="sm" className="h-5 text-[7px] px-1.5" onClick={() => setDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" size="sm" className="h-5 text-[7px] px-1.5" onClick={handleDeleteCategory}>
              Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CategoryTable;