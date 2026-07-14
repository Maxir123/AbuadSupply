import { useEffect, useState, useCallback } from "react";
import Head from "next/head";
import dynamic from "next/dynamic";
import axios from "axios";
import { FaFilter } from "react-icons/fa";

import ProductCard from "@/components/product/ProductCard";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import ProductFilterSidebar from "@/components/product/ProductFilterSidebar";


// ── Skeleton loader ──────────────────────────────────────────────────────────
const SkeletonCard = () => (
  <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden animate-pulse">
    <div className="w-full aspect-square bg-gray-200" />
    <div className="p-2 sm:p-3 space-y-2">
      <div className="h-3 bg-gray-200 rounded w-3/4" />
      <div className="h-3 bg-gray-200 rounded w-1/2" />
      <div className="h-4 bg-gray-200 rounded w-1/3" />
      <div className="h-8 bg-gray-200 rounded mt-2" />
    </div>
  </div>
);

const SkeletonGrid = ({ count = 12 }) => (
  <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-2 sm:gap-3 md:gap-6">
    {[...Array(count)].map((_, i) => (
      <SkeletonCard key={i} />
    ))}
  </div>
);

// ── Default filter state ────────────────────────────────────────────────────
const DEFAULT_FILTERS = {
  categories: [],
  minPrice: "",
  maxPrice: "",
  rating: 0,
  sortBy: "ranked",
};

