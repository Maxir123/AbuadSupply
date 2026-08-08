import React, { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Tags, Layers, Tag, ListPlus } from 'lucide-react';
import { fetchCategories, fetchSubcategories, fetchSubSubcategories } from '@/redux/adminSlice';
import CollapsibleSection from './CollapsibleSection';
import CategorySection from './CategorySection';
import SubcategorySection from './SubcategorySection';
import SubSubcategorySection from './SubSubcategorySection';
import BulkCreateCategoryModal from './BulkCreateCategoryModal';
import { Button } from '@/components/ui/button';

const getMainCategoryId = (sub) =>
  sub.mainCategory && typeof sub.mainCategory === 'object' ? sub.mainCategory._id : sub.mainCategory;

const getSubCategoryId = (item) =>
  item.subCategory && typeof item.subCategory === 'object' ? item.subCategory._id : item.subCategory;

/**
 * Unified Category / Subcategory / Sub-subcategory management.
 *
 * Each level is fetched once, unfiltered, on mount. Selecting a row in one
 * level filters the level below it client-side (see note below on why we
 * don't re-dispatch fetchSubcategories/fetchSubSubcategories per click).
 */
const CategoryManagement = () => {
  const dispatch = useDispatch();
  const { categories = [], subcategories = [], subSubcategories = [] } = useSelector((state) => state.admin);

  const [initialLoading, setInitialLoading] = useState(true);
  const [openSections, setOpenSections] = useState({ category: true, subcategory: true, subsubcategory: true });
  const [selectedCategoryId, setSelectedCategoryId] = useState(null);
  const [selectedSubcategoryId, setSelectedSubcategoryId] = useState(null);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);

  useEffect(() => {
    // adminSlice's fetchCategories/fetchSubcategories/fetchSubSubcategories all
    // use a `withStaticCache` condition that skips the request once that slice
    // key is already populated - regardless of what filter argument is passed.
    // That means re-dispatching fetchSubcategories(categoryId) on every click
    // would silently no-op after the first fetch. So instead we fetch each
    // list once, unfiltered, and do all cascading filtering client-side below.
    Promise.allSettled([
      dispatch(fetchCategories()),
      dispatch(fetchSubcategories()),
      dispatch(fetchSubSubcategories()),
    ]).finally(() => setInitialLoading(false));
  }, [dispatch]);

  const toggleSection = (key) => setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));

  const handleSelectCategory = (id) => {
    setSelectedCategoryId(id);
    setSelectedSubcategoryId(null); // parent changed - old subcategory selection no longer applies
    if (id) setOpenSections((prev) => ({ ...prev, subcategory: true }));
  };

  const handleSelectSubcategory = (id) => {
    setSelectedSubcategoryId(id);
    if (id) setOpenSections((prev) => ({ ...prev, subsubcategory: true }));
  };

  const visibleSubcategories = useMemo(
    () => (selectedCategoryId ? subcategories.filter((s) => getMainCategoryId(s) === selectedCategoryId) : subcategories),
    [subcategories, selectedCategoryId]
  );

  const visibleSubSubcategories = useMemo(
    () =>
      selectedSubcategoryId
        ? subSubcategories.filter((s) => getSubCategoryId(s) === selectedSubcategoryId)
        : subSubcategories,
    [subSubcategories, selectedSubcategoryId]
  );

  const subcategoryCountsByCategory = useMemo(() => {
    const counts = {};
    subcategories.forEach((s) => {
      const id = getMainCategoryId(s);
      if (id) counts[id] = (counts[id] || 0) + 1;
    });
    return counts;
  }, [subcategories]);

  const subSubCountsBySubcategory = useMemo(() => {
    const counts = {};
    subSubcategories.forEach((s) => {
      const id = getSubCategoryId(s);
      if (id) counts[id] = (counts[id] || 0) + 1;
    });
    return counts;
  }, [subSubcategories]);

  const selectedCategoryName = categories.find((c) => c._id === selectedCategoryId)?.name;
  const selectedSubcategoryName = subcategories.find((s) => s._id === selectedSubcategoryId)?.name;

  if (initialLoading) {
    return (
      <div className="flex justify-center items-center min-h-[200px]">
        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="p-1 sm:p-2 md:p-3 bg-gray-50 min-h-screen space-y-2">
      <div className="px-1 flex items-center justify-between gap-2">
        <div>
          <h1 className="text-base font-bold text-gray-800">Category Management</h1>
          <p className="text-xs text-gray-500">
            Select a category to see its subcategories, then a subcategory to see its sub-subcategories.
          </p>
        </div>
        <Button
          size="sm"
          className="h-8 text-xs gap-1.5 shrink-0"
          onClick={() => setBulkModalOpen(true)}
        >
          <ListPlus size={14} /> Bulk Create
        </Button>
      </div>

      <CollapsibleSection
        icon={Tags}
        title="Main Categories"
        count={categories.length}
        isOpen={openSections.category}
        onToggle={() => toggleSection('category')}
      >
        <CategorySection
          categories={categories}
          selectedCategoryId={selectedCategoryId}
          onSelectCategory={handleSelectCategory}
          subcategoryCounts={subcategoryCountsByCategory}
        />
      </CollapsibleSection>

      <CollapsibleSection
        icon={Layers}
        iconBg="bg-purple-100"
        iconColor="text-purple-600"
        title="Subcategories"
        count={visibleSubcategories.length}
        isOpen={openSections.subcategory}
        onToggle={() => toggleSection('subcategory')}
        filterLabel={selectedCategoryId ? `In: ${selectedCategoryName || '…'}` : null}
        onClearFilter={() => handleSelectCategory(null)}
      >
        <SubcategorySection
          subcategories={visibleSubcategories}
          allCategories={categories}
          selectedCategoryId={selectedCategoryId}
          selectedSubcategoryId={selectedSubcategoryId}
          onSelectSubcategory={handleSelectSubcategory}
          subSubcategoryCounts={subSubCountsBySubcategory}
        />
      </CollapsibleSection>

      <CollapsibleSection
        icon={Tag}
        iconBg="bg-amber-100"
        iconColor="text-amber-600"
        title="Sub-Subcategories"
        count={visibleSubSubcategories.length}
        isOpen={openSections.subsubcategory}
        onToggle={() => toggleSection('subsubcategory')}
        filterLabel={selectedSubcategoryId ? `In: ${selectedSubcategoryName || '…'}` : null}
        onClearFilter={() => handleSelectSubcategory(null)}
      >
        <SubSubcategorySection
          subSubcategories={visibleSubSubcategories}
          allSubcategories={subcategories}
          selectedSubcategoryId={selectedSubcategoryId}
        />
      </CollapsibleSection>

      <BulkCreateCategoryModal
        open={bulkModalOpen}
        onClose={() => setBulkModalOpen(false)}
      />
    </div>
  );
};

export default CategoryManagement;
