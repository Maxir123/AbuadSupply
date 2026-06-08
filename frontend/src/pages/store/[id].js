import React from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import Image from "next/image";
import axios from "axios";
import Head from "next/head";

import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import ProductCard from "@/components/product/ProductCard";

const formatNaira = (amount) => {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 2,
  }).format(amount || 0);
};

const StorePage = ({ vendor, products = [], categories = [] }) => {
  const router = useRouter();
  if (router.isFallback) {
    return <div className="min-h-screen flex items-center justify-center">Loading store...</div>;
  }
  if (!vendor) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center p-8 bg-red-50 rounded-lg">
          <p className="text-red-500 text-xl font-semibold">Store not found</p>
          <button onClick={() => router.push("/")} className="mt-4 bg-blue-600 text-white px-4 py-2 rounded">
            Go Home
          </button>
        </div>
      </div>
    );
  }

  const bannerSrc = vendor.banner?.url || "/images/store-banner-placeholder.jpg";
  const avatarSrc = vendor.avatar?.url || "/images/store-default-avatar.png";
  const reviewCount = vendor.totalReviews || 0;
  const productCount = vendor.productCount || products.length;
  const avgRating = vendor.rating || 0;

  return (
    <>
      <Head>
        <title>{vendor.name} | Nigerian Store</title>
        <meta name="description" content={`Shop from ${vendor.name} – quality products at great prices.`} />
      </Head>
      <div className="bg-gray-50 min-h-screen">
        <Header categories={categories} />

        <main className="max-w-7xl mx-auto px-4 py-8">
          {/* Vendor Profile Banner */}
          <div className="bg-white rounded-2xl shadow-md overflow-hidden mb-8">
            {/* Banner Image */}
            <div className="relative h-40 md:h-56 bg-gradient-to-r from-gray-200 to-gray-100">
              <Image
                src={bannerSrc}
                alt={`${vendor.name} banner`}
                fill
                className="object-cover"
                priority
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
            </div>

            {/* Avatar and info */}
            <div className="relative px-6 pb-6">
              <div className="flex flex-col md:flex-row gap-4 -mt-12 md:items-end">
                <div className="relative w-24 h-24 rounded-full border-4 border-white bg-white shadow-lg overflow-hidden">
                  <Image
                    src={avatarSrc}
                    alt={vendor.name}
                    fill
                    className="object-cover"
                  />
                </div>
                <div className="flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h1 className="text-2xl md:text-3xl font-bold text-gray-900">{vendor.name}</h1>
                    {/* ✅ Link to all stores (sellers) */}
                    <Link
                      href="/sellers"
                      className="text-sm text-blue-600 hover:text-blue-800 flex items-center gap-1 transition"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                      </svg>
                      Browse All Stores
                    </Link>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 mt-1">
                    {/* Rating stars */}
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <svg
                          key={star}
                          className={`w-4 h-4 ${
                            star <= Math.floor(avgRating) ? "text-yellow-400" : "text-gray-300"
                          }`}
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                        </svg>
                      ))}
                    </div>
                    <span className="text-sm text-gray-500">({reviewCount} reviews)</span>
                    {vendor.isVerified && (
                      <span className="flex items-center gap-1 text-green-600 text-sm">
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                        Verified Store
                      </span>
                    )}
                  </div>
                  {vendor.description && (
                    <p className="text-gray-600 mt-2 text-sm">{vendor.description}</p>
                  )}
                </div>
              </div>

              {/* Stats (unchanged) */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-4 border-t border-gray-100">
                <div className="flex items-center gap-2">
                  <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                  </svg>
                  <div>
                    <p className="font-bold text-gray-900">{productCount}</p>
                    <p className="text-xs text-gray-500">Products</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  <div>
                    <p className="font-bold text-gray-900">{vendor.followerCount || 0}</p>
                    <p className="text-xs text-gray-500">Followers</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                  </svg>
                  <div>
                    <p className="font-bold text-gray-900">{avgRating.toFixed(1)}</p>
                    <p className="text-xs text-gray-500">Store Rating</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <div>
                    <p className="font-bold text-gray-900">{vendor.joinedDate || "N/A"}</p>
                    <p className="text-xs text-gray-500">Joined</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Products Section */}
          {products.length === 0 ? (
            <div className="bg-white rounded-xl p-12 text-center">
              <p className="text-gray-500 text-lg">No products available from this store yet.</p>
            </div>
          ) : (
            <div>
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-800">All Products</h2>
                {/* ✅ Optional: Another link to all stores at the top of products */}
                <Link
                  href="/sellers"
                  className="text-sm text-blue-600 hover:text-blue-800 flex items-center gap-1"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                  </svg>
                  More Stores
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {products.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>
            </div>
          )}

          {/* ✅ Footer link to all vendors (optional) */}
          <div className="mt-12 text-center">
            <Link
              href="/sellers"
              className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-800 font-medium transition"
            >
              View All Vendors
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </Link>
          </div>
        </main>

        <Footer />
      </div>
    </>
  );
};

export async function getServerSideProps({ params }) {
  const { id } = params;
  const baseURL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

  try {
    const [vendorRes, productsRes, categoriesRes] = await Promise.all([
      axios.get(`${baseURL}/api/vendors/${id}`).catch(() => null),
      axios.get(`${baseURL}/api/products/${id}/products`).catch(() => null),
      axios.get(`${baseURL}/api/categories`).catch(() => null),
    ]);

    if (!vendorRes?.data?.vendor) return { notFound: true };

    return {
      props: {
        vendor: vendorRes.data.vendor,
        products: productsRes?.data?.products || [],
        categories: categoriesRes?.data?.categories || [],
      },
    };
  } catch (error) {
    console.error("Store page SSR error:", error);
    return { notFound: true };
  }
}

export default StorePage;