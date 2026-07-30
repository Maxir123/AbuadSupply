import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { createMainCategory, fetchCategories, updateMainCategory, deleteMainCategory } from '@/redux/adminSlice';
import InlineAlert from '../common/InlineAlert';
import { Edit, Trash2, Search, Tags } from 'lucide-react';
import EditProductModal from '../common/ProductEditModal';
import Image from 'next/image';
import { DataTable } from '@/components/ui/data-table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

const getSafeImageUrl = (url) => {
  if (!url) return "/fallback.jpg";
  try {
    const parsed = new URL(url);
    const allowedHosts = [
      "images.unsplash.com",
      "res.cloudinary.com",
      "unsplash.com",
      "img.icons8.com",
    ];

    if (allowedHosts.includes(parsed.hostname)) {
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
  const [alert, setAlert] = useState(null);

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
      setAlert({ type: 'success', message: `Category ${isEditMode ? 'updated' : 'created'} successfully!` });
      handleCloseForm();
    } else {
      setAlert({ type: 'error', message: result.payload || 'Something went wrong.' });
    }
  };

  const handleDeleteCategory = async () => {
    const result = await dispatch(deleteMainCategory(selectedCategoryId));
    if (result.meta.requestStatus === 'fulfilled') {
      setAlert({ type: 'success', message: 'Category deleted!' });
    } else {
      setAlert({ type: 'error', message: result.payload || 'Failed to delete.' });
    }
    setDeleteDialogOpen(false);
  };

  const openDeleteConfirmation = (id) => {
    setSelectedCategoryId(id);
    setDeleteDialogOpen(true);
  };

  // ─── Desktop columns ──────────────────────────────────────────
  const columns = [
    { accessorKey: 'name', header: 'Name', cell: ({ row }) => <span className="text-sm font-medium">{row.original.name}</span> },
    { accessorKey: 'slug', header: 'Slug', cell: ({ row }) => <span className="text-sm">{row.original.slug}</span> },
    {
      accessorKey: 'imageUrl',
      header: 'Image',
      cell: ({ row }) => {
        const value = row.original.imageUrl;
        return value ? (
          <Image
            src={getSafeImageUrl(value)}
            alt="Category"
            width={32}
            height={32}
            className="rounded object-cover"
          />
        ) : (
          <span className="text-xs text-gray-400">No image</span>
        );
      },
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => (
        <div className="flex gap-1">
          <button
            onClick={() => handleOpenForm(row.original)}
            className="p-1 text-blue-600 hover:bg-blue-100 rounded transition"
            title="Edit"
          >
            <Edit size={14} />
          </button>
          <button
            onClick={() => openDeleteConfirmation(row.original._id)}
            className="p-1 text-red-600 hover:bg-red-100 rounded transition"
            title="Delete"
          >
            <Trash2 size={14} />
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
        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="p-1 sm:p-2 md:p-3 bg-gray-50 min-h-screen space-y-1 sm:space-y-2">
      {/* ── Header ── */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-2 bg-white rounded border border-gray-100 shadow-sm">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded bg-blue-100 flex items-center justify-center text-blue-600">
            <Tags size={14} />
          </div>
          <h2 className="text-sm font-bold text-gray-800">Main Categories</h2>
          <Badge variant="secondary" className="text-xs">
            {categories?.length || 0}
          </Badge>
        </div>
        <Button
          size="sm"
          className="h-7 text-xs px-3 rounded"
          onClick={() => handleOpenForm()}
        >
          Create
        </Button>
      </div>

      <InlineAlert type={alert?.type} message={alert?.message} onClose={() => setAlert(null)} />

      {/* ── Search ── */}
      <div className="p-1 bg-white rounded border border-gray-100 shadow-sm">
        <div className="relative w-full">
          <Search size={14} className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            className="w-full pl-7 pr-2 py-1 h-7 text-sm border-0 focus:outline-none focus:ring-0 rounded"
            placeholder="Search by name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* ─── MOBILE CARD VIEW (hidden on md+) ─── */}
      <div className="block md:hidden space-y-2">
        {data.length === 0 ? (
          <div className="p-4 bg-white rounded border border-gray-100 text-center text-sm text-gray-400">
            No categories found.
          </div>
        ) : (
          data.map((cat) => (
            <div key={cat.id} className="bg-white rounded border border-gray-100 p-3 shadow-sm space-y-1.5">
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-semibold text-sm">{cat.name}</p>
                  <p className="text-xs text-gray-500">Slug: {cat.slug}</p>
                </div>
                {cat.imageUrl ? (
                  <Image
                    src={getSafeImageUrl(cat.imageUrl)}
                    alt={cat.name}
                    width={40}
                    height={40}
                    className="rounded object-cover"
                  />
                ) : (
                  <span className="text-xs text-gray-400">No image</span>
                )}
              </div>
              <div className="flex justify-end gap-1 pt-1 border-t border-gray-50">
                <button
                  onClick={() => handleOpenForm(cat)}
                  className="p-1 text-blue-600 hover:bg-blue-100 rounded transition"
                  title="Edit"
                >
                  <Edit size={14} />
                </button>
                <button
                  onClick={() => openDeleteConfirmation(cat.id)}
                  className="p-1 text-red-600 hover:bg-red-100 rounded transition"
                  title="Delete"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* ─── DESKTOP TABLE (hidden on mobile) ─── */}
      <div className="hidden md:block bg-white rounded border border-gray-100 shadow-sm overflow-hidden">
        <DataTable columns={columns} data={data} searchKey="name" />
      </div>

      {/* ─── Create/Edit Modal ─── */}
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

      {/* ─── Delete Confirmation Dialog – responsive ─── */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="max-w-sm p-3 md:p-4">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold">Confirm Deletion</DialogTitle>
          </DialogHeader>
          <div className="py-2">
            <p className="text-sm text-gray-600">This action cannot be undone.</p>
          </div>
          <div className="flex justify-end gap-2 mt-1">
            <Button variant="outline" size="sm" className="h-7 text-sm px-3" onClick={() => setDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" size="sm" className="h-7 text-sm px-3" onClick={handleDeleteCategory}>
              Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CategoryTable;