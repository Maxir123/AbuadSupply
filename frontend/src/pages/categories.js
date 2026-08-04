import React, { useEffect, useState } from "react";
import { useRouter } from "next/router";
import Image from "next/image";
import { useDispatch, useSelector } from "react-redux";
import { fetchCategories } from "@/redux/slices/categorySlice";
import Footer from "@/components/layout/Footer";
import Header from "@/components/layout/Header";

const CategoriesPage = () => {
  const dispatch = useDispatch();
  const { categories, loading, error } = useSelector((state) => state.categories);
  const fallbackImage = "/images/category-placeholder.png";
  const router = useRouter();

  const [activeLevel, setActiveLevel] = useState("main"); // 'main', 'sub', 'subsub'
  const [selectedMain, setSelectedMain] = useState(null);
  const [selectedSub, setSelectedSub] = useState(null);

  const currentList = 
    activeLevel === "sub" ? selectedMain?.subcategories || []
    : activeLevel === "subsub" ? selectedSub?.subsubcategories || []
    : categories || [];

  const handleCategoryClick = (category) => {
    if (activeLevel === "main") {
      if (category.subcategories && category.subcategories.length > 0) {
        setSelectedMain(category);
        setActiveLevel("sub");
      } else {
        router.push(`/category/${category.slug}`);
      }
    } else if (activeLevel === "sub") {
      if (category.subsubcategories && category.subsubcategories.length > 0) {
        setSelectedSub(category);
        setActiveLevel("subsub");
      } else {
        router.push(`/category/${category.slug}`);
      }
    } else {
      router.push(`/category/${category.slug}`);
    }
  };

  const handleBack = () => {
    if (activeLevel === "subsub") {
      setActiveLevel("sub");
      setSelectedSub(null);
    } else if (activeLevel === "sub") {
      setActiveLevel("main");
      setSelectedMain(null);
    } else {
      router.push("/");
    }
  };

  const breadcrumbText = 
    activeLevel === "subsub" ? `← Back to ${selectedMain?.name}`
    : activeLevel === "sub" ? `← Back to Categories`
    : `← Back to Home`;

  useEffect(() => {
    dispatch(fetchCategories());
  }, [dispatch]);

  const renderSkeletons = (count = 12) => {
    return Array.from({ length: count }).map((_, idx) => (
      <div
        key={`skeleton-${idx}`}
        className="bg-white rounded-xl sm:rounded-2xl shadow-xs p-3 sm:p-4 animate-pulse border border-gray-100"
      >
        <div className="relative mx-auto mb-2 sm:mb-3 h-14 w-14 sm:h-24 sm:w-24 md:h-28 md:w-28 lg:h-32 lg:w-32 rounded-full bg-gray-200" />
        <div className="h-5 md:h-4 md:h-3 sm:h-4 bg-gray-200 rounded w-5 md:w-4 md:w-3/4 mx-auto" />
      </div>
    ));
  };

  return (
    <div className="bg-gradient-to-b from-gray-50 to-gray-100 min-h-screen flex flex-col">
      <Header />

      <main className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-3 sm:py-6 flex-1 w-full">
        {/* Back to Home - Pulled tighter to reduce spacing */}
        {/* Dynamic Breadcrumbs - Pulled tighter to reduce spacing */}
        <button
          onClick={handleBack}
          className="inline-flex items-center text-sm md:text-xs sm:text-sm font-semibold text-gray-500 hover:text-indigo-600 transition-colors mb-2 sm:mb-4 group bg-transparent border-none p-0 cursor-pointer"
          aria-label="Back"
        >
          <span className="text-base sm:text-lg group-hover:-translate-x-1 transition-transform mr-1">{breadcrumbText.split(' ')[0]}</span>
          <span>{breadcrumbText.split(' ').slice(1).join(' ')}</span>
        </button>

        {/* --- Hero Banner – ULTRA minimised on mobile --- */}
        <div className="relative bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-500 rounded-xl sm:rounded-3xl overflow-hidden shadow-md mb-4 sm:mb-8">
          {/* Decorative circles – hidden entirely on mobile, visible only on large screens */}
          <div className="hidden lg:block absolute -top-20 -right-20 w-64 h-64 bg-white/10 rounded-full blur-2xl" />
          <div className="hidden lg:block absolute -bottom-16 -left-16 w-48 h-48 bg-white/10 rounded-full blur-2xl" />

          <div className="relative z-10 px-4 py-2.5 sm:px-8 sm:py-10 text-white flex items-center justify-between">
            <div>
              <h1 className="text-base sm:text-4xl md:text-5xl font-black tracking-tight">
                {activeLevel === "main" ? "Categories" : activeLevel === "sub" ? selectedMain?.name : selectedSub?.name}
              </h1>
              {/* Description hidden on mobile, visible from sm up */}
              <p className="hidden sm:block mt-2 text-sm sm:text-lg text-white/80 max-w-lg leading-relaxed">
                Discover our wide range of products by category. Find exactly what you&apos;re looking for.
              </p>
              {/* Category pill – hidden on mobile, visible from sm */}
              <div className="hidden sm:flex mt-4 items-center gap-2 text-sm text-white/80">
                <span className="inline-block px-3 py-1.5 md:py-1 bg-white/20 backdrop-blur-md rounded-full font-medium shadow-2xs">
                  🛍️ {currentList.length} categories
                </span>
              </div>
            </div>
            {/* Optional tiny decorative icon on mobile – keep it minimal */}
            <span className="sm:hidden text-lg text-white/60">⚡</span>
          </div>
        </div>

        {/* Category Grid – Compacted for high mobile density */}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5 sm:gap-4 md:gap-6">
            {renderSkeletons()}
          </div>
        ) : error ? (
          <div className="text-center py-10 bg-white rounded-xl border border-red-100 shadow-xs">
            <p className="text-sm md:text-xs sm:text-sm font-medium text-red-500">Failed to load categories. Please try again later.</p>
          </div>
        ) : currentList && currentList.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5 sm:gap-4 md:gap-6">
            {currentList.map((category) => (
              <button
                onClick={() => handleCategoryClick(category)}
                key={category._id}
                className="group bg-white rounded-xl sm:rounded-2xl shadow-2xs hover:shadow-lg transition-all duration-300 overflow-hidden border border-gray-100 hover:border-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1 flex flex-col justify-between cursor-pointer w-full text-left"
              >
                <div className="p-2.5 sm:p-5 flex flex-col items-center flex-1 justify-center w-full">
                  <div className="relative w-14 h-14 sm:w-24 sm:h-24 md:w-28 md:h-28 lg:w-32 lg:h-32 rounded-full overflow-hidden bg-gray-50 group-hover:bg-indigo-50/50 transition-colors duration-300 border border-gray-100 shrink-0">
                    <Image
                      src={category.imageUrl || fallbackImage}
                      alt={category.name}
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-300"
                      sizes="(min-width: 1024px) 128px, (min-width: 768px) 112px, (min-width: 640px) 96px, 56px"
                      priority={false}
                    />
                  </div>
                  <p className="mt-2 sm:mt-3 text-center text-gray-800 font-bold sm:font-semibold text-sm md:text-xs sm:text-base group-hover:text-indigo-600 transition-colors line-clamp-1 w-full">
                    {category.name}
                  </p>
                  <div className="w-6 sm:w-8 h-0.5 bg-indigo-100 group-hover:bg-indigo-500 rounded-full transition-colors mt-1 shrink-0" />
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 bg-white rounded-xl border border-gray-100 shadow-xs">
            <p className="text-sm md:text-xs sm:text-sm text-gray-500">No categories available at the moment.</p>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default CategoriesPage;