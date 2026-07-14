import React from "react";

const SearchProducts = ({ searchQuery, handleSearchChange }) => (
  <div className="relative w-full max-w-xs">
    <input
      className="w-full text-xs p-1.5 pr-7 border border-gray-200 rounded-lg focus:ring-1 focus:ring-blue-400 outline-none"
      placeholder="Search products..."
      type="text"
      value={searchQuery}
      onChange={handleSearchChange}
    />
    <span className="absolute inset-y-0 right-0 flex items-center pr-2 text-gray-400 text-[10px]">🔍</span>
  </div>
);

export default SearchProducts;