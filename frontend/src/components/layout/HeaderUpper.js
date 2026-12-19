// components/layout/HeaderUpper.js
import React, { useEffect, useState, useRef, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import dynamic from "next/dynamic";
import { useDispatch, useSelector } from "react-redux";
import { useAuth } from "@clerk/nextjs";
import { AiOutlineShoppingCart, AiOutlineHeart } from "react-icons/ai";
import { CgProfile } from "react-icons/cg";
import { Bell, BadgeCheck } from "lucide-react";
import { MagnifyingGlassIcon as SearchIcon, XMarkIcon as XIcon } from "@heroicons/react/24/solid";
import { debounce } from "lodash";
import axiosInstance from "@/utils/axiosInstance";
import { formatNaira } from "@/utils/format";
import { fetchUnreadNotificationsCount } from "@/redux/slices/socialSlice";

const Cart = dynamic(() => import("../cart/Cart"), { ssr: false });
const Wishlist = dynamic(() => import("../wishlist/WishList"), { ssr: false });

// Client-only wrapper to prevent hydration mismatch
const ClientOnly = ({ children }) => {
  const [hasMounted, setHasMounted] = useState(false);
  useEffect(() => setHasMounted(true), []);
  if (!hasMounted) return null;
  return <>{children}</>;
};

// Badge component that only renders after mount
const Badge = ({ count, tone = "bg-emerald-600" }) => (
  <ClientOnly>
    {count > 0 && (
      <span className={`absolute -top-1 -right-1 ${tone} text-white text-[10px] font-bold rounded-full min-w-[18px] h-[18px] px-1 flex items-center justify-center transition-all duration-200`}>
        {count > 99 ? "99+" : count}
      </span>
    )}
  </ClientOnly>
);

const HeaderUpper = () => {
  const dispatch = useDispatch();
  const { isSignedIn } = useAuth();
  const { userInfo } = useSelector((state) => state.user);
  const { cartItems } = useSelector((state) => state.cart);
  const { wishListItems } = useSelector((state) => state.wishList);
  const unreadNotifications = useSelector((state) => state.social?.unreadNotifications || 0);

  const [openCart, setOpenCart] = useState(false);
  const [openWishlist, setOpenWishlist] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [socialProfiles, setSocialProfiles] = useState([]);
  const [socialPosts, setSocialPosts] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState(null);

  const searchContainerRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (isSignedIn) {
      dispatch(fetchUnreadNotificationsCount());
    }
  }, [isSignedIn, dispatch]);

  // Unified marketplace + social search API
  const fetchSearchResults = async (query) => {
    const q = query.trim();
    if (!q) {
      setSearchResults([]);
      setSocialProfiles([]);
      setSocialPosts([]);
      return;
    }
    setIsSearching(true);
    setError(null);
    try {
      const encoded = encodeURIComponent(q);
      const [prodRes, socialRes] = await Promise.allSettled([
        axiosInstance.get(`/api/products/search?q=${encoded}`),
        axiosInstance.get(`/api/social/search?q=${encoded}&limit=4`),
      ]);
      const products = prodRes.status === "fulfilled" ? prodRes.value.data?.products || [] : [];
      const profiles = socialRes.status === "fulfilled" ? socialRes.value.data?.profiles || [] : [];
      const posts = socialRes.status === "fulfilled" ? socialRes.value.data?.posts || [] : [];
      setSearchResults(products);
      setSocialProfiles(profiles);
      setSocialPosts(posts);
    } catch (err) {
      console.error("Search error:", err);
      setError("Unable to search. Please try again.");
      setSearchResults([]);
      setSocialProfiles([]);
      setSocialPosts([]);
    } finally {
      setIsSearching(false);
    }
  };

  const debouncedSearch = useMemo(() => debounce(fetchSearchResults, 300), []);
  useEffect(() => {
    debouncedSearch(searchTerm);
    return () => debouncedSearch.cancel();
  }, [searchTerm, debouncedSearch]);

  const hasAnyResults = searchResults.length > 0 || socialProfiles.length > 0 || socialPosts.length > 0;

  useEffect(() => {
    setIsDropdownOpen(searchTerm.trim() !== "" && (hasAnyResults || isSearching));
  }, [searchTerm, hasAnyResults, isSearching]);

  // Outside click & escape handlers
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

  const onSearchChange = (e) => setSearchTerm(e.target.value);
  const clearSearch = () => {
    setSearchTerm("");
    setSearchResults([]);
    setSocialProfiles([]);
    setSocialPosts([]);
    setIsDropdownOpen(false);
    inputRef.current?.focus();
  };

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
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-emerald-600" />
          </div>
        ) : error ? (
          <div className="text-center py-4 text-red-500 text-sm">{error}</div>
        ) : !hasAnyResults ? (
          <div className="text-center py-4 text-gray-500 text-sm">No matching products, creators or posts found</div>
        ) : (
          <>
            {searchResults.length > 0 && (
              <div>
                <h3 className="px-4 py-1.5 text-[11px] font-semibold text-gray-500 uppercase tracking-wider bg-gray-50">
                  Products
                </h3>
                {searchResults.slice(0, 6).map((product) => (
                  <Link
                    href={`/product/${product._id}`}
                    key={product._id}
                    className="flex items-center px-4 py-2.5 hover:bg-gray-50 transition-colors"
                    onClick={() => setIsDropdownOpen(false)}
                    role="option"
                  >
                    <div className="relative w-10 h-10 mr-3 rounded-md overflow-hidden bg-gray-100 shrink-0">
                      <Image
                        src={product.images?.[0]?.url || product.imageUrls?.[0] || "/images/placeholder-product.jpg"}
                        alt={product.name}
                        fill
                        className="object-contain"
                        sizes="40px"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="text-sm text-gray-900 font-medium block truncate">{product.name}</span>
                      <span className="text-xs text-gray-500 truncate block">
                        {product.mainCategory}{product.subCategory ? ` / ${product.subCategory}` : ""}
                      </span>
                    </div>
                    <span className="text-sm font-semibold text-emerald-600 ml-2 shrink-0">
                      {formatNaira(product.discountPrice ?? product.price ?? 0)}
                    </span>
                  </Link>
                ))}
              </div>
            )}

            {socialProfiles.length > 0 && (
              <div>
                <h3 className="px-4 py-1.5 text-[11px] font-semibold text-gray-500 uppercase tracking-wider bg-gray-50 border-t border-gray-100">
                  Creators &amp; People
                </h3>
                {socialProfiles.map((prof) => (
                  <Link
                    href={`/social/u/${prof.handle}`}
                    key={prof._id}
                    className="flex items-center px-4 py-2.5 hover:bg-gray-50 transition-colors"
                    onClick={() => setIsDropdownOpen(false)}
                    role="option"
                  >
                    <div className="w-9 h-9 rounded-full overflow-hidden bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center mr-3 shrink-0 text-xs">
                      {prof.avatarUrl ? (
                        <img src={prof.avatarUrl} alt={prof.displayName} className="w-full h-full object-cover" />
                      ) : (
                        (prof.displayName || prof.handle || "U").slice(0, 2).toUpperCase()
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="text-sm text-gray-900 font-medium flex items-center gap-1 truncate">
                        {prof.displayName}
                        {prof.isVerified && <BadgeCheck size={14} className="text-emerald-600 shrink-0" />}
                      </span>
                      <span className="text-xs text-gray-500 block truncate">@{prof.handle} · {prof.followersCount || 0} followers</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}

            {socialPosts.length > 0 && (
              <div>
                <h3 className="px-4 py-1.5 text-[11px] font-semibold text-gray-500 uppercase tracking-wider bg-gray-50 border-t border-gray-100">
                  Social Posts
                </h3>
                {socialPosts.map((post) => (
                  <Link
                    href={`/social/post/${post._id}`}
                    key={post._id}
                    className="flex items-center px-4 py-2.5 hover:bg-gray-50 transition-colors"
                    onClick={() => setIsDropdownOpen(false)}
                    role="option"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-gray-800 truncate">{post.caption || "View social post"}</p>
                      <p className="text-xs text-gray-500 truncate">by @{post.authorProfile?.handle || "member"}</p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    );
  }, [isDropdownOpen, isSearching, error, hasAnyResults, searchResults, socialProfiles, socialPosts]);

  return (
    <header className="hidden md:flex w-full bg-white text-black px-4 py-2.5 justify-between items-center gap-4 shadow-sm">
      {/* Logo */}
      <Link href="/" className="flex-shrink-0 flex flex-col">
        <Image
          src="/logo.png"
          alt="Abuad Supply"
          width={140}
          height={44}
          priority
          className="cursor-pointer object-contain"
          style={{ width: "auto", height: "auto" }}
        />
        <span className="hidden lg:block text-[10px] text-gray-500 font-medium tracking-tight -mt-0.5">
          Spend less, enjoy more.
        </span>
      </Link>

      {/* Search Bar */}
      <div ref={searchContainerRef} className="flex-1 max-w-2xl mx-4 relative">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchSearchResults(searchTerm);
            setIsDropdownOpen(true);
            inputRef.current?.blur();
            // If you have a dedicated results page, navigate instead/also:
            // router.push(`/search?q=${encodeURIComponent(searchTerm)}`);
          }}
          className="flex items-center h-10 bg-white rounded-full overflow-hidden shadow-sm border border-gray-200 focus-within:ring-2 focus-within:ring-green-500"
        >
          <input
            ref={inputRef}
            type="text"
            inputMode="search"
            enterKeyHint="search"
            placeholder="Search for products, users or posts..."
            className="w-full px-4 py-2 text-base rounded-l-lg border-0 focus:ring-0 outline-none"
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
              type="button"
              onClick={clearSearch}
              className="p-2 text-gray-400 hover:text-gray-600"
              aria-label="Clear search"
            >
              <XIcon className="h-4 w-4" />
            </button>
          )}
          <button
            type="submit"
            className="w-12 h-full flex items-center justify-center bg-green-600 hover:bg-green-700 transition-colors cursor-pointer"
            aria-label="Submit search"
          >
            <SearchIcon className="h-5 w-5 text-white" />
          </button>
        </form>
        {searchResultsDropdown}
      </div>

      {/* Action Icons */}
      <div className="flex items-center gap-4">
        {/* Wishlist */}
        <button
          onClick={() => setOpenWishlist(true)}
          className="relative p-2 hover:bg-gray-100 rounded-full transition-colors"
          aria-label="Wishlist"
        >
          <AiOutlineHeart size={24} />
          <Badge count={wishListItems.length} />
        </button>

        {/* Notifications */}
        <Link
          href={isSignedIn ? "/user/notifications" : "/user/login"}
          className="relative p-2 hover:bg-gray-100 rounded-full transition-colors"
          aria-label="Notifications"
        >
          <Bell size={22} className="text-gray-800" />
          <Badge count={unreadNotifications} tone="bg-red-600" />
        </Link>

        {/* Cart */}
        <button
          onClick={() => setOpenCart(true)}
          className="relative p-2 hover:bg-gray-100 rounded-full transition-colors"
          aria-label="Cart"
        >
          <AiOutlineShoppingCart size={24} />
          <Badge count={cartItems.length} />
        </button>

        {/* Profile */}
        <ClientOnly>
          <Link
            href={userInfo?.avatar?.url ? "/user/profile" : "/user/login"}
            className="p-1 hover:bg-gray-100 rounded-full transition-colors"
            aria-label="Profile"
          >
            {userInfo?.avatar?.url ? (
              <div className="relative w-8 h-8">
                <Image
                  src={userInfo.avatar.url}
                  alt={userInfo.name || "Profile"}
                  fill
                  className="rounded-full object-cover ring-2 ring-gray-200"
                  sizes="32px"
                />
              </div>
            ) : (
              <CgProfile size={28} />
            )}
          </Link>
        </ClientOnly>
      </div>

      {/* Popups */}
      {openCart && <Cart setOpenCart={setOpenCart} />}
      {openWishlist && <Wishlist setOpenWishlist={setOpenWishlist} />}
    </header>
  );
};

export default HeaderUpper;