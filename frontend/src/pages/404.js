import React from "react";
import Link from "next/link";
import Head from "next/head";
import { Home, Search, ShoppingBag } from "lucide-react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";

export default function Custom404() {
  return (
    <div className="bg-gray-50 min-h-screen flex flex-col font-sans">
      <Head>
        <title>Page Not Found | AbuadSupply</title>
      </Head>

      <Header activeHeading={0} />

      <main className="flex-grow flex items-center justify-center p-4">
        <div className="max-w-2xl w-full text-center bg-white rounded-3xl shadow-xl overflow-hidden p-8 sm:p-12 border border-gray-100">
          
          <div className="relative mb-8">
            <h1 className="text-[120px] sm:text-[180px] font-black leading-none text-transparent bg-clip-text bg-gradient-to-br from-orange-400 via-amber-500 to-red-500 opacity-90 select-none">
              404
            </h1>
            <div className="absolute inset-0 flex items-center justify-center">
              <ShoppingBag className="w-16 h-16 sm:w-24 sm:h-24 text-white opacity-40 drop-shadow-lg" strokeWidth={1.5} />
            </div>
          </div>

          <h2 className="text-2xl sm:text-3xl font-bold text-gray-800 mb-4 tracking-tight">
            Oops! This page could not be found.
          </h2>
          
          <p className="text-gray-500 text-sm sm:text-base max-w-md mx-auto mb-10 leading-relaxed">
            The product or page you are looking for might have been removed, had its name changed, or is temporarily unavailable.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link 
              href="/"
              className="flex items-center justify-center gap-2 w-full sm:w-auto px-8 py-3.5 bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white rounded-full font-semibold shadow-lg shadow-orange-500/30 hover:shadow-orange-500/50 transition-all transform hover:-translate-y-0.5 active:translate-y-0"
            >
              <Home size={18} />
              <span>Back to Home</span>
            </Link>
            
            <Link 
              href="/products"
              className="flex items-center justify-center gap-2 w-full sm:w-auto px-8 py-3.5 bg-white hover:bg-gray-50 text-gray-700 border-2 border-gray-200 hover:border-gray-300 rounded-full font-semibold transition-all"
            >
              <Search size={18} />
              <span>Browse Products</span>
            </Link>
          </div>
          
        </div>
      </main>

      <Footer />
    </div>
  );
}
