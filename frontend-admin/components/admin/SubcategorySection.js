import React, { useState } from 'react';
import { useDispatch } from 'react-redux';
import { createSubcategory, updateSubcategory, deleteSubcategory } from '@/redux/adminSlice';
import InlineAlert from '../common/InlineAlert';
import { Trash2, Edit, Search, ChevronRight } from 'lucide-react';
import EditSubcategoryModal from '../common/EditSubcategoryModal';
import Image from 'next/image';
import { DataTable } from '@/components/ui/data-table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

const getMainCategoryId = (sub) =>
  sub.mainCategory && typeof sub.mainCategory === 'object' ? sub.mainCategory._id : sub.mainCategory;

/**
 * @param {Array} subcategories - already filtered to the selected category (or all, if none selected)
 * @param {Array} allCategories - full category list, for the name lookup + create-form dropdown
 * @param {string|null} selectedCategoryId - active category filter, used to pre-fill new subcategories
 * @param {string|null} selectedSubcategoryId - subcategory currently being "viewed" (drives the Sub-subcategory section)
 * @param {(id: string|null) => void} onSelectSubcategory - toggles the viewed subcategory
 * @param {Record<string, number>} subSubcategoryCounts - sub-subcategory count per subcategory id
 */
const SubcategorySection = ({
  subcategories,
  allCategories,
  selectedCategoryId,
  selectedSubcategoryId,
  onSelectSubcategory,
  subSubcategoryCounts,
}) => {
  const dispatch = useDispatch();

  const [searchQuery, setSearchQuery] = useState('');
  const [openFormModal, setOpenFormModal] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [subcategoryData, setSubcategoryData] = useState({ name: '', slug: '', imageUrl: '', mainCategory: '' });
  const [alert, setAlert] = useState(null);

  const handleInputChange = (e) =>
    setSubcategoryData((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const filtered = subcategories.filter(
    (sub) =>
      sub.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sub.slug.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleOpenForm = (subcategory = null) => {
    if (subcategory) {
      setIsEditMode(true);
      setSelectedId(subcategory._id);
      setSubcategoryData({
        name: subcategory.name,
        slug: subcategory.slug,
        imageUrl: subcategory.imageUrl,
        mainCategory: getMainCategoryId(subcategory) || '',
      });
    } else {
      setIsEditMode(false);
      // Pre-fill the parent category if we're currently viewing one
      setSubcategoryData({ name: '', slug: '', imageUrl: '', mainCategory: selectedCategoryId || '' });
    }
    setOpenFormModal(true);
  };

  const handleCloseForm = () => {
    setOpenFormModal(false);
    setSelectedId(null);
    setSubcategoryData({ name: '', slug: '', imageUrl: '', mainCategory: '' });
  };

  const handleFormSubmit = async () => {
    const action = isEditMode
      ? updateSubcategory({ subcategoryId: selectedId, subcategoryData })
      : createSubcategory(subcategoryData);

    const result = await dispatch(action);
    if (result.meta.requestStatus === 'fulfilled') {
      setAlert({ type: 'success', message: `Subcategory ${isEditMode ? 'updated' : 'created'} successfully!` });
      handleCloseForm();
    } else {
      setAlert({ type: 'error', message: result.payload || 'Something went wrong.' });
    }
  };

  const handleDeleteSubcategory = async () => {
    const result = await dispatch(deleteSubcategory(selectedId));
    if (result.meta.requestStatus === 'fulfilled') {
      setAlert({ type: 'success', message: 'Subcategory deleted!' });
      if (selectedSubcategoryId === selectedId) onSelectSubcategory(null);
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
          {row.original._id === selectedSubcategoryId && (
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
          <Image src={value} alt="Subcategory" width={32} height={32} className="rounded object-cover" />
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
        if (value && typeof value === 'object' && value.name) {
          return <span className="text-sm">{value.name}</span>;
        }
        const mainCat = allCategories.find((cat) => cat._id === value);
        return <span className="text-sm">{mainCat?.name || 'No Category'}</span>;
      },
    },
    {
      id: 'subSubCount',
      header: 'Sub-subcategories',
      cell: ({ row }) => <span className="text-xs text-gray-500">{subSubcategoryCounts?.[row.original._id] || 0}</span>,
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => (
        <div className="flex gap-1">
          <button
            onClick={() => onSelectSubcategory(row.original._id === selectedSubcategoryId ? null : row.original._id)}
            className={`p-1 rounded transition ${
              row.original._id === selectedSubcategoryId ? 'text-blue-700 bg-blue-100' : 'text-gray-500 hover:bg-gray-100'
            }`}
            title="View sub-subcategories"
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

  const data = filtered.map((sub) => ({
    id: sub._id,
    name: sub.name,
    slug: sub.slug,
    imageUrl: sub.imageUrl,
    mainCategory: sub.mainCategory,
    _id: sub._id,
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
            placeholder="Search by name or slug..."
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
            {selectedCategoryId ? 'No subcategories under this category yet.' : 'No subcategories found.'}
          </div>
        ) : (
          data.map((sub) => {
            const mainCatName =
              sub.mainCategory && typeof sub.mainCategory === 'object'
                ? sub.mainCategory.name
                : allCategories.find((cat) => cat._id === sub.mainCategory)?.name || 'No Category';

            return (
              <div
                key={sub.id}
                className={`bg-white rounded border p-3 shadow-sm space-y-1.5 ${
                  sub.id === selectedSubcategoryId ? 'border-blue-300 bg-blue-50/40' : 'border-gray-100'
                }`}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-semibold text-sm">{sub.name}</p>
                    <p className="text-xs text-gray-500">Slug: {sub.slug}</p>
                    <p className="text-xs text-gray-500">Main: {mainCatName}</p>
                    <p className="text-xs text-gray-500">{subSubcategoryCounts?.[sub.id] || 0} sub-subcategories</p>
                  </div>
                  {sub.imageUrl ? (
                    <Image src={sub.imageUrl} alt={sub.name} width={40} height={40} className="rounded object-cover" />
                  ) : (
                    <span className="text-xs text-gray-400">No image</span>
                  )}
                </div>
                <div className="flex justify-between items-center pt-1 border-t border-gray-50">
                  <button
                    onClick={() => onSelectSubcategory(sub.id === selectedSubcategoryId ? null : sub.id)}
                    className={`text-xs px-2 py-1 rounded flex items-center gap-1 ${
                      sub.id === selectedSubcategoryId ? 'text-blue-700 bg-blue-100' : 'text-gray-600 bg-gray-100'
                    }`}
                  >
                    View sub-subcategories <ChevronRight size={12} />
                  </button>
                  <div className="flex gap-1">
                    <button onClick={() => handleOpenForm(sub)} className="p-1 text-blue-600 hover:bg-blue-100 rounded transition" title="Edit">
                      <Edit size={14} />
                    </button>
                    <button onClick={() => openDeleteConfirmation(sub.id)} className="p-1 text-red-600 hover:bg-red-100 rounded transition" title="Delete">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* ─── DESKTOP TABLE ─── */}
      <div className="hidden md:block">
        <DataTable columns={columns} data={data} searchKey="name" />
      </div>

      <EditSubcategoryModal
        open={openFormModal}
        onClose={handleCloseForm}
        data={subcategoryData}
        onInputChange={handleInputChange}
        onSave={handleFormSubmit}
        categories={allCategories}
      />

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="max-w-sm p-3 md:p-4">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold">Confirm Deletion</DialogTitle>
          </DialogHeader>
          <div className="py-2">
            <p className="text-sm text-gray-600">
              {subSubcategoryCounts?.[selectedId]
                ? `This subcategory has ${subSubcategoryCounts[selectedId]} sub-subcategories under it — they'll be orphaned. `
                : ''}
              This action cannot be undone.
            </p>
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

export default SubcategorySection;
