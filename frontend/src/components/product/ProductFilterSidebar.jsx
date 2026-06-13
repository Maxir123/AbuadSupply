import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { FaTimes, FaFilter, FaChevronDown, FaChevronUp } from "react-icons/fa";

const ProductFilterSidebar = ({ products, onFilterChange, isMobile, onClose }) => {
  const [filters, setFilters] = useState({
    categories: [],
    priceRange: { min: 0, max: Infinity },
    rating: 0,
    sortBy: "newest",
  });
  const [priceMin, setPriceMin] = useState("");
  const [priceMax, setPriceMax] = useState("");
  const [expandedSections, setExpandedSections] = useState({
    categories: true,
    price: true,
    rating: true,
  });

  // Get unique categories from products
  const categories = [...new Set(products.map(p => p.mainCategory).filter(Boolean))];

  const toggleSection = (section) => {
    setExpandedSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const handleCategoryChange = (category) => {
    const newCategories = filters.categories.includes(category)
      ? filters.categories.filter(c => c !== category)
      : [...filters.categories, category];
    const newFilters = { ...filters, categories: newCategories };
    setFilters(newFilters);
    onFilterChange(newFilters);
  };

  const handlePriceApply = () => {
    const min = priceMin ? Number(priceMin) : 0;
    const max = priceMax ? Number(priceMax) : Infinity;
    const newFilters = { ...filters, priceRange: { min, max } };
    setFilters(newFilters);
    onFilterChange(newFilters);
  };

  const handleRatingChange = (rating) => {
    const newFilters = { ...filters, rating };
    setFilters(newFilters);
    onFilterChange(newFilters);
  };

  const handleSortChange = (e) => {
    const newFilters = { ...filters, sortBy: e.target.value };
    setFilters(newFilters);
    onFilterChange(newFilters);
  };

  const resetFilters = () => {
    setFilters({
      categories: [],
      priceRange: { min: 0, max: Infinity },
      rating: 0,
      sortBy: "newest",
    });
    setPriceMin("");
    setPriceMax("");
    onFilterChange({
      categories: [],
      priceRange: { min: 0, max: Infinity },
      rating: 0,
      sortBy: "newest",
    });
  };

  const activeFiltersCount = filters.categories.length + (filters.rating > 0 ? 1 : 0) + (filters.priceRange.min > 0 || isFinite(filters.priceRange.max) ? 1 : 0);

  const SidebarContent = () => (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center border-b pb-3">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <FaFilter className="text-gray-500" /> Filters
          {activeFiltersCount > 0 && (
            <span className="bg-blue-600 text-white text-xs px-2 py-0.5 rounded-full">
              {activeFiltersCount}
            </span>
          )}
        </h3>
        <button onClick={resetFilters} className="text-sm text-blue-600 hover:underline">
          Reset all
        </button>
      </div>

      {/* Sort By */}
      <div>
        <button
          onClick={() => toggleSection("sort")}
          className="w-full flex justify-between items-center font-medium py-2"
        >
          Sort By
          {expandedSections.sort ? <FaChevronUp /> : <FaChevronDown />}
        </button>
        {expandedSections.sort && (
          <div className="mt-2 space-y-2">
            <select
              value={filters.sortBy}
              onChange={handleSortChange}
              className="w-full p-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="newest">Newest First</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating">Top Rated</option>
            </select>
          </div>
        )}
      </div>

      {/* Categories */}
      <div>
        <button
          onClick={() => toggleSection("categories")}
          className="w-full flex justify-between items-center font-medium py-2"
        >
          Categories
          {expandedSections.categories ? <FaChevronUp /> : <FaChevronDown />}
        </button>
        {expandedSections.categories && (
          <div className="mt-2 space-y-2 max-h-48 overflow-y-auto">
            {categories.map(cat => (
              <label key={cat} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={filters.categories.includes(cat)}
                  onChange={() => handleCategoryChange(cat)}
                  className="rounded text-blue-600 focus:ring-blue-500"
                />
                {cat}
              </label>
            ))}
          </div>
        )}
      </div>

      {/* Price Range */}
      <div>
        <button
          onClick={() => toggleSection("price")}
          className="w-full flex justify-between items-center font-medium py-2"
        >
          Price Range
          {expandedSections.price ? <FaChevronUp /> : <FaChevronDown />}
        </button>
        {expandedSections.price && (
          <div className="mt-2 space-y-3">
            <div className="flex gap-2">
              <input
                type="number"
                placeholder="Min ₦"
                value={priceMin}
                onChange={(e) => setPriceMin(e.target.value)}
                className="w-1/2 p-2 border rounded-lg"
              />
              <input
                type="number"
                placeholder="Max ₦"
                value={priceMax}
                onChange={(e) => setPriceMax(e.target.value)}
                className="w-1/2 p-2 border rounded-lg"
              />
            </div>
            <button
              onClick={handlePriceApply}
              className="w-full bg-gray-100 hover:bg-gray-200 py-1 rounded text-sm font-medium"
            >
              Apply
            </button>
          </div>
        )}
      </div>

      {/* Rating */}
      <div>
        <button
          onClick={() => toggleSection("rating")}
          className="w-full flex justify-between items-center font-medium py-2"
        >
          Minimum Rating
          {expandedSections.rating ? <FaChevronUp /> : <FaChevronDown />}
        </button>
        {expandedSections.rating && (
          <div className="mt-2 space-y-2">
            {[4, 3, 2, 1].map(star => (
              <label key={star} className="flex items-center gap-2 text-sm">
                <input
                  type="radio"
                  name="rating"
                  checked={filters.rating === star}
                  onChange={() => handleRatingChange(star)}
                  className="text-yellow-500"
                />
                <div className="flex text-yellow-500">
                  {"★".repeat(star)}{"☆".repeat(5 - star)}
                </div>
                <span className="text-gray-500">& up</span>
              </label>
            ))}
            <label className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                name="rating"
                checked={filters.rating === 0}
                onChange={() => handleRatingChange(0)}
              />
              All ratings
            </label>
          </div>
        )}
      </div>
    </div>
  );

  if (isMobile) {
    return (
      <div className="fixed inset-0 z-50 bg-black/50">
        <div className="absolute right-0 top-0 h-full w-80 bg-white shadow-xl overflow-y-auto">
          <div className="p-4">
            <div className="flex justify-between items-center mb-4 border-b pb-2">
              <h2 className="text-xl font-bold">Filters</h2>
              <button onClick={onClose} className="p-2">
                <FaTimes />
              </button>
            </div>
            <SidebarContent />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-64 bg-white p-4 rounded-lg shadow-sm sticky top-20 h-fit">
      <SidebarContent />
    </div>
  );
};

export default ProductFilterSidebar;