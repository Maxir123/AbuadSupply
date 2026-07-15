import React from "react";

const SearchProducts = ({ searchQuery, handleSearchChange }) => (
  <div className="relative w-full max-w-xs">
    <input
      className="w-full h-6 text-[8px] px-1.5 pl-5 border border-gray-200 rounded-lg focus:ring-1 focus:ring-blue-400 outline-none bg-gray-50/50"
      placeholder="Search…"
      type="text"
      value={searchQuery}
      onChange={handleSearchChange}
    />
    <span className="absolute left-1.5 top-1/2 -translate-y-1/2 text-gray-400 text-[8px]">🔍</span>
  </div>
);

export default SearchProducts;