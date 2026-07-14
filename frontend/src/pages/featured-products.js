import React, { useEffect } from "react";
import Link from "next/link";
import { useDispatch, useSelector } from "react-redux";
import { getAllProducts } from "../redux/slices/productSlice";
import ProductCard from "../components/product/ProductCard";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { Sparkles, ArrowLeft, RefreshCw, ShoppingBag } from "lucide-react";

const FeaturedProductsPage = () => {
  const dispatch = useDispatch();
  const {
    allProducts: products,
    isLoading,
    error,
  } = useSelector((state) => state.products);

  useEffect(() => {
    dispatch(getAllProducts());
  }, [dispatch]);

  const featuredProducts = products?.filter((product) => product.isFeatured) || [];

  // Responsive skeleton loader that matches the exact dimensions of your product grid
  const renderSkeletons = (count = 8) => {
    return Array.from({ length: count }).map((_, idx) => (
      <div
        key={`skeleton-${idx}`}
        className="bg-white rounded-xl shadow-2xs p-2.5 sm:p-4 border border-gray-100 animate-pulse flex flex-col justify-between h-[260px] sm:h-[320px]"
      >
        <div className="w-full h-36 sm:h-48 bg-gray-200 rounded-lg mb-3" />
        <div className="space-y-2">
          <div className="h-3.5 bg-gray-200 rounded w-full" />
          <div className="h-3.5 bg-gray-200 rounded w-2/3" />
        </div>
        <div className="flex justify-between items-center pt-2 mt-auto">
          <div className="h-4 bg-gray-300 rounded w-1/3" />
          <div className="h-7 w-7 bg-gray-200 rounded-full" />
        </div>
      </div>
    ));
  };

  return (
    <div className="bg-gradient-to-b from-gray-50 to-gray-100 min-h-screen flex flex-col">
      <Header />

      <main className="max-w-7xl mx-auto px-2.5 sm:px-6 lg:px-8 py-3 sm:py-6 flex-1 w-full">
        {/* Back Navigation - Pulled tightly to the top */}
        <Link
          href="/"
          className="inline-flex items-center text-xs sm:text-sm font-semibold text-gray-500 hover:text-indigo-600 transition-colors mb-2 sm:mb-4 group w-fit"
          aria-label="Back to Home"
        >
          <ArrowLeft className="w-3.5 h-3.5 mr-1 group-hover:-translate-x-1 transition-transform" />
          <span>Back to Home</span>
        </Link>

        {/* --- Hero Banner – Ultra-minimized on mobile --- */}
        <div className="relative bg-gradient-to-r from-amber-500 via-orange-500 to-red-500 rounded-xl sm:rounded-3xl overflow-hidden shadow-md mb-4 sm:mb-8">
          <div className="hidden lg:block absolute -top-20 -right-20 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none" />
          
          <div className="relative z-10 px-4 py-3 sm:px-8 sm:py-10 text-white flex items-center justify-between">
            <div>
              <div className="flex items-center gap-1.5 mb-1 sm:mb-2">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/20 backdrop-blur-md text-[10px] sm:text-xs font-black tracking-wider uppercase">
                  <Sparkles className="w-3 h-3 text-yellow-200 fill-yellow-200" />
                  <span>Top Picks</span>
                </span>
              </div>
              
              <h1 className="text-lg sm:text-4xl md:text-5xl font-black tracking-tight leading-tight">
                Featured Products
              </h1>
              
              <p className="hidden sm:block mt-2 text-sm sm:text-lg text-white/90 max-w-lg leading-relaxed">
                Handpicked campus favorites, trending gear, and top-rated essentials selected just for you.
              </p>
            </div>

            {/* Live Count Badge */}
            <div className="flex flex-col items-end shrink-0">
              <span className="text-xs sm:text-sm font-bold bg-white/15 backdrop-blur-md px-2.5 py-1 sm:px-4 sm:py-2 rounded-lg border border-white/20 shadow-2xs">
                {isLoading ? "..." : `${featuredProducts.length} Items`}
              </span>
            </div>
          </div>
        </div>

        {/* Product Grid – High mobile density layout */}
        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2.5 sm:gap-4 lg:gap-6">
            {renderSkeletons()}
          </div>
        ) : error ? (
          <div className="text-center py-12 bg-white rounded-xl border border-red-100 shadow-2xs max-w-md mx-auto my-6 p-6">
            <p className="text-xs sm:text-sm font-semibold text-red-500 mb-4">{error}</p>
            <button
              onClick={() => dispatch(getAllProducts())}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-red-50 text-red-600 rounded-lg text-xs font-bold hover:bg-red-100 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Try Again</span>
            </button>
          </div>
        ) : featuredProducts.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2.5 sm:gap-4 lg:gap-6">
            {featuredProducts.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        ) : (
          /* E-commerce Friendly Empty State */
          <div className="text-center py-14 bg-white rounded-xl border border-gray-100 shadow-2xs max-w-md mx-auto my-6 p-6">
            <div className="w-12 h-12 bg-amber-50 text-amber-500 rounded-full flex items-center justify-center mx-auto mb-3">
              <ShoppingBag className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-gray-800 mb-1">No Featured Items Yet</h3>
            <p className="text-xs sm:text-sm text-gray-500 mb-5 leading-relaxed">
              We are currently curating a new list of top campus deals. Check back soon or browse our full catalog!
            </p>
            <Link
              href="/products"
              className="inline-block px-6 py-2.5 bg-slate-900 text-white rounded-full text-xs sm:text-sm font-bold shadow-md hover:bg-slate-800 transition-all active:scale-95"
            >
              Browse All Products
            </Link>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default FeaturedProductsPage;