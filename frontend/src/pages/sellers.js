// pages/sellers.js
import { useState, useEffect } from "react";
import axios from "axios";
import Head from "next/head";
import Link from "next/link";
import Image from "next/image";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";

const AllSellersPage = ({ categories = [] }) => {
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchVendors = async () => {
      try {
        const res = await axios.get(`/api/vendors`);
        let vendorList = res.data.vendors || [];
        
        vendorList = vendorList.map(v => ({
          ...v,
          productCount: v.productCount ?? v.products?.length ?? 0,
          totalReviews: v.totalReviews ?? v.reviews?.length ?? 0,
          rating: v.rating ?? 0,
          avatar: v.avatar || {},
          banner: v.banner || {},
        }));

        const sortedVendors = [...vendorList].sort((a, b) => {
          if (a.rating !== b.rating) return b.rating - a.rating;
          if (a.totalReviews !== b.totalReviews) return b.totalReviews - a.totalReviews;
          return b.productCount - a.productCount;
        });

        setVendors(sortedVendors);
      } catch (err) {
        console.error("Failed to fetch vendors", err);
        setError("Unable to load sellers. Please try again later.");
      } finally {
        setLoading(false);
      }
    };
    fetchVendors();
  }, []);

  if (loading) {
    return (
      <>
        <Header categories={categories} />
        <main className="max-w-7xl mx-auto px-3 sm:px-4 py-4 sm:py-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 md:gap-6">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="bg-white rounded-xl shadow-md overflow-hidden animate-pulse">
                <div className="h-20 sm:h-24 md:h-28 bg-gray-200" />
                <div className="pt-8 sm:pt-10 pb-3 sm:pb-4 px-3 sm:px-4">
                  <div className="h-5 md:h-4 bg-gray-200 rounded w-5 md:w-4 md:w-3/4" />
                  <div className="mt-2 flex items-center gap-1">
                    {[...Array(5)].map((_, j) => (
                      <div key={j} className="w-5 md:w-4 md:w-3 h-5 md:h-4 md:h-3 sm:w-4 sm:h-4 bg-gray-200 rounded-full" />
                    ))}
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-2 pt-3 border-t border-gray-100">
                    <div className="h-5 md:h-4 bg-gray-200 rounded w-1/2 mx-auto" />
                    <div className="h-5 md:h-4 bg-gray-200 rounded w-1/2 mx-auto" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </main>
        <Footer />
      </>
    );
  }

  if (error) {
    return (
      <>
        <Header categories={categories} />
        <main className="max-w-7xl mx-auto px-3 sm:px-4 py-4 sm:py-8">
          <div className="text-center text-red-600 bg-red-50 p-4 rounded-lg">
            <p>{error}</p>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Head>
        <title>All Sellers | Nigerian Marketplace</title>
        <meta name="description" content="Browse all trusted sellers on our platform." />
      </Head>
      <div className="bg-gray-50 min-h-screen">
        <Header categories={categories} />
        <main className="max-w-7xl mx-auto px-3 sm:px-4 py-4 sm:py-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-800 mb-1 sm:mb-2">
            All Sellers
          </h1>
          <p className="text-gray-500 text-sm sm:text-base mb-4 sm:mb-8">
            Discover trusted vendors and shop quality products.
          </p>

          {vendors.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-500">No sellers found.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 md:gap-6">
              {vendors.map((vendor) => {
                const avatarUrl = vendor.avatar?.url || "/images/store-backup.png";
                const bannerUrl = vendor.banner?.url || "/images/bg-banner.png";
                const rating = vendor.rating || 0;
                const salesCount = vendor.activeSalesCount || 0;
                const productCount = vendor.productCount || 0;
                const reviewCount = vendor.totalReviews || 0;
                return (
                  <Link href={`/store/${vendor._id}`} key={vendor._id} className="group">
                    <div className="bg-white rounded-xl shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden border border-gray-100 h-full flex flex-col">
                      {/* Banner */}
                      <div className="relative h-20 sm:h-24 md:h-28 bg-gradient-to-r from-gray-200 to-gray-100 flex-shrink-0">
                        <Image
                          src={bannerUrl}
                          alt={`${vendor.name} banner`}
                          fill
                          className="object-cover"
                          sizes="(max-width: 640px) 100vw, 300px"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
                        {/* Avatar */}
                        <div className="absolute -bottom-6 sm:-bottom-8 left-3 sm:left-4">
                          <div className="relative w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 rounded-full border-4 border-white bg-white shadow-md overflow-hidden">
                            <Image
                              src={avatarUrl}
                              alt={vendor.name}
                              fill
                              className="object-cover"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Vendor info */}
                      <div className="pt-8 sm:pt-10 pb-4 sm:pb-5 px-3 sm:px-4 flex-grow flex flex-col">
                        <h3 className="font-bold text-base sm:text-lg text-gray-800 truncate group-hover:text-blue-600 transition">
                          {vendor.name}
                        </h3>

                        {/* Rating stars */}
                        <div className="flex items-center mt-1 mb-3">
                          <div className="flex text-yellow-400">
                            {[...Array(5)].map((_, i) => (
                              <svg
                                key={i}
                                className={`w-3 h-3 sm:w-4 sm:h-4 ${i < Math.floor(rating) ? "text-yellow-400" : "text-gray-300"}`}
                                fill="currentColor"
                                viewBox="0 0 20 20"
                              >
                                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                              </svg>
                            ))}
                          </div>
                          <span className="text-xs text-gray-500 ml-1.5 font-medium">
                            ({reviewCount})
                          </span>
                        </div>

                        <div className="mt-auto"></div>

                        {/* Stats - clean pill style */}
                        <div className="flex flex-wrap items-center gap-2 border-t border-gray-100 pt-3">
                          <div className="flex items-center gap-1.5 bg-gray-50 px-2.5 py-1 rounded-full border border-gray-100">
                            <span className="font-bold text-gray-700 text-xs sm:text-sm">{productCount}</span>
                            <span className="text-[10px] sm:text-xs text-gray-500 font-medium uppercase tracking-wider">Products</span>
                          </div>
                          <div className="flex items-center gap-1.5 bg-blue-50 px-2.5 py-1 rounded-full border border-blue-100">
                            <span className="font-bold text-blue-700 text-xs sm:text-sm">{salesCount}</span>
                            <span className="text-[10px] sm:text-xs text-blue-600 font-medium uppercase tracking-wider">Deals</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </main>
        <Footer />
      </div>
    </>
  );
};

export async function getServerSideProps() {
  const baseURL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

  
  try {
    const res = await axios.get(`${baseURL}/api/categories`).catch(() => null);
    return {
      props: {
        categories: res?.data?.categories || [],
      },
    };
  } catch {
    return { props: { categories: [] } };
  }
}

export default AllSellersPage;