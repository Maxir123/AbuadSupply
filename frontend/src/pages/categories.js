import React, { useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useDispatch, useSelector } from "react-redux";
import { fetchCategories } from "@/redux/slices/categorySlice";
import Footer from "@/components/layout/Footer";
import Header from "@/components/layout/Header";

const CategoriesPage = () => {
  const dispatch = useDispatch();
  const { categories, loading, error } = useSelector((state) => state.categories);
  const fallbackImage = "/images/category-placeholder.png";

  useEffect(() => {
    dispatch(fetchCategories());
  }, [dispatch]);

  const renderSkeletons = (count = 12) => {
    return Array.from({ length: count }).map((_, idx) => (
      <div
        key={`skeleton-${idx}`}
        className="bg-white rounded-2xl shadow-sm p-4 animate-pulse"
      >
        <div className="relative mx-auto mb-3 h-20 w-20 sm:h-24 sm:w-24 md:h-28 md:w-28 lg:h-32 lg:w-32 rounded-full bg-gray-200" />
        <div className="h-4 bg-gray-200 rounded w-3/4 mx-auto" />
      </div>
    ));
  };

  return (
    <div className="bg-gradient-to-b from-gray-50 to-gray-100 min-h-screen">
      <Header />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Back to Home */}
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-indigo-600 transition-colors mb-6 group"
        >
          <span className="text-lg group-hover:-translate-x-1 transition-transform">←</span>
          Back to Home
        </Link>

        {/* --- Hero Banner – ULTRA minimised on mobile --- */}
        <div className="relative bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-500 rounded-2xl sm:rounded-3xl overflow-hidden shadow-lg mb-6 sm:mb-10">
          {/* Decorative circles – hidden entirely on mobile, visible only on large screens */}
          <div className="hidden lg:block absolute -top-20 -right-20 w-64 h-64 bg-white/10 rounded-full blur-2xl" />
          <div className="hidden lg:block absolute -bottom-16 -left-16 w-48 h-48 bg-white/10 rounded-full blur-2xl" />

          <div className="relative z-10 px-2 py-2 sm:px-8 sm:py-12 text-white flex items-center justify-between">
            <div>
              <h1 className="text-sm sm:text-4xl md:text-5xl font-extrabold tracking-tight">
                Categories
              </h1>
              {/* Description hidden on mobile, visible from sm up */}
              <p className="hidden sm:block mt-2 text-sm sm:text-lg text-white/80 max-w-lg">
                Discover our wide range of products by category. Find exactly what you&apos;re looking for.
              </p>
              {/* Category pill – hidden on mobile, visible from sm */}
              <div className="hidden sm:flex mt-2 sm:mt-4 items-center gap-2 text-sm text-white/60">
                <span className="inline-block px-3 py-1 bg-white/20 backdrop-blur rounded-full">
                  🛍️ {categories?.length || 0} categories
                </span>
              </div>
            </div>
            {/* Optional tiny decorative icon on mobile – keep it minimal */}
            <span className="sm:hidden text-2xl text-white/40">⚡</span>
          </div>
        </div>

        {/* Category Grid – unchanged */}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 md:gap-6">
            {renderSkeletons()}
          </div>
        ) : error ? (
          <div className="text-center py-12">
            <p className="text-red-500">Failed to load categories. Please try again later.</p>
          </div>
        ) : categories && categories.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 md:gap-6">
            {categories.map((category) => (
              <Link
                href={`/category/${category.slug}`}
                key={category._id}
                className="group bg-white rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden border border-gray-100 hover:border-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
              >
                <div className="p-4 sm:p-5 flex flex-col items-center">
                  <div className="relative w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28 lg:w-32 lg:h-32 rounded-full overflow-hidden bg-gray-100 group-hover:bg-indigo-50 transition-colors duration-300">
                    <Image
                      src={category.imageUrl || fallbackImage}
                      alt={category.name}
                      fill
                      className="object-cover group-hover:scale-110 transition-transform duration-300"
                      sizes="(min-width: 1024px) 128px, (min-width: 768px) 112px, (min-width: 640px) 96px, 80px"
                      priority={false}
                    />
                  </div>
                  <p className="mt-3 text-center text-gray-800 font-semibold text-sm sm:text-base group-hover:text-indigo-600 transition-colors">
                    {category.name}
                  </p>
                  <div className="w-8 h-0.5 bg-indigo-200 group-hover:bg-indigo-500 rounded-full transition-colors mt-1" />
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-center py-16">
            <p className="text-gray-500">No categories available at the moment.</p>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default CategoriesPage;