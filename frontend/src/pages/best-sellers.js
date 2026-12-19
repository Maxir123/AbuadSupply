import React from 'react';
import Link from 'next/link';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import FilteredProductGrid from '@/components/product/FilteredProductGrid';
import axios from 'axios';
import { Flame, ArrowLeft, TrendingUp } from 'lucide-react';

const BestSellersPage = ({ categories }) => {
  return (
    <div className="bg-gradient-to-b from-gray-50 to-gray-100 min-h-screen flex flex-col">
      <Header activeHeading={2} categories={categories} />
      
      <main className="max-w-[1600px] mx-auto px-2.5 sm:px-6 lg:px-10 py-3 sm:py-6 flex-1 w-full">
        {/* Back Navigation - Tightly pulled to the top */}
        <Link
          href="/"
          className="inline-flex items-center text-sm md:text-xs sm:text-sm font-semibold text-gray-500 hover:text-indigo-600 transition-colors mb-2 sm:mb-4 group w-fit"
          aria-label="Back to Home"
        >
          <ArrowLeft className="w-5 md:w-4 md:w-3.5 h-5 md:h-4 md:h-3.5 mr-1 group-hover:-translate-x-1 transition-transform" />
          <span>Back to Home</span>
        </Link>

        {/* --- Hero Banner – Ultra-minimized on mobile --- */}
        <div className="relative bg-gradient-to-r from-yellow-500 via-amber-600 to-orange-600 rounded-xl sm:rounded-3xl overflow-hidden shadow-md mb-4 sm:mb-8">
          <div className="hidden lg:block absolute -top-20 -right-20 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none" />
          
          <div className="relative z-10 px-4 py-3 sm:px-8 sm:py-10 text-white flex items-center justify-between">
            <div>
              <div className="flex items-center gap-1.5 mb-1 sm:mb-2">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/20 backdrop-blur-md text-[10px] sm:text-xs font-black tracking-wider uppercase">
                  <Flame className="w-5 md:w-4 md:w-3 h-5 md:h-4 md:h-3 text-yellow-200 fill-yellow-200" />
                  <span>Hot & Trending</span>
                </span>
              </div>
              
              <h1 className="text-lg sm:text-4xl md:text-5xl font-black tracking-tight leading-tight">
                Best Sellers
              </h1>
              
              <p className="hidden sm:block mt-2 text-sm sm:text-lg text-white/90 max-w-lg leading-relaxed">
                Shop the most popular products across Nigeria right now. Verified customer favorites with high sales velocity.
              </p>
            </div>

            {/* Visual Icon Badge */}
            <div className="flex items-center justify-center bg-white/15 backdrop-blur-md p-2 sm:p-4 rounded-xl border border-white/20 shadow-2xs shrink-0">
              <TrendingUp className="w-5 h-5 sm:w-8 sm:h-8 text-white" />
            </div>
          </div>
        </div>

        {/* Filtered Grid */}
        <FilteredProductGrid 
          categories={categories} 
          baseFilters={{ sort: "best_selling" }} 
        />
      </main>

      <Footer />
    </div>
  );
};

export async function getServerSideProps() {
  const baseURL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

  try {
    const categoriesRes = await axios.get(`${baseURL}/api/categories`);

    return {
      props: {
        categories: categoriesRes?.data?.categories || [],
      },
    };
  } catch (error) {
    console.error("Failed to fetch categories:", error.message);
    return {
      props: {
        categories: [],
      },
    };
  }
}

export default BestSellersPage;