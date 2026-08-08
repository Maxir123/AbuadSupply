import React, { useState } from 'react';
import { useDispatch } from 'react-redux';
import { createMainCategory, updateMainCategory, deleteMainCategory } from '@/redux/adminSlice';
import InlineAlert from '../common/InlineAlert';
import { Edit, Trash2, Search, ChevronRight } from 'lucide-react';
import EditProductModal from '../common/ProductEditModal';
import Image from 'next/image';
import { DataTable } from '@/components/ui/data-table';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

const getSafeImageUrl = (url) => {
  if (!url) return '/fallback.jpg';
  try {
    const parsed = new URL(url);
    const allowedHosts = [
      'images.unsplash.com',
      'res.cloudinary.com',
      'unsplash.com',
      'img.icons8.com',
    ];
    return allowedHosts.includes(parsed.hostname) ? url : '/fallback.jpg';
  } catch {
    return '/fallback.jpg';
  }
};

/**
 * @param {Array} categories - full category list
 * @param {string|null} selectedCategoryId - category currently being "viewed" (drives the Subcategory section below)
 * @param {(id: string|null) => void} onSelectCategory - toggles the viewed category
 * @param {Record<string, number>} subcategoryCounts - subcategory count per category id, for display + delete warning
 */
const CategorySection = ({ categories, selectedCategoryId, onSelectCategory, subcategoryCounts }) => {
  const dispatch = useDispatch();

  const [openFormModal, setOpenFormModal] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryData, setCategoryData] = useState({ name: '', slug: '', imageUrl: '' });
  const [alert, setAlert] = useState(null);

  const filtered = categories.filter((cat) =>
    cat.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleOpenForm = (category = null) => {
    if (category) {
      setIsEditMode(true);
      setSelectedId(category._id);
      setCategoryData({ name: category.name, slug: category.slug, imageUrl: category.imageUrl });
    } else {
      setIsEditMode(false);
      setCategoryData({ name: '', slug: '', imageUrl: '' });
    }
    setOpenFormModal(true);
  };

  const handleCloseForm = () => {
    setOpenFormModal(false);
    setSelectedId(null);
    setCategoryData({ name: '', slug: '', imageUrl: '' });
  };

  const handleFormSubmit = async () => {
    const action = isEditMode
      ? updateMainCategory({ categoryId: selectedId, categoryData })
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
    const result = await dispatch(deleteMainCategory(selectedId));
    if (result.meta.requestStatus === 'fulfilled') {
      setAlert({ type: 'success', message: 'Category deleted!' });
      if (selectedCategoryId === selectedId) onSelectCategory(null);
    } else {
      setAlert({ type: 'error', message: result.payload || 'Failed to delete.' });
    }
    setDeleteDialogOpen(false);
  };

  const openDeleteConfirmation = (id) => {
    setSelectedId(id);
    setDeleteDialogOpen(true);
  };

  const columns = [
    {
      accessorKey: 'name',
      header: 'Name',
      cell: ({ row }) => (
        <div className="flex items-center gap-1.5">
          {row.original._id === selectedCategoryId && (
            <span className="w-1.5 h-1.5 rounded-full bg-blue-600 shrink-0" title="Currently viewing" />
          )}
          <span className="text-sm font-medium">{row.original.name}</span>
        </div>
      ),
    },
    { accessorKey: 'slug', header: 'Slug', cell: ({ row }) => <span className="text-sm">{row.original.slug}</span> },
    {
      accessorKey: 'imageUrl',
      header: 'Image',
      cell: ({ row }) => {
        const value = row.original.imageUrl;
        return value ? (
          <Image src={getSafeImageUrl(value)} alt="Category" width={32} height={32} className="rounded object-cover" />
        ) : (
          <span className="text-xs text-gray-400">No image</span>
        );
      },
    },
    {
      id: 'subcategoryCount',
      header: 'Subcategories',
      cell: ({ row }) => <span className="text-xs text-gray-500">{subcategoryCounts?.[row.original._id] || 0}</span>,
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => (
        <div className="flex gap-1">
          <button
            onClick={() => onSelectCategory(row.original._id === selectedCategoryId ? null : row.original._id)}
            className={`p-1 rounded transition ${
              row.original._id === selectedCategoryId ? 'text-blue-700 bg-blue-100' : 'text-gray-500 hover:bg-gray-100'
            }`}
            title="View subcategories"
          >
            <ChevronRight size={14} />
          </button>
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

  const data = filtered.map((cat) => ({
    id: cat._id,
    name: cat.name,
    slug: cat.slug,
    imageUrl: cat.imageUrl,
    _id: cat._id,
  }));

  return (
    <div className="p-2 space-y-2">
      <InlineAlert type={alert?.type} message={alert?.message} onClose={() => setAlert(null)} />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="relative flex-1 min-w-[160px]">
          <Search size={14} className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            className="w-full pl-7 pr-2 py-1 h-7 text-sm border border-gray-100 focus:outline-none focus:ring-1 focus:ring-blue-200 rounded"
            placeholder="Search by name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <Button size="sm" className="h-7 text-xs px-3 rounded" onClick={() => handleOpenForm()}>
          Create
        </Button>
      </div>

      {/* ─── MOBILE CARD VIEW ─── */}
      <div className="block md:hidden space-y-2">
        {data.length === 0 ? (
          <div className="p-4 bg-white rounded border border-gray-100 text-center text-sm text-gray-400">
            No categories found.
          </div>
        ) : (
          data.map((cat) => (
            <div
              key={cat.id}
              className={`bg-white rounded border p-3 shadow-sm space-y-1.5 ${
                cat.id === selectedCategoryId ? 'border-blue-300 bg-blue-50/40' : 'border-gray-100'
              }`}
            >
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-semibold text-sm">{cat.name}</p>
                  <p className="text-xs text-gray-500">Slug: {cat.slug}</p>
                  <p className="text-xs text-gray-500">{subcategoryCounts?.[cat.id] || 0} subcategories</p>
                </div>
                {cat.imageUrl ? (
                  <Image src={getSafeImageUrl(cat.imageUrl)} alt={cat.name} width={40} height={40} className="rounded object-cover" />
                ) : (
                  <span className="text-xs text-gray-400">No image</span>
                )}
              </div>
              <div className="flex justify-between items-center pt-1 border-t border-gray-50">
                <button
                  onClick={() => onSelectCategory(cat.id === selectedCategoryId ? null : cat.id)}
                  className={`text-xs px-2 py-1 rounded flex items-center gap-1 ${
                    cat.id === selectedCategoryId ? 'text-blue-700 bg-blue-100' : 'text-gray-600 bg-gray-100'
                  }`}
                >
                  View subcategories <ChevronRight size={12} />
                </button>
                <div className="flex gap-1">
                  <button onClick={() => handleOpenForm(cat)} className="p-1 text-blue-600 hover:bg-blue-100 rounded transition" title="Edit">
                    <Edit size={14} />
                  </button>
                  <button onClick={() => openDeleteConfirmation(cat.id)} className="p-1 text-red-600 hover:bg-red-100 rounded transition" title="Delete">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* ─── DESKTOP TABLE ─── */}
      <div className="hidden md:block">
        <DataTable columns={columns} data={data} searchKey="name" />
      </div>

      <EditProductModal
        open={openFormModal}
        onClose={handleCloseForm}
        data={categoryData}
        onInputChange={(e) => setCategoryData((prev) => ({ ...prev, [e.target.name]: e.target.value }))}
        onSave={handleFormSubmit}
        isCategoryEdit={true}
      />

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="max-w-sm p-3 md:p-4">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold">Confirm Deletion</DialogTitle>
          </DialogHeader>
          <div className="py-2">
            <p className="text-sm text-gray-600">
              {subcategoryCounts?.[selectedId]
                ? `This category has ${subcategoryCounts[selectedId]} subcategories under it — they'll be orphaned. `
                : ''}
              This action cannot be undone.
            </p>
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

export default CategorySection;
