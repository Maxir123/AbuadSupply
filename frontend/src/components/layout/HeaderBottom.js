import React, { useEffect, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSelector } from "react-redux";
import { useRouter } from "next/router";
import dynamic from "next/dynamic";

import { IoIosMenu } from "react-icons/io";
import { CgProfile } from "react-icons/cg";
import { AiOutlineHeart } from "react-icons/ai";
import { SearchIcon, ShoppingCartIcon, XIcon } from "@heroicons/react/solid";
import { X, ChevronRight, Package, MessageSquare, Gift, Heart, Smartphone, Tv, Monitor, ShoppingBag, Shirt, Baby, Gamepad2, Dumbbell, Car, Star } from "lucide-react";

import { navItems } from "../../static/data";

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

  useEffect(() => {
    if (sidebarOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => (document.body.style.overflow = "");
  }, [sidebarOpen]);

  const handleAllClick = useCallback(() => {
    if (typeof window !== "undefined" && window.innerWidth >= 768) {
      router.push("/products");
    } else {
      setSidebarOpen(true);
    }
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
      {/* ========== MOBILE HEADER (compact Konga style) ========== */}
      <div className="block md:hidden bg-white/95 backdrop-blur-sm transition-all duration-300 shadow-sm border-b border-gray-100">
        <div className="flex items-center justify-between px-2 py-0.5">
          {/* Left: Menu & Logo */}
          <div className="flex items-center gap-1">
            <button
              onClick={handleAllClick}
              className="p-1 rounded-full hover:bg-gray-100 transition-colors"
              aria-label="Menu"
            >
              <IoIosMenu size={20} className="text-gray-800" />
            </button>

            <Link href="/" className="flex items-center ml-0.5">
              <Image
                src="/logo.png"
                alt="Abuad Supply"
                width={70}
                height={22}
                className="object-contain"
                priority
                onError={(e) => (e.currentTarget.src = "/fallback.png")}
              />
            </Link>
          </div>

          {/* Right: Profile & Cart */}
          <div className="flex items-center gap-1.5">
            <Link href={profileLink} className="block">
              <div className="w-5 h-5 rounded-full overflow-hidden bg-gray-50 flex items-center justify-center border border-gray-200">
                <ClientOnly fallback={<CgProfile size={14} className="text-gray-700" />}>
                  {profileAvatar ? (
                    <Image
                      src={profileAvatar}
                      width={20}
                      height={20}
                      alt="Profile"
                      className="object-cover w-full h-full"
                      onError={(e) => (e.currentTarget.src = "/fallback.png")}
                    />
                  ) : (
                    <CgProfile size={14} className="text-gray-700" />
                  )}
                </ClientOnly>
              </div>
            </Link>

            <button
              onClick={openWishlist}
              className="relative p-1 rounded-full hover:bg-gray-100 transition-colors"
              aria-label="Wishlist"
            >
              <AiOutlineHeart className="h-4 w-4 text-gray-800" />
              {wishlistCount > 0 && (
                <ClientOnly>
                  <span className="absolute -top-[2px] -right-[2px] bg-green-500 text-white text-[8px] leading-none rounded-full w-3 h-3 flex items-center justify-center font-bold shadow-sm">
                    {wishlistCount}
                  </span>
                </ClientOnly>
              )}
            </button>

            <button
              onClick={openCart}
              className="relative p-1 rounded-full hover:bg-gray-100 transition-colors"
              aria-label="Shopping cart"
            >
              <ShoppingCartIcon className="h-4 w-4 text-gray-800" />
              {cartCount > 0 && (
                <ClientOnly>
                  <span className="absolute -top-[2px] -right-[2px] bg-red-500 text-white text-[8px] leading-none rounded-full w-3 h-3 flex items-center justify-center font-bold shadow-sm">
                    {cartCount}
                  </span>
                </ClientOnly>
              )}
            </button>
          </div>
        </div>

        {/* Search Bar */}
        <div className="px-2 pb-1">
          <div className="flex items-center bg-gray-100 rounded-[4px] px-2 h-[28px] border border-transparent focus-within:border-emerald-300 focus-within:bg-white transition-colors">
            <SearchIcon className="h-3.5 w-3.5 text-gray-500 mr-1.5" />
            <input
              type="text"
              placeholder="Search for products, brands and categories"
              onChange={handleSearchChange}
              className="flex-1 bg-transparent outline-none text-[11px] placeholder-gray-500 text-gray-800"
              aria-label="Search"
            />
          </div>
        </div>

        {/* Horizontal Categories Scroll */}
        <div className="px-2 pb-1 pt-1 border-t border-gray-100 overflow-x-auto hide-scrollbar">
          <div className="flex items-center gap-3 whitespace-nowrap">
            {categories && categories.length > 0 ? (
              categories.map((cat) => (
                <Link 
                  key={cat._id || cat.name}
                  href={`/category/${cat.name.replace(/\s+/g, '-')}`}
                  className="text-[10px] font-medium text-gray-600 hover:text-emerald-600 transition-colors tracking-tight"
                >
                  {cat.name}
                </Link>
              ))
            ) : (
              <div className="text-[10px] text-gray-400">Loading categories...</div>
            )}
          </div>
        </div>
      </div>

      {/* ========== DESKTOP NAVIGATION (no sticky) ========== */}
      <nav className="hidden md:block bg-white/95 backdrop-blur-sm transition-all duration-300 shadow-sm border-b border-gray-100">
        <div className="flex items-center justify-between px-6 h-12 max-w-7xl mx-auto">
          <ul className="flex items-center gap-1">
            <li className="relative group/allbtn">
              <button
                onClick={handleAllClick}
                className="px-3 py-1.5 flex items-center gap-1 text-gray-700 hover:text-emerald-600 font-medium transition-all duration-200 rounded-lg hover:bg-gradient-to-r hover:from-emerald-50 hover:to-teal-50 group"
                aria-label="All categories"
              >
                <IoIosMenu size={18} className="group-hover:rotate-90 transition-transform duration-300" />
                <span>All</span>
              </button>
              
              <div className="absolute top-full left-0 pt-2 w-64 opacity-0 invisible group-hover/allbtn:opacity-100 group-hover/allbtn:visible transition-all duration-300 z-50 transform origin-top translate-y-2 group-hover/allbtn:translate-y-0">
                <div className="bg-white shadow-xl rounded-xl border border-gray-100 py-2">
                  {categories && categories.length > 0 ? (
                    categories.map((cat) => (
                      <div key={cat._id || cat.name} className="group/sub relative px-4 py-2 hover:bg-emerald-50 cursor-pointer transition-colors">
                        <Link href={`/category/${cat.name.replace(/\s+/g, '-')}`} className="flex items-center justify-between text-sm font-medium text-gray-700 group-hover/sub:text-emerald-600">
                          {cat.name}
                          {cat.subCategories && cat.subCategories.length > 0 && (
                            <span className="text-gray-400 group-hover/sub:text-emerald-500 font-bold">&rsaquo;</span>
                          )}
                        </Link>
                        {cat.subCategories && cat.subCategories.length > 0 && (
                          <div className="absolute top-0 left-[99%] ml-0.5 pt-0 w-56 opacity-0 invisible group-hover/sub:opacity-100 group-hover/sub:visible transition-all duration-200 z-50">
                            <div className="bg-white shadow-xl rounded-xl border border-gray-100 py-2">
                              {cat.subCategories.map((sub) => (
                                <Link 
                                  key={sub._id || sub.name}
                                  href={`/category/${cat.name.replace(/\s+/g, '-')}/${sub.name.replace(/\s+/g, '-')}`}
                                  className="block px-4 py-2 text-sm text-gray-600 hover:bg-emerald-50 hover:text-emerald-600 transition-colors"
                                >
                                  {sub.name}
                                </Link>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ))
                  ) : (
                    <div className="px-4 py-3 text-sm text-gray-500">
                      Loading categories...
                    </div>
                  )}
                </div>
              </div>
            </li>

            {navItems.map((item) => (
              <li key={item.url}>
                <Link
                  href={item.url}
                  className="px-3 py-1.5 block text-gray-700 hover:text-emerald-600 font-medium transition-all duration-200 rounded-lg hover:bg-gradient-to-r hover:from-emerald-50 hover:to-teal-50 relative after:absolute after:bottom-0 after:left-1/2 after:-translate-x-1/2 after:w-0 after:h-0.5 after:bg-gradient-to-r after:from-emerald-400 after:to-teal-400 after:transition-all after:duration-300 hover:after:w-4/5"
                >
                  {item.title}
                </Link>
              </li>
            ))}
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
                onClick={closeSidebar}
                className="p-1 rounded-full hover:bg-gray-100 transition-all mr-3"
                aria-label="Close menu"
              >
                <X size={26} className="text-gray-800" />
              </button>
              <Link href="/" onClick={closeSidebar} className="flex items-center">
                <Image
                  src="/logo.png"
                  alt="Abuad Supply"
                  width={110}
                  height={32}
                  className="object-contain"
                  onError={(e) => (e.currentTarget.src = "/fallback.png")}
                />
              </Link>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto hide-scrollbar bg-white">
              
              {/* Need Help? */}
              <Link href="/faq" onClick={closeSidebar} className="flex items-center justify-between p-4 border-b border-gray-100 hover:bg-gray-50 active:bg-gray-100">
                <span className="text-[13px] font-bold text-gray-700 tracking-wide">NEED HELP?</span>
                <ChevronRight size={20} className="text-gray-400" />
              </Link>

              {/* My Account */}
              <div className="border-b border-gray-100">
                <Link href="/user/profile" onClick={closeSidebar} className="flex items-center justify-between p-4 hover:bg-gray-50 active:bg-gray-100">
                  <span className="text-[13px] font-bold text-gray-700 tracking-wide">MY ABUAD SUPPLY ACCOUNT</span>
                  <ChevronRight size={20} className="text-gray-400" />
                </Link>
                
                <div className="px-4 pb-2">
                  <Link href="/user/orders" onClick={closeSidebar} className="flex items-center gap-4 py-3.5 text-[15px] text-gray-700 hover:bg-gray-50 rounded-lg group">
                    <Package size={22} strokeWidth={1.5} className="text-gray-700 group-hover:text-emerald-600" />
                    Orders
                  </Link>
                  <Link href="/user/reviews" onClick={closeSidebar} className="flex items-center gap-4 py-3.5 text-[15px] text-gray-700 hover:bg-gray-50 rounded-lg group">
                    <MessageSquare size={22} strokeWidth={1.5} className="text-gray-700 group-hover:text-emerald-600" />
                    Pending Reviews
                  </Link>
                </div>
              </div>

              {/* Categories */}
              <div className="border-b border-gray-100">
                <div className="flex items-center justify-between p-4">
                  <span className="text-[13px] font-bold text-gray-700 tracking-wide">OUR CATEGORIES</span>
                  <Link href="/products" onClick={closeSidebar} className="text-[13px] font-medium text-orange-500 hover:underline">See All</Link>
                </div>
                
                <div className="px-4 pb-2">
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
                          className="flex items-center gap-4 py-3.5 text-[15px] text-gray-700 hover:bg-gray-50 rounded-lg group"
                        >
                          <Icon size={22} strokeWidth={1.5} className="text-gray-700 group-hover:text-emerald-600" />
                          {cat.name}
                        </Link>
                      );
                    })
                  ) : (
                    <div className="px-4 py-3 text-sm text-gray-500">Loading categories...</div>
                  )}
                </div>
              </div>

              {/* Footer Links */}
              <div className="px-4 py-6 flex flex-col gap-5">
                <Link href="/vendor/login" onClick={closeSidebar} className="text-[15px] text-gray-700 hover:text-emerald-600">Sell on Abuad Supply</Link>
                <Link href="/support" onClick={closeSidebar} className="text-[15px] text-gray-700 hover:text-emerald-600">Service Center</Link>
                <Link href="/support#contact" onClick={closeSidebar} className="text-[15px] text-gray-700 hover:text-emerald-600">Contact us</Link>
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
        .animate-bounce {
          animation: bounce 0.5s ease-in-out;
        }
        @keyframes bounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-3px); }
        }
      `}</style>
    </>
  );
};

export default HeaderBottom;