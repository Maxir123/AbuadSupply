import { useState, useEffect, useCallback, useRef } from "react";
import {
  FaTimes,
  FaFilter,
  FaChevronDown,
  FaChevronUp,
  FaSort,
  FaTag,
  FaDollarSign,
  FaStar,
} from "react-icons/fa";

const ProductFilterSidebar = ({
  categories = [],
  onFilterChange,
  isMobile,
  onClose,
}) => {
  // Filter state
  const [filters, setFilters] = useState({
    categories: [],
    minPrice: "",
    maxPrice: "",
    rating: 0,
    sortBy: "ranked",
  });

  // Local price input values (synced with filters)
  const [priceMin, setPriceMin] = useState("");
  const [priceMax, setPriceMax] = useState("");

  // Debounce timer ref
  const priceDebounce = useRef(null);

  // Accordion expanded state
  const [expandedSections, setExpandedSections] = useState({
    sort: true,
    categories: true,
    price: true,
    rating: true,
  });

  // Mobile panel animation state
  const [isOpen, setIsOpen] = useState(false);
  const [shouldRender, setShouldRender] = useState(false);

  // Sync local price inputs with filter state (when parent resets, etc.)
  useEffect(() => {
    setPriceMin(filters.minPrice);
    setPriceMax(filters.maxPrice);
  }, [filters.minPrice, filters.maxPrice]);

  // Mobile open/close
  useEffect(() => {
    if (isMobile) {
      setShouldRender(true);
      requestAnimationFrame(() => setIsOpen(true));
    } else {
      setIsOpen(false);
      const timer = setTimeout(() => setShouldRender(false), 300);
      return () => clearTimeout(timer);
    }
  }, [isMobile]);

  // Emit filter changes
  const emit = useCallback(
    (updated) => {
      setFilters(updated);
      onFilterChange(updated);
    },
    [onFilterChange]
  );

  // Price change handler (with auto‑apply debounce)
  const handlePriceChange = (type, value) => {
    if (type === "min") setPriceMin(value);
    else setPriceMax(value);

    // Clear previous timer
    if (priceDebounce.current) clearTimeout(priceDebounce.current);

    // Debounce apply – after 300ms of inactivity, apply price filter
    priceDebounce.current = setTimeout(() => {
      // Only apply if both fields are empty or both have valid numbers
      const min = value.trim();
      const max = type === "max" ? priceMax : priceMin; // use the other field's current value
      // Actually we need to use the new value and the other current state.
      // Since this callback runs after state update, we need to capture the new values.
      // We'll use a function to get the latest state.
      const newMin = type === "min" ? value : priceMin;
      const newMax = type === "max" ? value : priceMax;
      // Only apply if both are empty or both are numbers (or one empty)
      // We'll simply apply whatever they typed
      emit({ ...filters, minPrice: newMin, maxPrice: newMax });
    }, 300);
  };

  // Handle Enter key in price inputs
  const handlePriceKeyDown = (e) => {
    if (e.key === "Enter") {
      if (priceDebounce.current) clearTimeout(priceDebounce.current);
      emit({ ...filters, minPrice: priceMin, maxPrice: priceMax });
    }
  };

  // Other handlers
  const toggleSection = (section) =>
    setExpandedSections((prev) => ({ ...prev, [section]: !prev[section] }));

  const handleCategoryChange = (categoryId) => {
    const newCategories = filters.categories.includes(categoryId)
      ? filters.categories.filter((id) => id !== categoryId)
      : [...filters.categories, categoryId];
    emit({ ...filters, categories: newCategories });
  };

  const handlePriceApply = () => {
    if (priceDebounce.current) clearTimeout(priceDebounce.current);
    emit({ ...filters, minPrice: priceMin, maxPrice: priceMax });
  };

  const handleRatingChange = (rating) => {
    emit({ ...filters, rating });
  };

  const handleSortChange = (e) => {
    emit({ ...filters, sortBy: e.target.value });
  };

  const resetFilters = () => {
    const blank = {
      categories: [],
      minPrice: "",
      maxPrice: "",
      rating: 0,
      sortBy: "ranked",
    };
    setPriceMin("");
    setPriceMax("");
    emit(blank);
  };

  const activeFiltersCount =
    filters.categories.length +
    (filters.rating > 0 ? 1 : 0) +
    (filters.minPrice || filters.maxPrice ? 1 : 0) +
    (filters.sortBy !== "ranked" ? 1 : 0);

  // ----- Shared filter content -----
  const SidebarContent = () => (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center border-b border-gray-200 pb-4">
        <h3 className="text-lg font-semibold flex items-center gap-2 text-gray-800">
          <FaFilter className="text-blue-500" /> Filters
          {activeFiltersCount > 0 && (
            <span className="bg-blue-100 text-blue-700 text-xs font-medium px-2.5 py-0.5 rounded-full">
              {activeFiltersCount}
            </span>
          )}
        </h3>
        {activeFiltersCount > 0 && (
          <button
            onClick={resetFilters}
            className="text-sm text-blue-600 hover:text-blue-800 font-medium transition-colors"
          >
            Reset all
          </button>
        )}
      </div>

      {/* Sort By */}
      <AccordionSection
        isExpanded={expandedSections.sort}
        onToggle={() => toggleSection("sort")}
        icon={<FaSort />}
        label="Sort By"
      >
        <select
          value={filters.sortBy}
          onChange={handleSortChange}
          className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white text-sm shadow-sm"
        >
          <option value="ranked">⭐ Best Match (Recommended)</option>
          <option value="newest">🆕 Newest First</option>
          <option value="best_selling">🔥 Best Selling</option>
          <option value="price_asc">💰 Price: Low to High</option>
          <option value="price_desc">💰 Price: High to Low</option>
          <option value="rating">⭐ Top Rated</option>
        </select>
      </AccordionSection>

      {/* Categories */}
      {categories.length > 0 && (
        <AccordionSection
          isExpanded={expandedSections.categories}
          onToggle={() => toggleSection("categories")}
          icon={<FaTag />}
          label="Categories"
        >
          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1 custom-scrollbar">
            {categories.map((cat) => {
              const id = String(cat._id || cat.slug);
              const checked = filters.categories.includes(id);
              return (
                <label
                  key={id}
                  className="flex items-center gap-2 text-sm cursor-pointer p-1.5 rounded hover:bg-gray-50 transition-colors"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => handleCategoryChange(id)}
                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500 focus:ring-2"
                  />
                  <span
                    className={
                      checked ? "text-blue-600 font-medium" : "text-gray-700"
                    }
                  >
                    {cat.name}
                  </span>
                </label>
              );
            })}
          </div>
        </AccordionSection>
      )}

      {/* Price Range */}
      <AccordionSection
        isExpanded={expandedSections.price}
        onToggle={() => toggleSection("price")}
        icon={<FaDollarSign />}
        label="Price Range"
      >
        <div className="space-y-3">
          <div className="flex gap-2">
            <input
              type="number"
              placeholder="Min ₦"
              value={priceMin}
              onChange={(e) => handlePriceChange("min", e.target.value)}
              onKeyDown={handlePriceKeyDown}
              className="w-1/2 p-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white shadow-sm"
            />
            <input
              type="number"
              placeholder="Max ₦"
              value={priceMax}
              onChange={(e) => handlePriceChange("max", e.target.value)}
              onKeyDown={handlePriceKeyDown}
              className="w-1/2 p-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white shadow-sm"
            />
          </div>
          <button
            onClick={handlePriceApply}
            className="w-full bg-gray-100 hover:bg-gray-200 active:bg-gray-300 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            Apply
          </button>
          {(filters.minPrice || filters.maxPrice) && (
            <button
              onClick={() => {
                setPriceMin("");
                setPriceMax("");
                emit({ ...filters, minPrice: "", maxPrice: "" });
              }}
              className="w-full text-xs text-blue-600 hover:text-blue-800 font-medium transition-colors"
            >
              Clear price filter
            </button>
          )}
        </div>
      </AccordionSection>

      {/* Minimum Rating */}
      <AccordionSection
        isExpanded={expandedSections.rating}
        onToggle={() => toggleSection("rating")}
        icon={<FaStar />}
        label="Minimum Rating"
      >
        <div className="space-y-1.5">
          {[4, 3, 2, 1].map((star) => (
            <label
              key={star}
              className="flex items-center gap-2 text-sm cursor-pointer p-1.5 rounded hover:bg-gray-50 transition-colors"
            >
              <input
                type="radio"
                name="rating"
                checked={filters.rating === star}
                onChange={() => handleRatingChange(star)}
                className="w-4 h-4 text-yellow-500 border-gray-300 focus:ring-yellow-400 focus:ring-2"
              />
              <div className="flex text-yellow-500">
                {"★".repeat(star)}
                <span className="text-gray-300">{"★".repeat(5 - star)}</span>
              </div>
              <span className="text-gray-500 text-xs">& up</span>
            </label>
          ))}
          <label className="flex items-center gap-2 text-sm cursor-pointer p-1.5 rounded hover:bg-gray-50 transition-colors">
            <input
              type="radio"
              name="rating"
              checked={filters.rating === 0}
              onChange={() => handleRatingChange(0)}
              className="w-4 h-4 text-gray-400 border-gray-300 focus:ring-gray-400 focus:ring-2"
            />
            All ratings
          </label>
        </div>
      </AccordionSection>
    </div>
  );

  // ----- Mobile (with smooth animation) -----
  if (shouldRender) {
    return (
      <div
        className="fixed inset-0 z-50 flex justify-end"
        role="dialog"
        aria-modal="true"
        aria-label="Filter sidebar"
      >
        <div
          className={`absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity duration-300 ${
            isOpen ? "opacity-100" : "opacity-0"
          }`}
          onClick={onClose}
        />
        <div
          className={`relative w-full max-w-xs h-full bg-white shadow-2xl overflow-y-auto transform transition-transform duration-300 ease-out ${
            isOpen ? "translate-x-0" : "translate-x-full"
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="p-5">
            <div className="flex justify-between items-center mb-5 border-b border-gray-200 pb-3">
              <h2 className="text-xl font-bold text-gray-800">Filters</h2>
              <button
                onClick={onClose}
                className="p-2 rounded-full hover:bg-gray-100 transition-colors text-gray-500 hover:text-gray-700"
                aria-label="Close filters"
              >
                <FaTimes />
              </button>
            </div>
            <SidebarContent />
            <button
              onClick={onClose}
              className="mt-6 w-full bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-semibold py-3 rounded-xl shadow-md transition-colors"
            >
              Show Results
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ----- Desktop (sticky sidebar) -----
  return (
    <div className="w-64 lg:w-72 bg-white p-5 rounded-xl shadow-md border border-gray-100 sticky top-24 h-fit max-h-[calc(100vh-8rem)] overflow-y-auto custom-scrollbar">
      <SidebarContent />
    </div>
  );
};

// ----- Accordion with smooth animation -----
const AccordionSection = ({ isExpanded, onToggle, icon, label, children }) => {
  return (
    <div>
      <button
        onClick={onToggle}
        className="w-full flex justify-between items-center py-2 text-left text-gray-700 hover:text-gray-900 transition-colors group"
      >
        <span className="flex items-center gap-2 font-medium">
          <span className="text-gray-400 group-hover:text-gray-600">{icon}</span>
          {label}
        </span>
        {isExpanded ? (
          <FaChevronUp className="text-gray-400" />
        ) : (
          <FaChevronDown className="text-gray-400" />
        )}
      </button>
      <div
        className={`overflow-hidden transition-all duration-300 ease-in-out ${
          isExpanded ? "max-h-[1000px] opacity-100" : "max-h-0 opacity-0"
        }`}
      >
        <div className="pt-2 pb-1">{children}</div>
      </div>
    </div>
  );
};

export default ProductFilterSidebar;