// ─────────────────────────────────────────────────────────────────────────────
// ProductsPage
// ─────────────────────────────────────────────────────────────────────────────
const ProductsPage = ({ categories = [] }) => {
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [showMobileFilter, setShowMobileFilter] = useState(false);

  const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
  const LIMIT = 20;

  // ── Build query string ────────────────────────────────────────────────────
  const buildParams = (currentFilters, currentPage) => {
    const params = new URLSearchParams();
    params.set("page", String(currentPage));
    params.set("limit", String(LIMIT));

    if (currentFilters.categories.length > 0) {
      params.set("category", currentFilters.categories.join(","));
    }
    if (currentFilters.minPrice) params.set("minPrice", currentFilters.minPrice);
    if (currentFilters.maxPrice) params.set("maxPrice", currentFilters.maxPrice);
    if (currentFilters.rating > 0) params.set("rating", String(currentFilters.rating));
    params.set("sort", currentFilters.sortBy);

    return params.toString();
  };

  // ── Core fetch ────────────────────────────────────────────────────────────
  const fetchProducts = useCallback(
    async (currentFilters, currentPage, append = false) => {
      if (append) setIsLoadingMore(true);
      else {
        setIsLoading(true);
        setError(null);
      }

      try {
        const qs = buildParams(currentFilters, currentPage);
        const { data } = await axios.get(
          `${BASE_URL}/api/products/ranked?${qs}`
        );

        const incoming = data.products || [];

        setProducts((prev) => (append ? [...prev, ...incoming] : incoming));
        setPagination(data.pagination || null);
      } catch (err) {
        const msg =
          err?.response?.data?.message ||
          err.message ||
          "Failed to load products. Please try again.";
        setError(msg);
      } finally {
        setIsLoading(false);
        setIsLoadingMore(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [BASE_URL]
  );

  // ── Initial load ──────────────────────────────────────────────────────────
  useEffect(() => {
    fetchProducts(DEFAULT_FILTERS, 1, false);
  }, [fetchProducts]);

  // ── Filter change ────────────────────────────────────────────────────────
  const handleFilterChange = (newFilters) => {
    setFilters(newFilters);
    setPage(1);
    fetchProducts(newFilters, 1, false);
  };

  // ── Load More ─────────────────────────────────────────────────────────────
  const handleLoadMore = () => {
    const next = page + 1;
    setPage(next);
    fetchProducts(filters, next, true);
  };

  // ── Reset all filters ────────────────────────────────────────────────────
  const handleReset = () => {
    setFilters(DEFAULT_FILTERS);
    setPage(1);
    fetchProducts(DEFAULT_FILTERS, 1, false);
  };

  const hasMore = pagination && pagination.page < pagination.pages;

  const sortLabel = {
    ranked: "Best Match",
    newest: "Newest",
    best_selling: "Best Selling",
    price_asc: "Price ↑",
    price_desc: "Price ↓",
    rating: "Top Rated",
  };

  return (
    <>
      <Head>
        <title>Products | ABUAD Marketplace</title>
        <meta
          name="description"
          content="Browse campus products — ranked by sales velocity, ratings and reviews."
        />
      </Head>

      <div className="overflow-x-hidden min-h-screen bg-gray-50">
       
        <Header activeHeading={2} categories={categories} />

        <main className="mx-auto w-full max-w-[1600px] px-2 sm:px-3 lg:px-10 py-4 sm:py-8">
          <div className="flex flex-col md:flex-row gap-4 sm:gap-6">

            {/* ── Desktop sidebar ── */}
            <div className="hidden md:block flex-shrink-0">
              <ProductFilterSidebar
                categories={categories}
                onFilterChange={handleFilterChange}
                isMobile={false}
              />
            </div>

            {/* ── Main content ── */}
            <div className="flex-1 min-w-0">

              {/* Top bar – minimised for mobile */}
              <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 mb-2 sm:mb-4">
                <div className="flex items-center gap-2 sm:gap-3">
                  {/* Mobile filter trigger – smaller */}
                  <button
                    onClick={() => setShowMobileFilter(true)}
                    className="md:hidden flex items-center gap-1 bg-white text-xs px-2.5 py-1.5 rounded-lg shadow-sm border border-gray-200 text-gray-700 hover:border-blue-400 transition"
                  >
                    <FaFilter size={10} /> Filter
                  </button>

                  {/* Result count – smaller text on mobile */}
                  {!isLoading && (
                    <p className="text-[11px] sm:text-sm text-gray-500">
                      {pagination?.total != null ? (
                        <>
                          <span className="hidden xs:inline">Showing </span>
                          <span className="font-medium text-gray-700">
                            {products.length}
                          </span>
                          <span className="hidden xs:inline">
                            {" "}
                            of{" "}
                            <span className="font-medium text-gray-700">
                              {pagination.total}
                            </span>{" "}
                            products
                          </span>
                          <span className="xs:hidden">
                            / {pagination.total}
                          </span>
                        </>
                      ) : (
                        `${products.length} products`
                      )}
                    </p>
                  )}
                </div>

                {/* Active sort label – hidden on mobile */}
                <span className="hidden sm:inline text-[10px] sm:text-xs text-gray-400 bg-white border border-gray-200 px-2 py-1 rounded-full">
                  Sort: {sortLabel[filters.sortBy] || filters.sortBy}
                </span>
              </div>

              {/* ── Loading skeleton ── */}
              {isLoading && <SkeletonGrid />}

              {/* ── Error state ── */}
              {!isLoading && error && (
                <div className="text-center py-12 sm:py-16 bg-white rounded-xl border border-red-100">
                  <p className="text-red-500 font-medium mb-1">
                    Something went wrong
                  </p>
                  <p className="text-sm text-gray-400 mb-4">{error}</p>
                  <button
                    onClick={() => fetchProducts(filters, page, false)}
                    className="bg-blue-600 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition"
                  >
                    Retry
                  </button>
                </div>
              )}

              {/* ── Empty state ── */}
              {!isLoading && !error && products.length === 0 && (
                <div className="text-center py-12 sm:py-16 bg-white rounded-xl border border-gray-100">
                  <p className="text-2xl mb-2">🔍</p>
                  <p className="text-gray-600 font-medium mb-1">
                    No products match your filters
                  </p>
                  <p className="text-sm text-gray-400 mb-4">
                    Try adjusting your search or removing some filters.
                  </p>
                  <button
                    onClick={handleReset}
                    className="text-blue-600 text-sm hover:underline"
                  >
                    Clear all filters
                  </button>
                </div>
              )}

              {/* ── Product grid ── */}
              {!isLoading && !error && products.length > 0 && (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-2 sm:gap-3 md:gap-6">
                    {products.map((product) => (
                      <ProductCard key={product._id} product={product} />
                    ))}
                  </div>

                  {/* ── Load More – compact on mobile ── */}
                  {hasMore && (
                    <div className="flex justify-center mt-6 sm:mt-10">
                      <button
                        onClick={handleLoadMore}
                        disabled={isLoadingMore}
                        className="px-5 sm:px-8 py-2 sm:py-3 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-semibold rounded-xl shadow-sm transition disabled:opacity-50 disabled:cursor-not-allowed text-xs sm:text-sm"
                      >
                        {isLoadingMore ? (
                          <span className="flex items-center gap-2">
                            <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                            </svg>
                            Loading…
                          </span>
                        ) : (
                          `Load More  (${pagination.total - products.length} remaining)`
                        )}
                      </button>
                    </div>
                  )}

                  {/* All loaded message */}
                  {!hasMore && products.length > LIMIT && (
                    <p className="text-center text-xs sm:text-sm text-gray-400 mt-6 sm:mt-8">
                      You&apos;ve seen all {pagination?.total} products
                    </p>
                  )}
                </>
              )}
            </div>
          </div>
        </main>

        {/* ── Mobile filter modal ── */}
        {showMobileFilter && (
          <ProductFilterSidebar
            categories={categories}
            onFilterChange={handleFilterChange}
            isMobile
            onClose={() => setShowMobileFilter(false)}
          />
        )}

        <Footer />
      </div>
    </>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Server-side: fetch category list for Header + filter sidebar
// ─────────────────────────────────────────────────────────────────────────────
export async function getServerSideProps() {
  const baseURL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
  try {
    const { data } = await axios.get(`${baseURL}/api/categories`);
    return { props: { categories: data?.categories || [] } };
  } catch {
    return { props: { categories: [] } };
  }
}

export default ProductsPage;