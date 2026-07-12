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

// Utility to safely handle image URLs
const getSafeImageUrl = (url) => {
  if (!url) return "/fallback.jpg";

  try {
    const parsed = new URL(url);

    // only allow trusted hosts
    if (
      parsed.hostname === "images.unsplash.com" ||
      parsed.hostname === "res.cloudinary.com"
    ) {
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
    { accessorKey: 'name', header: 'Name' },
    { accessorKey: 'slug', header: 'Slug' },
    {
      accessorKey: 'imageUrl',
      header: 'Image',
      cell: ({ row }) => {
        const value = row.original.imageUrl;
        return value ? (
          <Image
            src={getSafeImageUrl(value)}
            alt="Category"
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
      id: "actions",
      header: "Actions",
      cell: ({ row }) => (
        <div className="flex gap-2">
          <button
            onClick={() => handleOpenForm(row.original)}
            className="p-2 text-blue-600 hover:bg-blue-100 rounded-full transition-colors"
            title="Edit"
          >
            <Edit size={18} />
          </button>
          <button
            onClick={() => openDeleteConfirmation(row.original._id)}
            className="p-2 text-red-600 hover:bg-red-100 rounded-full transition-colors"
            title="Delete"
          >
            <Trash2 size={18} />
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
            <Tags size={20} />
          </div>
          <h2 className="text-2xl font-bold text-gray-800">Main Categories</h2>
          <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-700 text-sm font-medium">
            {categories?.length || 0}
          </span>
        </div>
        <Button onClick={() => handleOpenForm()} className="rounded-lg">
          Create Category
        </Button>
      </div>

      {/* Search */}
      <div className="p-4 mb-6 rounded-xl bg-white border border-gray-100">
        <div className="relative w-full">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search size={20} className="text-gray-400" />
          </div>
          <input
            type="text"
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Search by name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Content */}
      <div className="rounded-xl overflow-auto border border-gray-100 bg-white shadow-sm">
        <DataTable columns={columns} data={data} searchKey="name" />
      </div>

      {/* Create/Edit Modal */}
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

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Confirm Deletion</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p className="text-gray-600">
              Are you sure you want to delete this category? This action cannot be undone.
            </p>
          </div>
          <div className="flex justify-end gap-3 mt-4">
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteCategory}>
              Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CategoryTable;