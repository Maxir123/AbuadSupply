import React, { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Plus, Trash2, Layers, PackageSearch, Box, Save, X, Loader2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import InlineAlert from '../common/InlineAlert';
import { bulkCreateCategory } from '@/redux/adminSlice';

// ─── Slug auto-generator ──────────────────────────────────────────────────────
const toSlug = (str) =>
  str
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');

// ─── Helpers to work with immutable nested state ──────────────────────────────
const uuid = () => Math.random().toString(36).slice(2, 10);

const makeSubcategory = () => ({ id: uuid(), name: '', slug: '', imageUrl: '', subSubcategories: [] });
const makeSubSubcategory = () => ({ id: uuid(), name: '', slug: '', imageUrl: '' });

const INITIAL_STATE = { name: '', slug: '', imageUrl: '', subcategories: [] };

// ─── Component ────────────────────────────────────────────────────────────────
export default function BulkCreateCategoryModal({ open, onClose }) {
  const dispatch = useDispatch();
  const [tree, setTree] = useState(INITIAL_STATE);
  const [saving, setSaving] = useState(false);
  const [alert, setAlert] = useState(null);

  const reset = () => {
    setTree(INITIAL_STATE);
    setAlert(null);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  // ── Main category field ──────────────────────────────────────────────────
  const setMain = (field, value) =>
    setTree((prev) => ({
      ...prev,
      [field]: value,
      ...(field === 'name' ? { slug: toSlug(value) } : {}),
    }));

  // ── Subcategory operations ───────────────────────────────────────────────
  const addSub = () =>
    setTree((prev) => ({ ...prev, subcategories: [...prev.subcategories, makeSubcategory()] }));

  const removeSub = (subId) =>
    setTree((prev) => ({ ...prev, subcategories: prev.subcategories.filter((s) => s.id !== subId) }));

  const updateSub = (subId, field, value) =>
    setTree((prev) => ({
      ...prev,
      subcategories: prev.subcategories.map((s) =>
        s.id === subId
          ? { ...s, [field]: value, ...(field === 'name' ? { slug: toSlug(value) } : {}) }
          : s
      ),
    }));

  // ── Sub-subcategory operations ───────────────────────────────────────────
  const addSubSub = (subId) =>
    setTree((prev) => ({
      ...prev,
      subcategories: prev.subcategories.map((s) =>
        s.id === subId
          ? { ...s, subSubcategories: [...s.subSubcategories, makeSubSubcategory()] }
          : s
      ),
    }));

  const removeSubSub = (subId, ssId) =>
    setTree((prev) => ({
      ...prev,
      subcategories: prev.subcategories.map((s) =>
        s.id === subId
          ? { ...s, subSubcategories: s.subSubcategories.filter((ss) => ss.id !== ssId) }
          : s
      ),
    }));

  const updateSubSub = (subId, ssId, field, value) =>
    setTree((prev) => ({
      ...prev,
      subcategories: prev.subcategories.map((s) =>
        s.id === subId
          ? {
              ...s,
              subSubcategories: s.subSubcategories.map((ss) =>
                ss.id === ssId
                  ? { ...ss, [field]: value, ...(field === 'name' ? { slug: toSlug(value) } : {}) }
                  : ss
              ),
            }
          : s
      ),
    }));

  // ── Submit ───────────────────────────────────────────────────────────────
  const handleSave = async () => {
    if (!tree.name.trim()) {
      setAlert({ type: 'error', message: 'Main category name is required.' });
      return;
    }

    // Strip client-side UUIDs before sending
    const payload = {
      name: tree.name.trim(),
      slug: tree.slug.trim(),
      imageUrl: tree.imageUrl.trim(),
      subcategories: tree.subcategories
        .filter((s) => s.name.trim())
        .map((s) => ({
          name: s.name.trim(),
          slug: s.slug.trim(),
          imageUrl: s.imageUrl.trim(),
          subSubcategories: s.subSubcategories
            .filter((ss) => ss.name.trim())
            .map((ss) => ({ name: ss.name.trim(), slug: ss.slug.trim(), imageUrl: ss.imageUrl.trim() })),
        })),
    };

    setSaving(true);
    const result = await dispatch(bulkCreateCategory(payload));
    setSaving(false);

    if (result.meta.requestStatus === 'fulfilled') {
      setAlert({ type: 'success', message: `"${payload.name}" category tree created!` });
      setTimeout(() => {
        handleClose();
      }, 1200);
    } else {
      setAlert({ type: 'error', message: result.payload || 'Failed to create category tree.' });
    }
  };

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <Dialog open={open} onOpenChange={(val) => !val && handleClose()}>
      <DialogContent className="max-w-4xl max-h-[88vh] overflow-y-auto bg-gray-50/60 p-0">
        {/* Sticky header */}
        <div className="sticky top-0 z-10 bg-white border-b border-gray-100 px-5 py-3">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-sm font-bold">
              <Layers size={17} className="text-blue-600" />
              Bulk Create Category Tree
            </DialogTitle>
          </DialogHeader>
          <p className="text-xs text-gray-400 mt-0.5">
            Build an entire hierarchy and submit it in one atomic operation.
          </p>
        </div>

        <div className="px-5 py-4 space-y-5">
          <InlineAlert type={alert?.type} message={alert?.message} onClose={() => setAlert(null)} />

          {/* ── Level 1: Main Category ─────────────────────────────────── */}
          <div className="bg-white rounded-lg border border-blue-200 border-l-4 border-l-blue-500 p-4 space-y-3 shadow-sm">
            <p className="text-xs font-bold text-blue-700 uppercase tracking-wide flex items-center gap-1.5">
              <Layers size={13} /> Level 1 — Main Category
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <Label className="text-xs">Name <span className="text-red-500">*</span></Label>
                <Input
                  placeholder="e.g. Computers & Electronics"
                  value={tree.name}
                  onChange={(e) => setMain('name', e.target.value)}
                  className="h-8 text-sm"
                />
              </div>
              <div>
                <Label className="text-xs">Slug (auto-generated)</Label>
                <Input
                  placeholder="e.g. computers-electronics"
                  value={tree.slug}
                  onChange={(e) => setMain('slug', e.target.value)}
                  className="h-8 text-sm"
                />
              </div>
              <div>
                <Label className="text-xs">Image URL (optional)</Label>
                <Input
                  placeholder="https://..."
                  value={tree.imageUrl}
                  onChange={(e) => setMain('imageUrl', e.target.value)}
                  className="h-8 text-sm"
                />
              </div>
            </div>
          </div>

          {/* ── Level 2: Subcategories ────────────────────────────────── */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-purple-700 uppercase tracking-wide flex items-center gap-1.5">
                <PackageSearch size={13} /> Level 2 — Subcategories
              </p>
              <Button size="sm" variant="outline" className="h-7 text-xs border-purple-200 text-purple-700 hover:bg-purple-50" onClick={addSub}>
                <Plus size={12} className="mr-1" /> Add Subcategory
              </Button>
            </div>

            {tree.subcategories.length === 0 && (
              <div className="text-center py-5 bg-white border border-dashed border-gray-200 rounded-lg text-gray-400 text-xs">
                No subcategories yet — click "Add Subcategory" to expand the tree.
              </div>
            )}

            {tree.subcategories.map((sub) => (
              <div
                key={sub.id}
                className="bg-white rounded-lg border border-purple-200 border-l-4 border-l-purple-400 p-4 ml-4 shadow-sm space-y-3"
              >
                {/* Subcategory fields */}
                <div className="flex items-start gap-3">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 flex-1">
                    <div>
                      <Label className="text-xs text-purple-700">Name</Label>
                      <Input
                        placeholder="e.g. Laptops"
                        value={sub.name}
                        onChange={(e) => updateSub(sub.id, 'name', e.target.value)}
                        className="h-8 text-sm border-purple-100 focus-visible:ring-purple-300"
                      />
                    </div>
                    <div>
                      <Label className="text-xs text-purple-700">Slug</Label>
                      <Input
                        placeholder="e.g. laptops"
                        value={sub.slug}
                        onChange={(e) => updateSub(sub.id, 'slug', e.target.value)}
                        className="h-8 text-sm border-purple-100 focus-visible:ring-purple-300"
                      />
                    </div>
                    <div>
                      <Label className="text-xs text-purple-700">Image URL</Label>
                      <Input
                        placeholder="https://..."
                        value={sub.imageUrl}
                        onChange={(e) => updateSub(sub.id, 'imageUrl', e.target.value)}
                        className="h-8 text-sm border-purple-100 focus-visible:ring-purple-300"
                      />
                    </div>
                  </div>
                  <button
                    onClick={() => removeSub(sub.id)}
                    className="mt-5 p-1 text-red-400 hover:text-red-600 hover:bg-red-50 rounded transition"
                    title="Remove subcategory"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>

                {/* ── Level 3: Sub-Subcategories ────────────────────────── */}
                <div className="ml-4 space-y-2 pt-2 border-t border-purple-50">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-amber-700 flex items-center gap-1">
                      <Box size={11} /> Level 3 — Sub-Subcategories
                    </p>
                    <button
                      onClick={() => addSubSub(sub.id)}
                      className="text-xs text-blue-600 hover:text-blue-800 flex items-center gap-0.5 hover:bg-blue-50 px-2 py-0.5 rounded transition"
                    >
                      <Plus size={11} /> Add
                    </button>
                  </div>

                  {sub.subSubcategories.length === 0 && (
                    <p className="text-xs text-gray-400 italic">No sub-subcategories — click "Add" to nest deeper.</p>
                  )}

                  {sub.subSubcategories.map((ss) => (
                    <div
                      key={ss.id}
                      className="flex items-center gap-2 bg-amber-50/40 border border-l-4 border-l-amber-400 border-amber-100 rounded p-2"
                    >
                      <Input
                        placeholder="Name (e.g. Gaming Laptops)"
                        value={ss.name}
                        onChange={(e) => updateSubSub(sub.id, ss.id, 'name', e.target.value)}
                        className="h-7 text-xs flex-1 bg-white"
                      />
                      <Input
                        placeholder="Slug"
                        value={ss.slug}
                        onChange={(e) => updateSubSub(sub.id, ss.id, 'slug', e.target.value)}
                        className="h-7 text-xs flex-1 bg-white hidden sm:block"
                      />
                      <Input
                        placeholder="Image URL"
                        value={ss.imageUrl}
                        onChange={(e) => updateSubSub(sub.id, ss.id, 'imageUrl', e.target.value)}
                        className="h-7 text-xs flex-1 bg-white hidden lg:block"
                      />
                      <button
                        onClick={() => removeSubSub(sub.id, ss.id)}
                        className="p-1 text-red-400 hover:text-red-600 hover:bg-red-50 rounded transition shrink-0"
                        title="Remove"
                      >
                        <X size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Sticky footer */}
        <DialogFooter className="sticky bottom-0 bg-white border-t border-gray-100 px-5 py-3 flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={handleClose} disabled={saving}>
            Cancel
          </Button>
          <Button size="sm" onClick={handleSave} disabled={saving} className="gap-2 min-w-[130px]">
            {saving ? (
              <><Loader2 size={14} className="animate-spin" /> Saving Tree…</>
            ) : (
              <><Save size={14} /> Save Category Tree</>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
