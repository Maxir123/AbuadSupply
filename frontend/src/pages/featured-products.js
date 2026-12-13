import React from "react";
import Link from "next/link";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { Sparkles, ArrowLeft } from "lucide-react";
import FilteredProductGrid from "@/components/product/FilteredProductGrid";
import axios from "axios";

const FeaturedProductsPage = ({ categories }) => {
  return (
    <div className="bg-gradient-to-b from-gray-50 to-gray-100 min-h-screen flex flex-col">
      <Header categories={categories} />

      <main className="max-w-[1600px] mx-auto px-2.5 sm:px-6 lg:px-10 py-3 sm:py-6 flex-1 w-full">
        {/* Back Navigation - Pulled tightly to the top */}
        <Link
          href="/"
          className="inline-flex items-center text-sm md:text-xs sm:text-sm font-semibold text-gray-500 hover:text-indigo-600 transition-colors mb-2 sm:mb-4 group w-fit"
          aria-label="Back to Home"
        >
          <ArrowLeft className="w-5 md:w-4 md:w-3.5 h-5 md:h-4 md:h-3.5 mr-1 group-hover:-translate-x-1 transition-transform" />
          <span>Back to Home</span>
        </Link>

        {/* --- Hero Banner – Ultra-minimized on mobile --- */}
        <div className="relative bg-gradient-to-r from-amber-500 via-orange-500 to-red-500 rounded-xl sm:rounded-3xl overflow-hidden shadow-md mb-4 sm:mb-8">
          <div className="hidden lg:block absolute -top-20 -right-20 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none" />
          
          <div className="relative z-10 px-4 py-3 sm:px-8 sm:py-10 text-white flex items-center justify-between">
            <div>
              <div className="flex items-center gap-1.5 mb-1 sm:mb-2">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/20 backdrop-blur-md text-[10px] sm:text-xs font-black tracking-wider uppercase">
                  <Sparkles className="w-5 md:w-4 md:w-3 h-5 md:h-4 md:h-3 text-yellow-200 fill-yellow-200" />
                  <span>Top Picks</span>
                </span>
              </div>
              
              <h1 className="text-lg sm:text-4xl md:text-5xl font-black tracking-tight leading-tight">
                Featured Products
              </h1>
              
              <p className="hidden sm:block mt-2 text-sm sm:text-lg text-white/90 max-w-lg leading-relaxed">
                Handpicked customer favorites, trending gear, and top-rated essentials selected just for you.
              </p>
            </div>
          </div>
        </div>

        {/* Product Grid */}
        <FilteredProductGrid 
          categories={categories} 
          baseFilters={{ isFeatured: true }} 
        />
      </main>

      <Footer />
    </div>
  );
};

export async function getServerSideProps() {
  const baseURL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
  try {
    const { data } = await axios.get(`${baseURL}/api/categories`);
    return { props: { categories: data?.categories || [] } };
  } catch {
    return { props: { categories: [] } };
  }
}

export default FeaturedProductsPage;