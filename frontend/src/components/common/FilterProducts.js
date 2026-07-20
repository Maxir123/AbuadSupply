import React from "react";

const FilterProducts = ({
  mainCategory,
  subCategory,
  subSubCategory,
  selectedBrand,
  categories,
  subcategories,
  subSubcategories,
  brands,
  handleFilterReset,
  handleCategoryChange,
  handleSubCategoryChange,
  handleSubSubCategoryChange,
  handleBrandChange
}) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2 sm:gap-3 md:gap-4 p-2 sm:p-3 md:p-4 bg-gray-50 rounded-lg border border-gray-200">
    {/* Main Category */}
    <div className="flex flex-col">
      <label className="text-[10px] sm:text-xs md:text-sm font-medium text-gray-600 uppercase tracking-wider mb-0.5">
        Main
      </label>
      <select
        className="w-full text-[11px] sm:text-sm md:text-base p-1.5 sm:p-2 border border-gray-300 rounded-md bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        value={mainCategory}
        onChange={handleCategoryChange}
      >
        <option value="">All</option>
        {categories?.map((cat) => (
          <option key={cat._id} value={cat.slug}>{cat.name}</option>
        ))}
      </select>
    </div>

    {/* Sub Category */}
    <div className="flex flex-col">
      <label className="text-[10px] sm:text-xs md:text-sm font-medium text-gray-600 uppercase tracking-wider mb-0.5">
        Sub
      </label>
      <select
        className="w-full text-[11px] sm:text-sm md:text-base p-1.5 sm:p-2 border border-gray-300 rounded-md bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        value={subCategory}
        onChange={handleSubCategoryChange}
        disabled={!mainCategory}
      >
        <option value="">All</option>
        {subcategories?.map((sub) => (
          <option key={sub._id} value={sub.slug}>{sub.name}</option>
        ))}
      </select>
    </div>

    {/* Sub-Sub Category */}
    <div className="flex flex-col">
      <label className="text-[10px] sm:text-xs md:text-sm font-medium text-gray-600 uppercase tracking-wider mb-0.5">
        Sub-Sub
      </label>
      <select
        className="w-full text-[11px] sm:text-sm md:text-base p-1.5 sm:p-2 border border-gray-300 rounded-md bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        value={subSubCategory}
        onChange={handleSubSubCategoryChange}
        disabled={!subCategory}
      >
        <option value="">All</option>
        {subSubcategories?.map((subSub) => (
          <option key={subSub._id} value={subSub.slug}>{subSub.name}</option>
        ))}
      </select>
    </div>

    {/* Brand + Reset */}
    <div className="flex flex-col">
      <label className="text-[10px] sm:text-xs md:text-sm font-medium text-gray-600 uppercase tracking-wider mb-0.5">
        Brand
      </label>
      <div className="flex gap-1">
        <select
          className="flex-1 text-[11px] sm:text-sm md:text-base p-1.5 sm:p-2 border border-gray-300 rounded-md bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          value={selectedBrand}
          onChange={handleBrandChange}
        >
          <option value="">All</option>
          {brands?.map((brand) => (
            <option key={brand._id} value={brand.name}>{brand.name}</option>
          ))}
        </select>
        <button
          onClick={handleFilterReset}
          className="px-2 sm:px-3 md:px-4 py-1.5 sm:py-2 text-[11px] sm:text-sm md:text-base font-medium bg-gray-200 rounded-md hover:bg-gray-300 focus:ring-2 focus:ring-gray-400 focus:outline-none whitespace-nowrap transition-colors"
          aria-label="Reset filters"
        >
          ✕
        </button>
      </div>
    </div>
  </div>
);

export default FilterProducts;