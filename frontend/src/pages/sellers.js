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
        const res = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/vendors`);
        let vendorList = res.data.vendors || [];
        
        // Normalise vendor data and compute fallbacks
        vendorList = vendorList.map(v => ({
          ...v,
          productCount: v.productCount ?? v.products?.length ?? 0,
          totalReviews: v.totalReviews ?? v.reviews?.length ?? 0,
          rating: v.rating ?? 0,
          avatar: v.avatar || {},
          banner: v.banner || {},
        }));

        // 🔥 Sort vendors by "value" – higher rating, more reviews, more products
        const sortedVendors = [...vendorList].sort((a, b) => {
          // Primary: rating (higher is better)
          if (a.rating !== b.rating) return b.rating - a.rating;
          // Secondary: total reviews (more is better)
          if (a.totalReviews !== b.totalReviews) return b.totalReviews - a.totalReviews;
          // Tertiary: product count (more is better)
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

  // ... loading, error, empty state same as before ...

  return (
    <>
      <Head>
        <title>All Sellers | Nigerian Marketplace</title>
        <meta name="description" content="Browse all trusted sellers on our platform." />
      </Head>
      <div className="bg-gray-50 min-h-screen">
        <Header categories={categories} />
        <main className="max-w-7xl mx-auto px-4 py-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">All Sellers</h1>
          <p className="text-gray-500 mb-8">
            Discover trusted vendors and shop quality products.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {vendors.map((vendor) => {
              const avatarUrl = vendor.avatar?.url || "/images/store-default-avatar.png";
              const bannerUrl = vendor.banner?.url || "/images/store-banner-placeholder.jpg";
              const rating = vendor.rating || 0;
              const reviewCount = vendor.totalReviews || 0;
              const productCount = vendor.productCount || 0;
              return (
                <Link href={`/store/${vendor._id}`} key={vendor._id} className="group">
                  <div className="bg-white rounded-xl shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden border border-gray-100 h-full flex flex-col">
                    {/* Banner */}
                    <div className="relative h-28 bg-gradient-to-r from-gray-200 to-gray-100 flex-shrink-0">
                      <Image
                        src={bannerUrl}
                        alt={`${vendor.name} banner`}
                        fill
                        className="object-cover"
                        sizes="(max-width: 640px) 100vw, 300px"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
                      {/* Avatar overlapping banner */}
                      <div className="absolute -bottom-8 left-4">
                        <div className="relative w-16 h-16 rounded-full border-4 border-white bg-white shadow-lg overflow-hidden">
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
                    <div className="pt-10 pb-4 px-4 flex-grow">
                      <h3 className="font-bold text-lg text-gray-800 truncate group-hover:text-blue-600 transition">
                        {vendor.name}
                      </h3>

                      {/* Rating stars */}
                      <div className="flex items-center mt-1">
                        <div className="flex text-yellow-400">
                          {[...Array(5)].map((_, i) => (
                            <svg
                              key={i}
                              className={`w-4 h-4 ${i < Math.floor(rating) ? "text-yellow-400" : "text-gray-300"}`}
                              fill="currentColor"
                              viewBox="0 0 20 20"
                            >
                              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                            </svg>
                          ))}
                        </div>
                        <span className="text-sm text-gray-500 ml-2">({reviewCount} reviews)</span>
                      </div>

                      {/* Stats */}
                      <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-gray-100">
                        <div className="text-center">
                          <p className="font-bold text-gray-800">{productCount}</p>
                          <p className="text-xs text-gray-500">Products</p>
                        </div>
                        <div className="text-center">
                          <p className="font-bold text-gray-800">{reviewCount}</p>
                          <p className="text-xs text-gray-500">Reviews</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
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