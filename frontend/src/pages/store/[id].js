import React, { useState, useEffect } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import Image from "next/image";
import axios from "axios";
import Head from "next/head";
import { toast } from "react-toastify";
import { useSelector } from "react-redux";
import axiosInstance from "@/utils/axiosInstance";

import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import ProductCard from "@/components/product/ProductCard";
import { FiShare2 } from "react-icons/fi";

const formatNaira = (amount) => {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 2,
  }).format(amount || 0);
};

const StorePage = ({ vendor, products = [], categories = [], sales = [] }) => {
  const router = useRouter();
  
  const { userInfo } = useSelector((state) => state.auth || state.user || {});
  
  const [isFollowing, setIsFollowing] = useState(false);
  const [followersCount, setFollowersCount] = useState(vendor?.followers?.length || 0);
  const [isFollowLoading, setIsFollowLoading] = useState(false);

  useEffect(() => {
    if (userInfo && userInfo.followingVendors && vendor) {
      setIsFollowing(userInfo.followingVendors.includes(vendor._id));
    }
  }, [userInfo, vendor]);

  const handleFollow = async () => {
    if (!userInfo) {
      toast.info("Please log in to follow this store.");
      return;
    }
    setIsFollowLoading(true);
    try {
      if (isFollowing) {
        const { data } = await axiosInstance.put(`/api/users/unfollow/${vendor._id}`);
        setIsFollowing(false);
        setFollowersCount(data.followerCount);
      } else {
        const { data } = await axiosInstance.put(`/api/users/follow/${vendor._id}`);
        setIsFollowing(true);
        setFollowersCount(data.followerCount);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update follow status");
    } finally {
      setIsFollowLoading(false);
    }
  };

  const handleShare = async () => {
    const url = window.location.href;
    const shareData = {
      title: vendor.name,
      text: `Check out ${vendor.name}'s store on AbuadSupply!`,
      url: url,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (err) {
        if (err.name !== 'AbortError') {
          console.error('Error sharing:', err);
        }
      }
    } else {
      try {
        await navigator.clipboard.writeText(url);
        toast.success("Link copied to clipboard!");
      } catch (err) {
        toast.error("Failed to copy link");
      }
    }
  };

  if (router.isFallback) {
    return <div className="min-h-screen flex items-center justify-center text-sm sm:text-base">Loading store...</div>;
  }
  if (!vendor) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="text-center p-6 sm:p-8 bg-red-50 rounded-lg">
          <p className="text-red-500 text-lg sm:text-xl font-semibold">Store not found</p>
          <button onClick={() => router.push("/")} className="mt-4 bg-blue-600 text-white px-4 py-2 rounded text-sm sm:text-base">
            Go Home
          </button>
        </div>
      </div>
    );
  }

  const bannerSrc = vendor.banner?.url || "/images/bg-banner.png";
  const avatarSrc = vendor.avatar?.url || "/images/store-backup.png";
  const reviewCount = vendor.totalReviews || 0;
  const productCount = vendor.productCount || products.length;
  const avgRating = vendor.rating || 0;

  return (
    <>
      <Head>
        <title>{vendor.name} | Abuad Supply</title>
        <meta name="description" content={vendor.description?.replace(/<[^>]*>?/gm, '').slice(0, 160) || `Shop from ${vendor.name} – quality products at great prices on Abuad Supply.`} />
        
        {/* Open Graph / Facebook / WhatsApp */}
        <meta property="og:type" content="website" />
        <meta property="og:title" content={`${vendor.name} on Abuad Supply`} />
        <meta property="og:description" content={vendor.description?.replace(/<[^>]*>?/gm, '').slice(0, 160) || `Shop from ${vendor.name} – quality products at great prices.`} />
        <meta property="og:image" content={vendor.banner?.url || vendor.avatar?.url || 'https://abuadsupply.com/logo.png'} />
        <meta property="og:url" content={`https://abuadsupply.com/store/${vendor._id}`} />
        <meta property="og:site_name" content="Abuad Supply" />

        {/* Twitter */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={`${vendor.name} on Abuad Supply`} />
        <meta name="twitter:description" content={vendor.description?.replace(/<[^>]*>?/gm, '').slice(0, 160) || `Shop from ${vendor.name} – quality products at great prices.`} />
        <meta name="twitter:image" content={vendor.banner?.url || vendor.avatar?.url || 'https://abuadsupply.com/logo.png'} />
      </Head>
      <div className="bg-gray-50 min-h-screen">
        <Header categories={categories} />

        <main className="max-w-7xl mx-auto px-3 sm:px-4 py-4 sm:py-8">
          {/* Vendor Profile Banner – compact on mobile */}
          <div className="bg-white rounded-2xl shadow-md overflow-hidden mb-6 sm:mb-8">
            {/* Banner Image – smaller on mobile */}
            <div className="relative h-28 sm:h-40 md:h-48 lg:h-56 bg-gradient-to-r from-gray-200 to-gray-100">
              <Image
                src={bannerSrc}
                alt={`${vendor.name} banner`}
                fill
                className="object-cover"
                priority
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
            </div>

            {/* Avatar and info – stacked on mobile, row on larger */}
            <div className="relative px-4 sm:px-6 pb-4 sm:pb-6">
              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 -mt-10 sm:-mt-12 sm:items-end">
                <div className="relative w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 rounded-full border-4 border-white bg-white shadow-lg overflow-hidden flex-shrink-0">
                  <Image
                    src={avatarSrc}
                    alt={vendor.name}
                    fill
                    className="object-cover"
                  />
                </div>
                <div className="flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <h1 
                      className="text-lg sm:text-xl md:text-2xl lg:text-3xl font-bold leading-tight drop-shadow-sm"
                      style={{ color: vendor.storeNameColor || "#111827" }}
                    >
                      {vendor.name}
                    </h1>
                    <div className="flex items-center gap-2 sm:gap-3">
                      <button
                        onClick={handleShare}
                        className="text-gray-500 hover:text-blue-500 hover:scale-110 transition p-1"
                        aria-label="Share Store"
                      >
                        <FiShare2 size={20} className="sm:text-2xl" />
                      </button>
                      <button
                        onClick={handleFollow}
                        disabled={isFollowLoading}
                        className={`text-[10px] sm:text-xs md:text-sm font-medium px-3 py-1 sm:px-4 sm:py-1.5 rounded-full transition-colors flex items-center gap-1 ${
                          isFollowing
                            ? "bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-200"
                            : "bg-blue-600 text-white hover:bg-blue-700"
                        }`}
                      >
                        {isFollowLoading ? (
                          <span className="w-5 md:w-4 md:w-3 h-5 md:h-4 md:h-3 sm:w-4 sm:h-4 border-2 border-current border-t-transparent rounded-full animate-spin"></span>
                        ) : isFollowing ? (
                          <>
                            <svg className="w-5 md:w-4 md:w-3 h-5 md:h-4 md:h-3 sm:w-4 sm:h-4" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                            Following
                          </>
                        ) : (
                          <>
                            <svg className="w-5 md:w-4 md:w-3 h-5 md:h-4 md:h-3 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                            </svg>
                            Follow
                          </>
                        )}
                      </button>
                      <Link
                        href="/sellers"
                        className="text-[10px] sm:text-xs md:text-sm text-blue-600 hover:text-blue-800 flex items-center gap-0.5 transition whitespace-nowrap"
                      >
                        <svg className="w-5 md:w-4 md:w-3 h-5 md:h-4 md:h-3 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                        </svg>
                        All Stores
                      </Link>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-3 mt-0.5">
                    {/* Rating stars – smaller on mobile */}
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <svg
                          key={star}
                          className={`w-3 h-3 sm:w-4 sm:h-4 ${
                            star <= Math.floor(avgRating) ? "text-yellow-400" : "text-gray-300"
                          }`}
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                        </svg>
                      ))}
                    </div>
                    <span className="text-[10px] sm:text-sm text-gray-500">({reviewCount} reviews)</span>
                    {vendor.isVerified && (
                      <span className="flex items-center gap-0.5 text-green-600 text-[10px] sm:text-sm">
                        <svg className="w-5 md:w-4 md:w-3 h-5 md:h-4 md:h-3 sm:w-4 sm:h-4" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                        Verified
                      </span>
                    )}
                  </div>
                  {vendor.description && (
                    <p className="text-gray-600 mt-1 text-[11px] sm:text-sm line-clamp-2">{vendor.description}</p>
                  )}
                </div>
              </div>

              {/* Stats – flexible flex-wrap layout */}
              <div className="flex flex-wrap items-center gap-4 sm:gap-6 mt-4 sm:mt-6 pt-3 sm:pt-4 border-t border-gray-100">
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-blue-50 flex items-center justify-center">
                    <svg className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                    </svg>
                  </div>
                  <div>
                    <p className="font-bold text-gray-900 text-sm sm:text-base leading-none">{productCount}</p>
                    <p className="text-[9px] sm:text-xs text-gray-500 mt-1 uppercase tracking-wider font-medium">Products</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-green-50 flex items-center justify-center">
                    <svg className="w-4 h-4 sm:w-5 sm:h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                  </div>
                  <div>
                    <p className="font-bold text-gray-900 text-sm sm:text-base leading-none">{vendor.totalOrders || 0}</p>
                    <p className="text-[9px] sm:text-xs text-gray-500 mt-1 uppercase tracking-wider font-medium">Sells</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-purple-50 flex items-center justify-center">
                    <svg className="w-4 h-4 sm:w-5 sm:h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                  </div>
                  <div>
                    <p className="font-bold text-gray-900 text-sm sm:text-base leading-none">{followersCount}</p>
                    <p className="text-[9px] sm:text-xs text-gray-500 mt-1 uppercase tracking-wider font-medium">Followers</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-yellow-50 flex items-center justify-center">
                    <svg className="w-4 h-4 sm:w-5 sm:h-5 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                    </svg>
                  </div>
                  <div>
                    <p className="font-bold text-gray-900 text-sm sm:text-base leading-none">{avgRating.toFixed(1)}</p>
                    <p className="text-[9px] sm:text-xs text-gray-500 mt-1 uppercase tracking-wider font-medium">Rating</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-gray-50 flex items-center justify-center border border-gray-100">
                    <svg className="w-4 h-4 sm:w-5 sm:h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div>
                    <p className="font-bold text-gray-900 text-sm sm:text-base leading-none">{vendor.joinedDate || "N/A"}</p>
                    <p className="text-[9px] sm:text-xs text-gray-500 mt-1 uppercase tracking-wider font-medium">Joined</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Active Sales Section */}
          {sales && sales.length > 0 && (
            <div className="mb-10 sm:mb-12">
              <div className="flex justify-between items-center mb-4 sm:mb-6 bg-red-50 p-3 sm:p-4 rounded-xl border border-red-100">
                <div className="flex items-center gap-2">
                  <span className="text-xl sm:text-2xl">🔥</span>
                  <div>
                    <h2 className="text-base sm:text-xl md:text-2xl font-bold text-red-700">Active Flash Sales</h2>
                    <p className="text-[10px] sm:text-xs text-red-500">Grab these limited-time deals from {vendor.name}!</p>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3 md:gap-4 lg:gap-6">
                {sales.map((sale) => (
                  <ProductCard key={sale._id} product={sale} isSale={true} />
                ))}
              </div>
            </div>
          )}

          {/* Products Section */}
          {products.length === 0 && (!sales || sales.length === 0) ? (
            <div className="bg-white rounded-xl p-8 sm:p-12 text-center shadow-sm">
              <p className="text-gray-500 text-sm sm:text-lg">No products or sales available from this store yet.</p>
            </div>
          ) : products.length > 0 ? (
            <div>
              <div className="flex justify-between items-center mb-4 sm:mb-6">
                <h2 className="text-base sm:text-xl md:text-2xl font-bold text-gray-800">All Products</h2>
                <Link
                  href="/sellers"
                  className="text-[10px] sm:text-sm text-blue-600 hover:text-blue-800 flex items-center gap-0.5"
                >
                  <svg className="w-5 md:w-4 md:w-3 h-5 md:h-4 md:h-3 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                  </svg>
                  More Stores
                </Link>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3 md:gap-4 lg:gap-6">
                {products.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>
            </div>
          ) : null}

          {/* Footer link to all vendors – compact */}
          <div className="mt-8 sm:mt-12 text-center">
            <Link
              href="/sellers"
              className="inline-flex items-center gap-1.5 text-blue-600 hover:text-blue-800 font-medium text-sm md:text-xs sm:text-sm transition"
            >
              View All Vendors
              <svg className="w-5 md:w-4 md:w-3 h-5 md:h-4 md:h-3 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
    const [vendorRes, productsRes, categoriesRes, salesRes] = await Promise.all([
      axios.get(`${baseURL}/api/vendors/${id}`).catch(() => null),
      axios.get(`${baseURL}/api/products/${id}/products`).catch(() => null),
      axios.get(`${baseURL}/api/categories`).catch(() => null),
      axios.get(`${baseURL}/api/sales`).catch(() => null),
    ]);

    if (!vendorRes?.data?.vendor) return { notFound: true };

    // Filter sales to only those belonging to this vendor
    const allSales = salesRes?.data?.sales || [];
    const vendorSales = allSales.filter(sale => 
      sale.vendorId === id || 
      sale.vendorId?._id === id || 
      (sale.vendor && sale.vendor._id === id)
    );

    return {
      props: {
        vendor: vendorRes.data.vendor,
        products: productsRes?.data?.products || [],
        categories: categoriesRes?.data?.categories || [],
        sales: vendorSales,
      },
    };
  } catch (error) {
    console.error("Store page SSR error:", error);
    return { notFound: true };
  }
}

export default StorePage;