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
  <div className="grid grid-cols-2 md:grid-cols-4 gap-1 p-1 bg-gray-50 rounded-lg">
    {/* Main Category */}
    <div className="flex flex-col">
      <label className="text-[8px] text-gray-500 uppercase tracking-wider">Main</label>
      <select
        className="w-full text-[10px] p-0.5 border rounded bg-white"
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
      <label className="text-[8px] text-gray-500 uppercase tracking-wider">Sub</label>
      <select
        className="w-full text-[10px] p-0.5 border rounded bg-white"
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
      <label className="text-[8px] text-gray-500 uppercase tracking-wider">Sub-Sub</label>
      <select
        className="w-full text-[10px] p-0.5 border rounded bg-white"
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

    {/* Brand + Reset (inline) */}
    <div className="flex flex-col">
      <label className="text-[8px] text-gray-500 uppercase tracking-wider">Brand</label>
      <div className="flex gap-0.5">
        <select
          className="flex-1 text-[10px] p-0.5 border rounded bg-white"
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
          className="text-[10px] px-1.5 py-0.5 bg-gray-200 rounded hover:bg-gray-300 whitespace-nowrap"
        >
          ✕
        </button>
      </div>
    </div>
  </div>
);

export default FilterProducts;