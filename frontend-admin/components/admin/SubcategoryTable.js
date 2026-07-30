import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { createSubcategory, deleteSubcategory, fetchSubcategories, fetchCategories, updateSubcategory } from '@/redux/adminSlice';
import InlineAlert from '../common/InlineAlert';
import { Trash2, Edit, Layers, Search } from 'lucide-react';
import EditSubcategoryModal from '../common/EditSubcategoryModal';
import Image from 'next/image';
import { DataTable } from '@/components/ui/data-table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

const SubcategoryTable = () => {
  const dispatch = useDispatch();
  const { categories, subcategories, loading } = useSelector((state) => state.admin);

  const [searchQuery, setSearchQuery] = useState('');
  const [filteredSubcategories, setFilteredSubcategories] = useState([]);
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
  const [alert, setAlert] = useState(null);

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

  // Filter subcategories by search query
  useEffect(() => {
    if (!subcategories) return;
    const filtered = subcategories.filter((sub) =>
      sub.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sub.slug.toLowerCase().includes(searchQuery.toLowerCase())
    );
    setFilteredSubcategories(filtered);
  }, [subcategories, searchQuery]);

  const handleOpenForm = (subcategory = null) => {
    if (subcategory) {
      setIsEditMode(true);
      setSelectedSubcategoryId(subcategory._id);
      setSubcategoryData({
        name: subcategory.name,
        slug: subcategory.slug,
        imageUrl: subcategory.imageUrl,
        // Ensure we pass the ID if it's an object, or the ID string itself
        mainCategory: (subcategory.mainCategory && typeof subcategory.mainCategory === 'object') 
          ? subcategory.mainCategory._id 
          : subcategory.mainCategory || '',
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
      setAlert({ type: 'success', message: `Subcategory ${isEditMode ? 'updated' : 'created'} successfully!` });
      handleCloseForm();
    } else {
      setAlert({ type: 'error', message: result.payload || 'Something went wrong.' });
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
      setAlert({ type: 'success', message: 'Subcategory deleted!' });
    } else {
      setAlert({ type: 'error', message: result.payload || 'Failed to delete.' });
    }
    setDeleteDialogOpen(false);
  };

  const openDeleteConfirmation = (id) => {
    setSelectedSubcategoryId(id);
    setDeleteDialogOpen(true);
  };

  // ─── Desktop columns ──────────────────────────────────────────
  const columns = [
    {
      accessorKey: 'name',
      header: 'Name',
      cell: ({ row }) => <span className="text-sm font-medium">{row.original.name}</span>,
    },
    {
      accessorKey: 'slug',
      header: 'Slug',
      cell: ({ row }) => <span className="text-sm">{row.original.slug}</span>,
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
      accessorKey: 'mainCategory',
      header: 'Main Category',
      cell: ({ row }) => {
        const value = row.original.mainCategory;
        // Fix: Handle populated object vs raw ID string
        if (value && typeof value === 'object' && value.name) {
          return <span className="text-sm">{value.name}</span>;
        }
        const mainCat = categories.find((cat) => cat._id === value);
        return <span className="text-sm">{mainCat?.name || 'No Category'}</span>;
      },
    },
    {
      id: 'actions',
      header: 'Actions',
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

  const data = filteredSubcategories.map((sub) => ({
    id: sub._id,
    name: sub.name,
    slug: sub.slug,
    imageUrl: sub.imageUrl,
    mainCategory: sub.mainCategory,
    _id: sub._id,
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
            <Layers className="w-4 h-4" />
          </div>
          <h2 className="text-sm font-bold text-gray-800">Sub Categories</h2>
          <Badge variant="secondary" className="text-xs">
            {subcategories?.length || 0}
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
            placeholder="Search by name or slug..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* ─── MOBILE CARD VIEW ─── */}
      <div className="block md:hidden space-y-2">
        {data.length === 0 ? (
          <div className="p-4 bg-white rounded border border-gray-100 text-center text-sm text-gray-400">
            No subcategories found.
          </div>
        ) : (
          data.map((sub) => {
            // Fix: Handle both populated object and raw ID string
            const mainCatName = (sub.mainCategory && typeof sub.mainCategory === 'object') 
              ? sub.mainCategory.name 
              : categories.find((cat) => cat._id === sub.mainCategory)?.name || 'No Category';

            return (
              <div key={sub.id} className="bg-white rounded border border-gray-100 p-3 shadow-sm space-y-1.5">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-semibold text-sm">{sub.name}</p>
                    <p className="text-xs text-gray-500">Slug: {sub.slug}</p>
                    <p className="text-xs text-gray-500">Main: {mainCatName}</p>
                  </div>
                  {sub.imageUrl ? (
                    <Image
                      src={sub.imageUrl}
                      alt={sub.name}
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
                    onClick={() => handleOpenForm(sub)}
                    className="p-1 text-blue-600 hover:bg-blue-100 rounded transition"
                  >
                    <Edit size={14} />
                  </button>
                  <button
                    onClick={() => openDeleteConfirmation(sub.id)}
                    className="p-1 text-red-600 hover:bg-red-100 rounded transition"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* ─── DESKTOP TABLE ─── */}
      <div className="hidden md:block bg-white rounded border border-gray-100 shadow-sm overflow-hidden">
        <DataTable columns={columns} data={data} searchKey="name" />
      </div>

      <EditSubcategoryModal
        open={openFormModal}
        onClose={handleCloseForm}
        data={subcategoryData}
        onInputChange={handleInputChange}
        onSave={handleFormSubmit}
        categories={categories}
      />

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
            <Button variant="destructive" size="sm" className="h-7 text-sm px-3" onClick={handleDeleteSubcategory}>
              Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SubcategoryTable;