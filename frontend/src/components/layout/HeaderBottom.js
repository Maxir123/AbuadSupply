import React, { useEffect, useState, useCallback, useMemo, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { debounce } from "lodash";
import { useSelector } from "react-redux";
import { useRouter } from "next/router";
import dynamic from "next/dynamic";
import { IoIosMenu } from "react-icons/io";
import { CgProfile } from "react-icons/cg";
import { MagnifyingGlassIcon as SearchIcon, ShoppingCartIcon } from "@heroicons/react/24/solid";
import { 
  X, ChevronRight, Package, MessageSquare, Gift, Heart, 
  Smartphone, Tv, Monitor, ShoppingBag, Shirt, Baby, 
  Gamepad2, Dumbbell, Car, Bell, BadgeCheck, Compass 
} from "lucide-react";
import { navItems } from "../../static/data";
import { formatNaira } from "@/utils/format";
import axiosInstance from "@/utils/axiosInstance";

const Cart = dynamic(() => import("../cart/Cart"), { ssr: false });
const Wishlist = dynamic(() => import("../wishlist/WishList"), { ssr: false });

const ClientOnly = ({ children, fallback = null }) => {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted ? children : fallback;
};

const HeaderBottom = ({ categories, handleSearchChange }) => {
  const router = useRouter();
  const { userInfo } = useSelector((state) => state.user);
  const { cartItems } = useSelector((state) => state.cart);
  const { wishListItems } = useSelector((state) => state.wishList);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);

  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [socialProfiles, setSocialProfiles] = useState([]);
  const [socialPosts, setSocialPosts] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState(null);
  const unreadNotifications = useSelector((state) => state.social?.unreadNotifications || 0);

  const searchContainerRef = useRef(null);
  const inputRef = useRef(null);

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
      setSearchResults(prodRes.status === "fulfilled" ? prodRes.value.data?.products || [] : []);
      setSocialProfiles(socialRes.status === "fulfilled" ? socialRes.value.data?.profiles || [] : []);
      setSocialPosts(socialRes.status === "fulfilled" ? socialRes.value.data?.posts || [] : []);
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
        className="absolute left-0 top-full mt-1 w-full bg-white rounded-lg shadow-xl border border-gray-200 z-[60] py-2 max-h-96 overflow-y-auto"
        role="listbox"
      >
        {isSearching ? (
          <div className="flex justify-center py-4">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-emerald-600" />
          </div>
        ) : error ? (
          <div className="text-center py-4 text-red-500 text-sm">{error}</div>
        ) : !hasAnyResults ? (
          <div className="text-center py-4 text-gray-500 text-sm">No matching products, creators or posts</div>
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
                    onClick={() => setIsDropdownOpen(false)}
                    className="flex items-center gap-3 px-4 py-2 hover:bg-gray-50 transition-colors"
                    role="option"
                    aria-selected="false"
                  >
                    <div className="w-10 h-10 relative flex-shrink-0 rounded-md overflow-hidden bg-gray-100">
                      <Image
                        src={product.imageUrls?.[0] || product.images?.[0]?.url || "/placeholder.png"}
                        alt={product.name}
                        fill
                        className="object-cover"
                        sizes="40px"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{product.name}</p>
                      <p className="text-xs text-gray-500 truncate">{formatNaira(product.discountPrice ?? product.price ?? product.originalPrice ?? 0)}</p>
                    </div>
                  </Link>
                ))}
              </div>
            )}

            {socialProfiles.length > 0 && (
              <div>
                <h3 className="px-4 py-1.5 text-[11px] font-semibold text-gray-500 uppercase tracking-wider bg-gray-50 border-t border-gray-100">
                  Creators
                </h3>
                {socialProfiles.map((prof) => (
                  <Link
                    href={`/social/u/${prof.handle}`}
                    key={prof._id}
                    onClick={() => setIsDropdownOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 hover:bg-gray-50 transition-colors"
                    role="option"
                    aria-selected="false"
                  >
                    <div className="w-8 h-8 rounded-full overflow-hidden bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center text-xs shrink-0">
                      {prof.avatarUrl ? (
                        <img src={prof.avatarUrl} alt={prof.displayName} className="w-full h-full object-cover" />
                      ) : (
                        (prof.displayName || prof.handle || "U").slice(0, 2).toUpperCase()
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-gray-900 flex items-center gap-1 truncate">
                        {prof.displayName}
                        {prof.isVerified && <BadgeCheck size={12} className="text-emerald-600 shrink-0" />}
                      </p>
                      <p className="text-[11px] text-gray-500 truncate">@{prof.handle}</p>
                    </div>
                  </Link>
                ))}
              </div>
            )}

            {socialPosts.length > 0 && (
              <div>
                <h3 className="px-4 py-1.5 text-[11px] font-semibold text-gray-500 uppercase tracking-wider bg-gray-50 border-t border-gray-100">
                  Posts
                </h3>
                {socialPosts.map((post) => (
                  <Link
                    href={`/social/post/${post._id}`}
                    key={post._id}
                    onClick={() => setIsDropdownOpen(false)}
                    className="block px-4 py-2 hover:bg-gray-50 transition-colors"
                    role="option"
                    aria-selected="false"
                  >
                    <p className="text-xs text-gray-800 truncate">{post.caption || "View post"}</p>
                    <p className="text-[10px] text-gray-500">@{post.authorProfile?.handle || "member"}</p>
                  </Link>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    );
  }, [isDropdownOpen, isSearching, error, hasAnyResults, searchResults, socialProfiles, socialPosts]);

  useEffect(() => {
    if (sidebarOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => (document.body.style.overflow = "");
  }, [sidebarOpen]);

  // Dedicated handler for Mobile: Opens the Jumia sidebar drawer (for top-left menu icon)
  const handleMobileAllClick = useCallback((e) => {
    e.preventDefault();
    setSidebarOpen(true);
  }, []);

  // Dedicated handler for Desktop: Navigates to the products page
  const handleDesktopAllClick = useCallback(() => {
    router.push("/products");
  }, [router]);

  const closeSidebar = useCallback(() => setSidebarOpen(false), []);
  const openCart = useCallback(() => setCartOpen(true), []);
  const closeCart = useCallback(() => setCartOpen(false), []);
  const openWishlist = useCallback(() => setWishlistOpen(true), []);
  const closeWishlist = useCallback(() => setWishlistOpen(false), []);

  const cartCount = useMemo(() => cartItems.length, [cartItems.length]);
  const wishlistCount = useMemo(() => wishListItems.length, [wishListItems.length]);

  const profileAvatar = userInfo?.avatar?.url;
  const profileLink = profileAvatar ? "/user/profile" : "/user/login";

  return (
    <>
      {/* ========== MOBILE HEADER (Compact Konga/Jumia Style) ========== */}
      <div className="block md:hidden bg-white/95 backdrop-blur-sm transition-all duration-300 shadow-xs border-b border-gray-100">
        <div className="flex items-center justify-between px-2.5 py-1.5">
          {/* Left: Menu & Logo */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleMobileAllClick}
              className="p-1 rounded-full hover:bg-gray-100 transition-colors cursor-pointer"
              aria-label="Menu"
            >
              <IoIosMenu size={22} className="text-gray-800" />
            </button>

            <Link href="/" className="flex items-center">
              <Image
                src="/logo.png"
                alt="Abuad Supply"
                width={80}
                height={24}
                className="object-contain"
                style={{ width: "auto", height: "auto" }}
                priority
                onError={(e) => (e.currentTarget.src = "/fallback.png")}
              />
            </Link>
          </div>

          {/* Right: Notifications, Profile & Cart */}
          <div className="flex items-center gap-2">
            <Link
              href={userInfo?._id ? "/user/notifications" : "/user/login"}
              className="relative p-1 rounded-full hover:bg-gray-100 transition-colors"
              aria-label="Notifications"
            >
              <Bell size={18} className="text-gray-800" />
              <ClientOnly>
                {unreadNotifications > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 bg-red-600 text-white text-[9px] leading-none rounded-full min-w-[14px] h-3.5 px-1 flex items-center justify-center font-bold">
                    {unreadNotifications > 99 ? "99+" : unreadNotifications}
                  </span>
                )}
              </ClientOnly>
            </Link>

            <Link href={profileLink} className="block">
              <div className="w-6 h-6 rounded-full overflow-hidden bg-gray-50 flex items-center justify-center border border-gray-200">
                <ClientOnly fallback={<CgProfile size={16} className="text-gray-700" />}>
                  {profileAvatar ? (
                    <Image
                      src={profileAvatar}
                      width={24}
                      height={24}
                      alt="Profile"
                      className="object-cover w-full h-full"
                      onError={(e) => (e.currentTarget.src = "/fallback.png")}
                    />
                  ) : (
                    <CgProfile size={16} className="text-gray-700" />
                  )}
                </ClientOnly>
              </div>
            </Link>

            <button
              type="button"
              onClick={openCart}
              className="relative p-1 rounded-full hover:bg-gray-100 transition-colors cursor-pointer"
              aria-label="Shopping cart"
            >
              <ShoppingCartIcon className="h-5 w-5 text-gray-800" />
              <ClientOnly>
                {cartCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[9px] leading-none rounded-full w-3.5 h-3.5 flex items-center justify-center font-bold shadow-xs">
                    {cartCount}
                  </span>
                )}
              </ClientOnly>
            </button>
          </div>
        </div>

        {/* Search Bar */}
        <div ref={searchContainerRef} className="px-2 pb-1.5 relative">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              fetchSearchResults(searchTerm);
              setIsDropdownOpen(true);
              inputRef.current?.blur();
            }}
            className="flex items-center bg-gray-100 rounded-md px-2 h-8 border border-transparent focus-within:border-emerald-300 focus-within:bg-white transition-colors"
          >
            <SearchIcon className="h-4 w-4 text-gray-500 mr-1.5 shrink-0" />
            <input
              ref={inputRef}
              type="text"
              inputMode="search"
              enterKeyHint="search"
              placeholder="Search products, users or posts..."
              value={searchTerm}
              onChange={onSearchChange}
              onFocus={() => setIsDropdownOpen(!!searchTerm.trim())}
              className="flex-1 bg-transparent outline-none text-[11px] sm:text-xs placeholder-gray-500 text-gray-800 w-full"
              aria-label="Search"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={clearSearch}
                className="p-1 text-gray-400 hover:text-gray-600 ml-1"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </form>
          {searchResultsDropdown}
        </div>

        {/* Horizontal Categories Scroll (With "All" Pill Redirecting to Products Page!) */}
        <div className="px-2 pb-1.5 pt-1 border-t border-gray-100 overflow-x-auto hide-scrollbar">
          <div className="flex items-center gap-2.5 whitespace-nowrap">
            
            <Link
              href="/products"
              className="flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200/60 hover:bg-emerald-100 transition-colors tracking-tight shrink-0 cursor-pointer"
              aria-label="All Products"
            >
              <IoIosMenu size={14} className="text-emerald-700 shrink-0" />
              <span>All</span>
            </Link>

            {/* Social Feed Quick Pill */}
            <Link
              href="/social"
              className="flex items-center gap-1 text-[11px] font-bold text-white bg-emerald-600 hover:bg-emerald-700 px-2.5 py-0.5 rounded transition-colors tracking-tight shrink-0"
            >
              <Compass size={12} />
              <span>Social</span>
            </Link>

            {/* Today's Deals */}
            <Link
              href="/deals"
              className="text-[11px] font-bold text-red-600 hover:text-red-700 transition-colors tracking-tight block py-0.5 whitespace-nowrap"
            >
              Today&apos;s Deals
            </Link>

            {/* Rest of the dynamic categories */}
            <ClientOnly fallback={<div className="text-[11px] text-gray-400 py-0.5">Loading categories...</div>}>
              {categories && categories.length > 0 ? (
                categories.map((cat) => (
                  <Link
                    key={cat._id || cat.name}
                    href={`/category/${cat.name.replace(/\s+/g, '-')}`}
                    className="text-[11px] font-medium text-gray-600 hover:text-emerald-600 transition-colors tracking-tight block py-0.5"
                  >
                    {cat.name}
                  </Link>
                ))
              ) : (
                <div className="text-[11px] text-gray-400 py-0.5">Loading categories...</div>
              )}
            </ClientOnly>
          </div>
        </div>
      </div>

      {/* ========== DESKTOP NAVIGATION ========== */}
      <nav className="hidden md:block bg-white/95 backdrop-blur-sm transition-all duration-300 shadow-xs border-b border-gray-100">
        <div className="flex items-center justify-between px-6 h-12 max-w-7xl mx-auto">
          <ul className="flex items-center gap-1">
            <li className="relative group/allbtn">
              <button
                type="button"
                onClick={handleDesktopAllClick}
                className="px-3 py-1.5 flex items-center gap-1 text-gray-700 hover:text-emerald-600 font-medium transition-all duration-200 rounded-lg hover:bg-gradient-to-r hover:from-emerald-50 hover:to-teal-50 group cursor-pointer"
                aria-label="All categories"
              >
                <IoIosMenu size={18} className="group-hover:rotate-90 transition-transform duration-300" />
                <span>All</span>
              </button>

              <div className="absolute top-full left-0 pt-2 w-64 opacity-0 invisible group-hover/allbtn:opacity-100 group-hover/allbtn:visible transition-all duration-300 z-50 transform origin-top translate-y-2 group-hover/allbtn:translate-y-0">
                <div className="bg-white shadow-xl rounded-xl border border-gray-100 py-2">
                  <ClientOnly fallback={<div className="px-4 py-3 text-sm text-gray-500">Loading categories...</div>}>
                    {categories && categories.length > 0 ? (
                      categories.map((cat) => (
                        <div key={cat._id || cat.name} className="group/sub relative px-4 py-2 hover:bg-emerald-50 cursor-pointer transition-colors">
                          <Link href={`/category/${cat.name.replace(/\s+/g, '-')}`} className="flex items-center justify-between text-sm font-medium text-gray-700 group-hover/sub:text-emerald-600">
                            {cat.name}
                          </Link>
                        </div>
                      ))
                    ) : (
                      <div className="px-4 py-3 text-sm text-gray-500">
                        Loading categories...
                      </div>
                    )}
                  </ClientOnly>
                </div>
              </div>
            </li>

            {navItems.map((item) => {
              const isActive =
                item.url === "/"
                  ? router.pathname === "/"
                  : router.pathname === item.url || router.pathname.startsWith(`${item.url}/`);
              return (
                <li key={item.url}>
                  <Link
                    href={item.url}
                    className={`px-3.5 py-1.5 block font-medium transition-all duration-200 rounded-lg ${
                      isActive
                        ? "bg-emerald-600 text-white shadow-xs"
                        : "text-gray-700 hover:text-emerald-600 hover:bg-emerald-50"
                    }`}
                  >
                    {item.title}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>

      {/* ========== MOBILE SIDEBAR (Jumia Style) ========== */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50">
          <div
            onClick={closeSidebar}
            className="absolute inset-0 bg-black/50 backdrop-blur-[2px] transition-opacity duration-300 animate-fadeIn"
            aria-hidden="true"
          />

          <div className="absolute left-0 top-0 h-full w-[85%] max-w-[320px] bg-white shadow-xl animate-slideInLeft flex flex-col">
            {/* Header */}
            <div className="flex items-center p-4 border-b border-gray-100 bg-white sticky top-0 z-10 h-[60px]">
              <button
                type="button"
                onClick={closeSidebar}
                className="p-1 rounded-full hover:bg-gray-100 transition-all mr-3 cursor-pointer"
                aria-label="Close menu"
              >
                <X size={24} className="text-gray-800" />
              </button>
              <Link href="/" onClick={closeSidebar} className="flex items-center">
                <Image
                  src="/logo.png"
                  alt="Abuad Supply"
                  width={100}
                  height={28}
                  className="object-contain"
                  style={{ width: "auto", height: "auto" }}
                  onError={(e) => (e.currentTarget.src = "/fallback.png")}
                />
              </Link>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto hide-scrollbar bg-white">
              {/* Need Help? */}
              <Link href="/faq" onClick={closeSidebar} className="flex items-center justify-between p-4 border-b border-gray-100 hover:bg-gray-50 active:bg-gray-100">
                <span className="text-[13px] font-bold text-gray-700 tracking-wide">NEED HELP?</span>
                <ChevronRight size={18} className="text-gray-400" />
              </Link>

              {/* My Account */}
              <div className="border-b border-gray-100">
                <Link href="/user/profile" onClick={closeSidebar} className="flex items-center justify-between p-4 hover:bg-gray-50 active:bg-gray-100">
                  <span className="text-[13px] font-bold text-gray-700 tracking-wide">MY ACCOUNT</span>
                  <ChevronRight size={18} className="text-gray-400" />
                </Link>

                <div className="px-4 pb-2">
                  <Link href="/user/orders" onClick={closeSidebar} className="flex items-center gap-3.5 py-3 text-sm text-gray-700 hover:bg-gray-50 rounded-lg group">
                    <Package size={20} strokeWidth={1.5} className="text-gray-700 group-hover:text-emerald-600" />
                    Orders
                  </Link>
                  <Link href="/user/reviews" onClick={closeSidebar} className="flex items-center gap-3.5 py-3 text-sm text-gray-700 hover:bg-gray-50 rounded-lg group">
                    <MessageSquare size={20} strokeWidth={1.5} className="text-gray-700 group-hover:text-emerald-600" />
                    Pending Reviews
                  </Link>
                  <button 
                    onClick={() => { closeSidebar(); openWishlist(); }} 
                    className="w-full flex items-center gap-3.5 py-3 text-sm text-gray-700 hover:bg-gray-50 rounded-lg group text-left"
                  >
                    <Heart size={20} strokeWidth={1.5} className="text-gray-700 group-hover:text-emerald-600" />
                    Saved Items
                  </button>
                </div>
              </div>

              {/* Categories */}
              <div className="border-b border-gray-100">
                <div className="flex items-center justify-between p-4">
                  <span className="text-[13px] font-bold text-gray-700 tracking-wide">OUR CATEGORIES</span>
                  <Link href="/products" onClick={closeSidebar} className="text-[12px] font-medium text-orange-500 hover:underline">See All</Link>
                </div>

                <div className="px-4 pb-2">
                  <ClientOnly fallback={<div className="px-4 py-3 text-sm text-gray-500">Loading categories...</div>}>
                    {categories && categories.length > 0 ? (
                      categories.slice(0, 10).map((cat) => {
                        let Icon = ShoppingBag;
                        const name = cat.name.toLowerCase();
                        if (name.includes('phone') || name.includes('tablet')) Icon = Smartphone;
                        else if (name.includes('appliance')) Icon = Tv;
                        else if (name.includes('electronic')) Icon = Monitor;
                        else if (name.includes('fashion') || name.includes('cloth')) Icon = Shirt;
                        else if (name.includes('baby')) Icon = Baby;
                        else if (name.includes('gam')) Icon = Gamepad2;
                        else if (name.includes('sport') || name.includes('fit')) Icon = Dumbbell;
                        else if (name.includes('auto') || name.includes('car')) Icon = Car;

                        return (
                          <Link
                            key={cat._id || cat.name}
                            href={`/category/${cat.name.replace(/\s+/g, '-')}`}
                            onClick={closeSidebar}
                            className="flex items-center gap-3.5 py-3 text-sm text-gray-700 hover:bg-gray-50 rounded-lg group"
                          >
                            <Icon size={20} strokeWidth={1.5} className="text-gray-700 group-hover:text-emerald-600" />
                            {cat.name}
                          </Link>
                        );
                      })
                    ) : (
                      <div className="px-4 py-3 text-sm text-gray-500">Loading categories...</div>
                    )}
                  </ClientOnly>
                </div>
              </div>

              {/* Footer Links */}
              <div className="px-4 py-6 flex flex-col gap-4">
                <Link href="/deals" onClick={closeSidebar} className="text-sm font-medium text-gray-700 hover:text-emerald-600">Today&apos;s Deals</Link>
                <Link href="/support" onClick={closeSidebar} className="text-sm text-gray-700 hover:text-emerald-600">Support &amp; FAQ</Link>
                <Link href="/support#contact" onClick={closeSidebar} className="text-sm text-gray-700 hover:text-emerald-600">Contact us</Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {cartOpen && <Cart setOpenCart={closeCart} />}
      {wishlistOpen && <Wishlist setOpenWishlist={closeWishlist} />}

      <style jsx global>{`
        @keyframes slideInLeft {
          from {
            transform: translateX(-100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
        @keyframes fadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }
        .animate-slideInLeft {
          animation: slideInLeft 0.3s ease-out;
        }
        .animate-fadeIn {
          animation: fadeIn 0.2s ease-out;
        }
        .hide-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .hide-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </>
  );
};

export default HeaderBottom;