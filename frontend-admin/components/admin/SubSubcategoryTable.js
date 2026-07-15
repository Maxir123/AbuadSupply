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
      item.name.toLowerCase().includes(searchQuery.toLowerCase())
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
      toast.success(`Sub-subcategory ${isEditMode ? 'updated' : 'created'} successfully!`);
      handleCloseForm();
    } else {
      toast.error(result.payload || 'Something went wrong.');
    }
  };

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
            alt="Sub-subcategory"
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
      accessorKey: 'subCategory',
      header: 'Subcategory',
      cell: ({ row }) => {
        const value = row.original.subCategory;
        const subcatId = value?._id || value;
        const parent = subcategories?.find((sc) => sc._id === subcatId);
        return <span className="text-[8px]">{parent?.name || 'No Subcategory'}</span>;
      },
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => (
        <div className="flex gap-0.5">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => handleOpenForm(row.original)}
            className="h-5 w-5 text-blue-600 hover:text-blue-800"
            title="Edit"
          >
            <Edit className="h-3 w-3" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => openDeleteDialog(row.original._id)}
            className="h-5 w-5 text-red-600 hover:text-red-800"
            title="Delete"
          >
            <Trash2 className="h-3 w-3" />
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
        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-400"></div>
      </div>
    );
  }

  return (
    <div className="p-0.5 sm:p-1 bg-gray-50 min-h-screen space-y-0.5">
      {/* ── Header – ultra compact ── */}
      <div className="flex items-center justify-between gap-1 p-1 bg-white rounded border border-gray-100 shadow-sm">
        <div class="flex items-center gap-1">
          <div className="w-5 h-5 rounded bg-blue-50 flex items-center justify-center">
            <Tag className="h-3 w-3 text-blue-600" />
          </div>
          <h2 className="text-[9px] font-bold">Sub-Subcategories</h2>
          <span className="text-[8px] bg-blue-100 text-blue-800 px-1.5 py-0 rounded">
            {subSubcategories?.length || 0}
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
        <div className="relative">
          <Search className="absolute left-1.5 top-1/2 -translate-y-1/2 h-3 w-3 text-gray-400" />
          <Input
            className="pl-6 h-6 text-[8px] border-0 focus-visible:ring-0"
            placeholder="Search by name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* ── DataTable – micro cells ── */}
      <div className="bg-white rounded border border-gray-100 shadow-sm overflow-hidden">
        <DataTable columns={columns} data={data || []} searchKey="name" />
      </div>

      {/* ── Create/Edit Modal (already minimised in its component) ── */}
      <EditSubSubCategoryModal
        open={openFormModal}
        onClose={handleCloseForm}
        data={subSubCategoryData}
        onInputChange={handleInputChange}
        onSave={handleFormSubmit}
        subcategories={subcategories}
      />

      {/* ── Delete Dialog – compact ── */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="max-w-xs p-2">
          <DialogHeader>
            <DialogTitle className="text-[10px] font-bold">Confirm Deletion</DialogTitle>
            <DialogDescription className="text-[8px]">
              This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-1 mt-1">
            <Button variant="outline" size="sm" className="h-5 text-[7px] px-1.5" onClick={() => setDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" size="sm" className="h-5 text-[7px] px-1.5" onClick={handleDelete}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SubSubCategoryTable;