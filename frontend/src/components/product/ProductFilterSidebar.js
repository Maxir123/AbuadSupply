import { useState, useEffect, useCallback, useRef } from "react";
import { 
  Filter, 
  ArrowUpDown, 
  Tag, 
  DollarSign, 
  Star, 
  RotateCcw,
  ChevronRight,
  ChevronDown
} from "lucide-react";

// shadcn/ui components
import { 
  Accordion, 
  AccordionContent, 
  AccordionItem, 
  AccordionTrigger 
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { 
  Sheet, 
  SheetContent, 
  SheetHeader, 
  SheetTitle, 
  SheetFooter 
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";

// ----- Shared Filter Content (Explicit solid white/slate colors) -----
const CategoryNode = ({ category, depth, filters, handleCategoryChange, expandedState, toggleExpand, ancestors = [] }) => {
  const id = String(category._id || category.slug);
  const children = category.subcategories || category.subsubcategories || [];
  const hasChildren = children.length > 0;
  const isExpanded = !!expandedState[id];
  const currentAncestors = [...ancestors, id];

  const getAllChildIds = (cat) => {
    let ids = [String(cat._id || cat.slug)];
    const kids = cat.subcategories || cat.subsubcategories || [];
    kids.forEach(k => {
      ids = ids.concat(getAllChildIds(k));
    });
    return ids;
  };
  
  const childIds = hasChildren ? children.flatMap(c => getAllChildIds(c)) : [];
  const allIds = [id, ...childIds];
  const selectedCount = allIds.filter(cid => filters.categories.includes(cid)).length;
  
  let checkedState = false;
  if (selectedCount === allIds.length) {
    checkedState = true;
  } else if (selectedCount > 0) {
    checkedState = 'indeterminate';
  }

  const handleCheck = () => {
    const isAllSelected = selectedCount === allIds.length;
    handleCategoryChange(allIds, !isAllSelected, ancestors);
  };

  const handleToggle = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (hasChildren) {
      toggleExpand(id);
    }
  };

  return (
    <div className="flex flex-col">
      <div 
        className={`flex items-center py-1 select-none ${depth > 0 ? 'border-l border-slate-200 ml-2 pl-3' : ''}`}
      >
        <div 
          className={`w-5 h-5 flex items-center justify-center shrink-0 mr-1 ${hasChildren ? 'text-slate-400 hover:text-slate-700 cursor-pointer' : ''}`}
          onClick={handleToggle}
        >
          {hasChildren && (
            isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />
          )}
        </div>
        
        <div className="flex items-center gap-2.5 flex-1 cursor-pointer" onClick={handleCheck}>
          <Checkbox
            id={`cat-${id}`}
            checked={checkedState}
            onCheckedChange={() => {}} // handled by parent wrapper
            className="border-slate-300 data-[state=checked]:bg-emerald-600 data-[state=checked]:border-emerald-600 data-[state=indeterminate]:bg-emerald-600 data-[state=indeterminate]:border-emerald-600 pointer-events-none"
          />
          <label
            htmlFor={`cat-${id}`}
            className={`cursor-pointer flex-1 truncate transition-colors pointer-events-none ${
              depth === 0 ? 'text-sm font-medium text-slate-800' :
              depth === 1 ? 'text-[13px] text-slate-600' :
              'text-xs text-slate-500'
            } ${checkedState === true ? 'font-semibold text-emerald-700' : ''}`}
          >
            {category.name}
          </label>
        </div>
      </div>
      
      {hasChildren && isExpanded && (
        <div className="flex flex-col mt-0.5">
          {children.map(child => (
            <CategoryNode 
              key={String(child._id || child.slug)} 
              category={child} 
              depth={depth + 1} 
              filters={filters}
              handleCategoryChange={handleCategoryChange}
              expandedState={expandedState}
              toggleExpand={toggleExpand}
              ancestors={currentAncestors}
            />
          ))}
        </div>
      )}
    </div>
  );
};

const SidebarContent = ({
  categories,
  expandedState,
  toggleExpand,
  filters,
  priceMin,
  priceMax,
  activeFiltersCount,
  resetFilters,
  handleSortChange,
  handleCategoryChange,
  handlePriceChange,
  handlePriceKeyDown,
  handlePriceApply,
  setPriceMin,
  setPriceMax,
  emit,
  handleRatingChange,
  handleCampusChange,
}) => (
  <div className="space-y-3 text-slate-900">
    {/* Header */}
    <div className="flex justify-between items-center border-b border-slate-200 pb-3">
      <div className="flex items-center gap-2">
        <Filter className="w-4 h-4 text-emerald-600" />
        <h3 className="text-sm sm:text-base font-bold text-slate-900">Filters</h3>
        {activeFiltersCount > 0 && (
          <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 text-[11px] px-1.5 py-0 font-extrabold hover:bg-emerald-100">
            {activeFiltersCount}
          </Badge>
        )}
      </div>
      
      {activeFiltersCount > 0 && (
        <Button
          variant="ghost"
          size="sm"
          onClick={resetFilters}
          className="h-6 px-2 text-xs text-slate-500 hover:text-red-600 hover:bg-red-50 flex items-center gap-1 cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Reset</span>
        </Button>
      )}
    </div>

    {/* Accordion Sections */}
    <Accordion 
      type="multiple" 
      defaultValue={["sort", "categories", "price", "rating", "campus"]} 
      className="w-full space-y-1"
    >
      {/* Sort By */}
      <AccordionItem value="sort" className="border-b border-slate-100">
        <AccordionTrigger className="hover:no-underline py-2 text-xs sm:text-sm font-semibold text-slate-800">
          <span className="flex items-center gap-2">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-500" />
            <span>Sort By</span>
          </span>
        </AccordionTrigger>
        <AccordionContent className="pt-1 pb-3">
          <Select value={filters.sortBy} onValueChange={handleSortChange}>
            <SelectTrigger className="w-full h-8 sm:h-9 text-xs sm:text-sm bg-white border-slate-200 text-slate-800 shadow-2xs">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent className="bg-white border-slate-200 text-slate-800 shadow-lg z-[150]">
              <SelectItem value="ranked" className="text-xs sm:text-sm">⭐ Ranking (Recommended)</SelectItem>
              <SelectItem value="newest" className="text-xs sm:text-sm">🆕 Newest First</SelectItem>
              <SelectItem value="best_selling" className="text-xs sm:text-sm">🔥 Best Selling</SelectItem>
              <SelectItem value="price_asc" className="text-xs sm:text-sm">💰 Price: Low to High</SelectItem>
              <SelectItem value="price_desc" className="text-xs sm:text-sm">💰 Price: High to Low</SelectItem>
              <SelectItem value="rating" className="text-xs sm:text-sm">⭐ Top Rated</SelectItem>
            </SelectContent>
          </Select>
        </AccordionContent>
      </AccordionItem>

      {/* Categories */}
      {categories.length > 0 && (
        <AccordionItem value="categories" className="border-b border-slate-100">
          <AccordionTrigger className="hover:no-underline py-2 text-xs sm:text-sm font-semibold text-slate-800">
            <span className="flex items-center gap-2">
              <Tag className="w-3.5 h-3.5 text-slate-500" />
              <span>Categories</span>
            </span>
          </AccordionTrigger>
          <AccordionContent className="pt-1 pb-3">
            <div className="max-h-72 overflow-y-auto pr-2 overscroll-contain">
              <div className="space-y-1 py-1">
                {categories.map((cat) => (
                  <CategoryNode
                    key={String(cat._id || cat.slug)}
                    category={cat}
                    depth={0}
                    filters={filters}
                    handleCategoryChange={handleCategoryChange}
                    expandedState={expandedState}
                    toggleExpand={toggleExpand}
                  />
                ))}
              </div>
            </div>
          </AccordionContent>
        </AccordionItem>
      )}

      {/* Price Range */}
      <AccordionItem value="price" className="border-b border-slate-100">
        <AccordionTrigger className="hover:no-underline py-2 text-xs sm:text-sm font-semibold text-slate-800">
          <span className="flex items-center gap-2">
            <DollarSign className="w-3.5 h-3.5 text-slate-500" />
            <span>Price Range (₦)</span>
          </span>
        </AccordionTrigger>
        <AccordionContent className="pt-1 pb-3 space-y-2">
          <div className="flex gap-2">
            <Input
              type="number"
              placeholder="Min ₦"
              value={priceMin}
              onChange={(e) => handlePriceChange("min", e.target.value)}
              onKeyDown={handlePriceKeyDown}
              className="w-1/2 h-8 text-xs bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:bg-white"
            />
            <Input
              type="number"
              placeholder="Max ₦"
              value={priceMax}
              onChange={(e) => handlePriceChange("max", e.target.value)}
              onKeyDown={handlePriceKeyDown}
              className="w-1/2 h-8 text-xs bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:bg-white"
            />
          </div>
          
          <Button
            variant="outline"
            size="sm"
            onClick={handlePriceApply}
            className="w-full h-7 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-200 transition-colors cursor-pointer"
          >
            Apply Price
          </Button>

          {(filters.minPrice || filters.maxPrice) && (
            <Button
              variant="link"
              size="sm"
              onClick={() => {
                setPriceMin("");
                setPriceMax("");
                emit({ ...filters, minPrice: "", maxPrice: "" });
              }}
              className="w-full h-5 text-[11px] text-slate-500 hover:text-red-600 p-0"
            >
              Clear price filter
            </Button>
          )}
        </AccordionContent>
      </AccordionItem>

      {/* Minimum Rating */}
      <AccordionItem value="rating" className="border-b border-slate-100">
        <AccordionTrigger className="hover:no-underline py-2 text-xs sm:text-sm font-semibold text-slate-800">
          <span className="flex items-center gap-2">
            <Star className="w-3.5 h-3.5 text-slate-500" />
            <span>Minimum Rating</span>
          </span>
        </AccordionTrigger>
        <AccordionContent className="pt-1 pb-2">
          <RadioGroup 
            value={String(filters.rating)} 
            onValueChange={handleRatingChange}
            className="space-y-1.5"
          >
            {[4, 3, 2, 1].map((star) => (
              <div key={star} className="flex items-center space-x-2">
                <RadioGroupItem 
                  value={String(star)} 
                  id={`star-${star}`} 
                  className="text-amber-500 border-slate-300 focus:ring-amber-400"
                />
                <label
                  htmlFor={`star-${star}`}
                  className="flex items-center gap-1 text-xs sm:text-sm cursor-pointer flex-1 select-none py-0.5"
                >
                  <div className="flex text-amber-500 text-xs sm:text-sm tracking-tighter">
                    {"★".repeat(star)}
                    <span className="text-slate-200">{"★".repeat(5 - star)}</span>
                  </div>
                  <span className="text-slate-500 text-[11px] sm:text-xs">& up</span>
                </label>
              </div>
            ))}
            
            <div className="flex items-center space-x-2 pt-1 border-t border-slate-100">
              <RadioGroupItem value="0" id="star-0" className="border-slate-300" />
              <label htmlFor="star-0" className="text-xs sm:text-sm text-slate-600 cursor-pointer select-none py-0.5">
                All ratings
              </label>
            </div>
          </RadioGroup>
        </AccordionContent>
      </AccordionItem>

      {/* Campus Availability */}
      <AccordionItem value="campus" className="border-b-0">
        <AccordionTrigger className="hover:no-underline py-2 text-xs sm:text-sm font-semibold text-slate-800">
          <span className="flex items-center gap-2">
            {/* Using a simple map-pin emoji as icon to avoid adding a new lucide import */}
            <span className="text-slate-500 text-sm leading-none">📍</span>
            <span>Campus Availability</span>
          </span>
        </AccordionTrigger>
        <AccordionContent className="pt-1 pb-2">
          <RadioGroup
            value={filters.campusAvailability}
            onValueChange={handleCampusChange}
            className="space-y-1.5"
          >
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="all" id="campus-all" className="border-slate-300" />
              <label htmlFor="campus-all" className="text-xs sm:text-sm text-slate-600 cursor-pointer select-none py-0.5">
                All locations
              </label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="on_campus" id="campus-on" className="border-slate-300 focus:ring-emerald-400" />
              <label htmlFor="campus-on" className="flex items-center gap-1.5 text-xs sm:text-sm cursor-pointer select-none py-0.5">
                <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                On Campus
              </label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="off_campus" id="campus-off" className="border-slate-300 focus:ring-sky-400" />
              <label htmlFor="campus-off" className="flex items-center gap-1.5 text-xs sm:text-sm cursor-pointer select-none py-0.5">
                <span className="inline-block w-2 h-2 rounded-full bg-sky-500 shrink-0" />
                Off Campus
              </label>
            </div>
          </RadioGroup>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  </div>
);

const ProductFilterSidebar = ({
  categories = [],
  onFilterChange,
  isMobile,
  onClose,
}) => {
  const [expandedState, setExpandedState] = useState({});
  const toggleExpand = (id) => setExpandedState(prev => ({...prev, [id]: !prev[id]}));

  // Filter state
  const [filters, setFilters] = useState({
    categories: [],
    minPrice: "",
    maxPrice: "",
    rating: 0,
    sortBy: "ranked",
    campusAvailability: "all", // "all" | "on_campus" | "off_campus"
  });

  // Local price input values
  const [priceMin, setPriceMin] = useState("");
  const [priceMax, setPriceMax] = useState("");
  const priceDebounce = useRef(null);

  useEffect(() => {
    setPriceMin(filters.minPrice);
    setPriceMax(filters.maxPrice);
  }, [filters.minPrice, filters.maxPrice]);

  const emit = useCallback(
    (updated) => {
      setFilters(updated);
      onFilterChange(updated);
    },
    [onFilterChange]
  );

  const handlePriceChange = (type, value) => {
    if (type === "min") setPriceMin(value);
    else setPriceMax(value);

    if (priceDebounce.current) clearTimeout(priceDebounce.current);
    priceDebounce.current = setTimeout(() => {
      const newMin = type === "min" ? value : priceMin;
      const newMax = type === "max" ? value : priceMax;
      emit({ ...filters, minPrice: newMin, maxPrice: newMax });
    }, 300);
  };

  const handlePriceKeyDown = (e) => {
    if (e.key === "Enter") {
      if (priceDebounce.current) clearTimeout(priceDebounce.current);
      emit({ ...filters, minPrice: priceMin, maxPrice: priceMax });
    }
  };

  const handleCategoryChange = (ids, selectAll, ancestorsToUncheck = []) => {
    let newCats = [...filters.categories];
    const idArray = Array.isArray(ids) ? ids : [ids];
    
    if (selectAll === undefined) {
      if (newCats.includes(ids)) {
        newCats = newCats.filter((id) => id !== ids);
        ancestorsToUncheck.forEach(anc => {
          newCats = newCats.filter(c => c !== anc);
        });
      } else {
        newCats.push(ids);
      }
    } else if (selectAll) {
      idArray.forEach(id => {
        if (!newCats.includes(id)) newCats.push(id);
      });
    } else {
      newCats = newCats.filter(c => !idArray.includes(c));
      ancestorsToUncheck.forEach(anc => {
        newCats = newCats.filter(c => c !== anc);
      });
    }
    emit({ ...filters, categories: newCats });
  };

  const handlePriceApply = () => {
    if (priceDebounce.current) clearTimeout(priceDebounce.current);
    emit({ ...filters, minPrice: priceMin, maxPrice: priceMax });
  };

  const handleRatingChange = (rating) => {
    emit({ ...filters, rating: Number(rating) });
  };

  const handleSortChange = (value) => {
    emit({ ...filters, sortBy: value });
  };

  const handleCampusChange = (value) => {
    emit({ ...filters, campusAvailability: value });
  };

  const resetFilters = () => {
    const blank = {
      categories: [],
      minPrice: "",
      maxPrice: "",
      rating: 0,
      sortBy: "ranked",
      campusAvailability: "all",
    };
    setPriceMin("");
    setPriceMax("");
    emit(blank);
  };

  const activeFiltersCount =
    filters.categories.length +
    (filters.rating > 0 ? 1 : 0) +
    (filters.minPrice || filters.maxPrice ? 1 : 0) +
    (filters.sortBy !== "ranked" ? 1 : 0) +
    (filters.campusAvailability !== "all" ? 1 : 0);

  const sidebarProps = {
    categories,
    expandedState,
    toggleExpand,
    filters,
    priceMin,
    priceMax,
    activeFiltersCount,
    resetFilters,
    handleSortChange,
    handleCategoryChange,
    handlePriceChange,
    handlePriceKeyDown,
    handlePriceApply,
    setPriceMin,
    setPriceMax,
    emit,
    handleRatingChange,
    handleCampusChange,
  };

  // ----- Mobile View (100% Solid White shadcn Sheet / Drawer) -----
  if (isMobile) {
    return (
      <Sheet open={true} onOpenChange={(open) => !open && onClose()}>
        {/* Added explicit bg-white, text-slate-900, opacity-100 to stop see-through! */}
        <SheetContent 
          side="right" 
          className="w-[85%] sm:max-w-md p-0 flex flex-col bg-white !bg-white text-slate-900 border-l border-slate-200 shadow-2xl z-[100] opacity-100"
        >
          <SheetHeader className="p-3.5 border-b border-slate-100 bg-white text-left shrink-0">
            <SheetTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <span>Filter Products</span>
            </SheetTitle>
          </SheetHeader>
          
          <ScrollArea className="flex-1 p-3.5 bg-white">
            <SidebarContent {...sidebarProps} />
          </ScrollArea>
          
          <SheetFooter className="p-3 border-t border-slate-100 mt-auto bg-white shrink-0">
            <Button 
              onClick={onClose} 
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-9 sm:h-10 text-xs sm:text-sm rounded-lg shadow-md cursor-pointer transition-all"
            >
              Show Results
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    );
  }

  // ----- Desktop View (Sticky Solid White Sidebar) -----
  return (
    <div className="w-64 lg:w-72 bg-white text-slate-900 p-4 sm:p-5 rounded-xl shadow-xs border border-slate-200 sticky top-24 max-h-[calc(100vh-7rem)] flex flex-col min-h-0 overflow-y-auto">
      <SidebarContent {...sidebarProps} />
    </div>
  );
};

export default ProductFilterSidebar;