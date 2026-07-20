import React from "react";

const SearchProducts = ({ searchQuery, handleSearchChange }) => (
  <div className="relative w-full">
    <input
      className="w-full bg-white border border-gray-200 rounded-lg 
                 text-xs sm:text-sm md:text-base 
                 p-1.5 sm:p-2 md:p-2.5 
                 pr-8 sm:pr-10 
                 focus:ring-2 focus:ring-blue-400 focus:border-blue-400 
                 outline-none transition-shadow"
      placeholder="Search products..."
      type="text"
      value={searchQuery}
      onChange={handleSearchChange}
    />
    <span className="absolute inset-y-0 right-0 flex items-center pr-2 sm:pr-3 text-gray-400 text-[10px] sm:text-xs">
      🔍
    </span>
  </div>
);

export default SearchProducts;