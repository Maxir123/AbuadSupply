import React, { useEffect, useState, useRef, useMemo, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import dynamic from "next/dynamic";
import { useSelector } from "react-redux";
import { AiOutlineShoppingCart, AiOutlineHeart } from "react-icons/ai";
import { CgProfile } from "react-icons/cg";
import { SearchIcon, XIcon } from "@heroicons/react/solid";
import { debounce } from "lodash"; // or implement simple debounce yourself

const Cart = dynamic(() => import("../cart/Cart"), { ssr: false });
const Wishlist = dynamic(() => import("../wishlist/WishList"), { ssr: false });

const HeaderUpper = () => {
  const { userInfo } = useSelector((state) => state.user);
  const { cartItems } = useSelector((state) => state.cart);
  const { wishListItems } = useSelector((state) => state.wishList);

  const [openCart, setOpenCart] = useState(false);
  const [openWishlist, setOpenWishlist] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState(null);

  const searchContainerRef = useRef(null);
  const inputRef = useRef(null);

  // ---------- Search API call ----------
  const fetchSearchResults = useCallback(async (query) => {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    setError(null);
    try {
      const res = await fetch(`/api/products/search?q=${encodeURIComponent(query)}`);
      if (!res.ok) throw new Error("Search failed");
      const data = await res.json();
      setSearchResults(data.products || []);
    } catch (err) {
      console.error("Search error:", err);
      setError("Unable to search. Please try again.");
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  }, []);

  // Debounced search (300ms delay)
  const debouncedSearch = useMemo(
    () => debounce((query) => fetchSearchResults(query), 300),
    [fetchSearchResults]
  );

  // Trigger search when searchTerm changes
  useEffect(() => {
    debouncedSearch(searchTerm);
    return () => debouncedSearch.cancel();
  }, [searchTerm, debouncedSearch]);

  // Open dropdown when there are results or loading
  useEffect(() => {
    setIsDropdownOpen(searchTerm.trim() !== "" && (searchResults.length > 0 || isSearching));
  }, [searchTerm, searchResults, isSearching]);

  // Handle outside clicks and Escape key
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };
    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setIsDropdownOpen(false);
        inputRef.current?.blur();
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const onSearchChange = (e) => {
    setSearchTerm(e.target.value);
  };

  const clearSearch = () => {
    setSearchTerm("");
    setSearchResults([]);
    setIsDropdownOpen(false);
    inputRef.current?.focus();
  };

  // Memoize dropdown content
  const searchResultsDropdown = useMemo(() => {
    if (!isDropdownOpen) return null;

    return (
      <div
        className="absolute left-0 top-full mt-2 w-full bg-white rounded-lg shadow-xl border border-gray-200 z-50 py-2 max-h-96 overflow-y-auto"
        role="listbox"
        id="search-results"
      >
        {isSearching ? (
          <div className="flex justify-center py-4">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-green-600" />
          </div>
        ) : error ? (
          <div className="text-center py-4 text-red-500 text-sm">{error}</div>
        ) : searchResults.length === 0 ? (
          <div className="text-center py-4 text-gray-500 text-sm">No products found</div>
        ) : (
          <>
            <h3 className="px-4 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Products
            </h3>
            {searchResults.map((product) => (
              <Link
                href={`/product/${product._id}`}
                key={product._id}
                className="flex items-center px-4 py-3 hover:bg-gray-50 transition-colors"
                onClick={() => setIsDropdownOpen(false)}
                role="option"
              >
                <Image
                  src={product.images[0]?.url || "/placeholder.png"}
                  alt={product.name}
                  width={40}
                  height={40}
                  className="w-10 h-10 mr-4 rounded-md object-cover"
                />
                <div className="flex-1">
                  <span className="text-sm text-gray-800 font-medium block">
                    {product.name}
                  </span>
                  <span className="text-xs text-gray-500">
                    {product.mainCategory} / {product.subCategory}
                  </span>
                </div>
                <span className="text-sm font-semibold text-green-600">
                  ₦{product.discountPrice?.toLocaleString()}
                </span>
              </Link>
            ))}
          </>
        )}
      </div>
    );
  }, [isDropdownOpen, isSearching, error, searchResults]);

  return (
    <header className="hidden md:flex w-full bg-white text-black px-4 py-3 justify-between items-center gap-4 shadow-sm">
      {/* Logo */}
      <Link href="/" className="flex-shrink-0">
        <Image
          src="/logo.png"
          alt="Abuad Supply"
          width={140}
          height={48}
          priority
          className="cursor-pointer object-contain"
        />
      </Link>

      {/* Search Bar with Autocomplete */}
      <div ref={searchContainerRef} className="flex-1 max-w-2xl mx-4 relative">
        <div className="flex items-center h-10 bg-white rounded-full overflow-hidden shadow-sm border border-gray-200 focus-within:ring-2 focus-within:ring-green-500">
          <input
            ref={inputRef}
            type="text"
            placeholder="Search for products, categories, brands..."
            className="w-full px-4 py-2 rounded-l-lg border-0 focus:ring-0 outline-none"
            role="combobox"
            aria-expanded={isDropdownOpen}
            aria-label="Search"
            aria-autocomplete="list"
            aria-controls="search-results"
            value={searchTerm}
            onChange={onSearchChange}
            onFocus={() => setIsDropdownOpen(!!searchTerm.trim())}
          />
          {searchTerm && (
            <button
              onClick={clearSearch}
              className="p-2 text-gray-400 hover:text-gray-600"
              aria-label="Clear search"
            >
              <XIcon className="h-4 w-4" />
            </button>
          )}
          <button
            onClick={() => fetchSearchResults(searchTerm)}
            className="w-12 h-full flex items-center justify-center bg-green-600 hover:bg-green-700 transition-colors cursor-pointer"
            aria-label="Submit search"
          >
            <SearchIcon className="h-5 w-5 text-white" />
          </button>
        </div>
        {searchResultsDropdown}
      </div>

      {/* Action Icons */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => setOpenWishlist(true)}
          className="relative p-2 hover:bg-gray-100 rounded-full transition-colors"
          aria-label="Wishlist"
        >
          <AiOutlineHeart size={24} />
          {wishListItems.length > 0 && (
            <span className="absolute -top-1 -right-1 bg-green-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
              {wishListItems.length}
            </span>
          )}
        </button>

        <button
          onClick={() => setOpenCart(true)}
          className="relative p-2 hover:bg-gray-100 rounded-full transition-colors"
          aria-label="Cart"
        >
          <AiOutlineShoppingCart size={24} />
          {cartItems.length > 0 && (
            <span className="absolute -top-1 -right-1 bg-green-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
              {cartItems.length}
            </span>
          )}
        </button>

        <Link
          href={userInfo?.avatar?.url ? "/user/profile" : "/user/login"}
          className="p-1 hover:bg-gray-100 rounded-full transition-colors"
          aria-label="Profile"
        >
          {userInfo?.avatar?.url ? (
            <Image
              src={userInfo.avatar.url}
              alt={userInfo.name || "Profile"}
              width={32}
              height={32}
              className="w-8 h-8 rounded-full ring-2 ring-gray-200"
            />
          ) : (
            <CgProfile size={28} />
          )}
        </Link>
      </div>

      {/* Popups */}
      {openCart && <Cart setOpenCart={setOpenCart} />}
      {openWishlist && <Wishlist setOpenWishlist={setOpenWishlist} />}
    </header>
  );
};

export default HeaderUpper;