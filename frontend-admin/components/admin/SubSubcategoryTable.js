import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import InlineAlert from '../common/InlineAlert';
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
import { Badge } from '@/components/ui/badge';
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

  const { subSubcategories, subcategories, loading } = useSelector((state) => state.admin);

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
  const [alert, setAlert] = useState(null);

  const handleInputChange = (e) => {
    setSubSubCategoryData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  useEffect(() => {
    dispatch(fetchSubSubcategories());
    dispatch(fetchSubcategories());
  }, [dispatch]);

  useEffect(() => {
    const result = subSubcategories?.filter((item) =>
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.slug.toLowerCase().includes(searchQuery.toLowerCase())
    );
    setFiltered(result);
  }, [subSubcategories, searchQuery]);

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

  const handleFormSubmit = async () => {
    const action = isEditMode
      ? updateSubSubcategory({ id: selectedId, formData: subSubCategoryData })
      : createSubSubcategory(subSubCategoryData);

    const result = await dispatch(action);
    if (result.meta.requestStatus === 'fulfilled') {
      setAlert({ type: 'success', message: `Sub-subcategory ${isEditMode ? 'updated' : 'created'} successfully!` });
      handleCloseForm();
    } else {
      setAlert({ type: 'error', message: result.payload || 'Something went wrong.' });
    }
  };

  const handleDelete = async () => {
    const result = await dispatch(deleteSubSubcategory(selectedId));
    if (result.meta.requestStatus === 'fulfilled') {
      setAlert({ type: 'success', message: 'Sub-subcategory deleted!' });
    } else {
      setAlert({ type: 'error', message: result.payload || 'Failed to delete.' });
    }
    setDeleteDialogOpen(false);
  };

  const openDeleteDialog = (id) => {
    setSelectedId(id);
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
            alt="Sub-subcategory"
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
      accessorKey: 'subCategory',
      header: 'Subcategory',
      cell: ({ row }) => {
        const value = row.original.subCategory;
        const subcatId = value?._id || value;
        const parent = subcategories?.find((sc) => sc._id === subcatId);
        return <span className="text-sm">{parent?.name || 'No Subcategory'}</span>;
      },
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => (
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => handleOpenForm(row.original)}
            className="h-7 w-7 text-blue-600 hover:text-blue-800"
            title="Edit"
          >
            <Edit className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => openDeleteDialog(row.original._id)}
            className="h-7 w-7 text-red-600 hover:text-red-800"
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
      <div className="flex justify-center items-center min-h-[200px]">
        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-gray-400"></div>
      </div>
    );
  }

  return (
    <div className="p-1 sm:p-2 md:p-3 bg-gray-50 min-h-screen space-y-1 sm:space-y-2">
      {/* ── Header ── */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-2 bg-white rounded border border-gray-100 shadow-sm">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded bg-blue-50 flex items-center justify-center">
            <Tag className="h-4 w-4 text-blue-600" />
          </div>
          <h2 className="text-sm font-bold">Sub-Subcategories</h2>
          <Badge variant="secondary" className="text-xs">
            {subSubcategories?.length || 0}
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
        <div className="relative">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
          <Input
            className="pl-7 h-7 text-sm border-0 focus-visible:ring-0"
            placeholder="Search by name or slug..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* ─── MOBILE CARD VIEW (hidden on md+) ─── */}
      <div className="block md:hidden space-y-2">
        {data?.length === 0 ? (
          <div className="p-4 bg-white rounded border border-gray-100 text-center text-sm text-gray-400">
            No sub-subcategories found.
          </div>
        ) : (
          data.map((item) => {
            const parent = subcategories?.find((sc) => sc._id === item.subCategory);
            return (
              <div key={item.id} className="bg-white rounded border border-gray-100 p-3 shadow-sm space-y-1.5">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-semibold text-sm">{item.name}</p>
                    <p className="text-xs text-gray-500">Slug: {item.slug}</p>
                    <p className="text-xs text-gray-500">Parent: {parent?.name || 'No Subcategory'}</p>
                  </div>
                  {item.imageUrl ? (
                    <Image
                      src={item.imageUrl}
                      alt={item.name}
                      width={40}
                      height={40}
                      className="rounded object-cover"
                    />
                  ) : (
                    <span className="text-xs text-gray-400">No image</span>
                  )}
                </div>
                <div className="flex justify-end gap-1 pt-1 border-t border-gray-50">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleOpenForm(item)}
                    className="h-6 w-6 text-blue-600 hover:text-blue-800"
                    title="Edit"
                  >
                    <Edit className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => openDeleteDialog(item.id)}
                    className="h-6 w-6 text-red-600 hover:text-red-800"
                    title="Delete"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* ─── DESKTOP TABLE (hidden on mobile) ─── */}
      <div className="hidden md:block bg-white rounded border border-gray-100 shadow-sm overflow-hidden">
        <DataTable columns={columns} data={data || []} searchKey="name" />
      </div>

      {/* ─── Create/Edit Modal ─── */}
      <EditSubSubCategoryModal
        open={openFormModal}
        onClose={handleCloseForm}
        data={subSubCategoryData}
        onInputChange={handleInputChange}
        onSave={handleFormSubmit}
        subcategories={subcategories}
      />

      {/* ─── Delete Dialog – responsive ─── */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="max-w-sm p-3 md:p-4">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold">Confirm Deletion</DialogTitle>
            <DialogDescription className="text-sm">
              This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 mt-2">
            <Button variant="outline" size="sm" className="h-7 text-sm px-3" onClick={() => setDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" size="sm" className="h-7 text-sm px-3" onClick={handleDelete}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SubSubCategoryTable;