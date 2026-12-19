import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import Head from "next/head";
import axios from "axios";
import { FaFilter } from "react-icons/fa";

import ProductCard from "@/components/product/ProductCard";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import Loader from "@/components/vendor/layout/Loader";
import { getAllSales } from "@/redux/slices/saleSlice";
import ProductFilterSidebar from "@/components/product/ProductFilterSidebar";
import { nairaToKobo } from "@/utils/format";

/**
 * Filter out expired sales
 * @param {Array} products - List of sale products
 * @returns {Array} Only products with saleEnd date >= today
 */
const getActiveSales = (products) => {
  const now = new Date();
  return products?.filter((product) => new Date(product.saleEnd) >= now) ?? [];
};

const SaleProductsPage = ({ categories }) => {
  const dispatch = useDispatch();
  const { sales, isLoading, error } = useSelector((state) => state.sales);
  const [showMobileFilter, setShowMobileFilter] = useState(false);
  const [filters, setFilters] = useState({
    categories: [],
    minPrice: "",
    maxPrice: "",
    rating: 0,
    sortBy: "newest",
  });

  useEffect(() => {
    dispatch(getAllSales());
  }, [dispatch]);

  const activeSales = useMemo(() => getActiveSales(sales), [sales]);

  const filteredSales = useMemo(() => {
    let products = [...activeSales];

    if (filters.categories.length > 0) {
      // filters.categories holds an array of ID strings from the sidebar.
      // Sale category fields may be:
      //   - a populated object  { _id: "...", name: "..." }
      //   - a raw ObjectId string
      // Normalise to string for comparison.
      const selectedSet = new Set(filters.categories.map(String));

      products = products.filter((p) => {
        // Extract IDs
        const mainId = p.mainCategory?._id ? String(p.mainCategory._id) : p.mainCategory ? String(p.mainCategory) : null;
        const subId = p.subCategory?._id ? String(p.subCategory._id) : p.subCategory ? String(p.subCategory) : null;
        const subSubId = p.subSubCategory?._id ? String(p.subSubCategory._id) : p.subSubCategory ? String(p.subSubCategory) : null;

        // Extract slugs (if available)
        const mainSlug = p.mainCategory?.slug ? String(p.mainCategory.slug) : null;
        const subSlug = p.subCategory?.slug ? String(p.subCategory.slug) : null;
        const subSubSlug = p.subSubCategory?.slug ? String(p.subSubCategory.slug) : null;

        // Check if any ID or slug matches the selected set
        return (
          (mainId && selectedSet.has(mainId)) ||
          (mainSlug && selectedSet.has(mainSlug)) ||
          (subId && selectedSet.has(subId)) ||
          (subSlug && selectedSet.has(subSlug)) ||
          (subSubId && selectedSet.has(subSubId)) ||
          (subSubSlug && selectedSet.has(subSubSlug))
        );
      });
    }

    const min = filters.minPrice ? nairaToKobo(filters.minPrice) : 0;
    const max = filters.maxPrice ? nairaToKobo(filters.maxPrice) : Infinity;
    products = products.filter((p) => {
      const price = p.discountPrice || p.originalPrice;
      return price >= min && price <= max;
    });

    if (filters.rating > 0) {
      products = products.filter((p) => (p.rating || 0) >= filters.rating);
    }

    switch (filters.sortBy) {
      case "price_asc":
        products.sort(
          (a, b) =>
            (a.discountPrice || a.originalPrice) -
            (b.discountPrice || b.originalPrice)
        );
        break;
      case "price_desc":
        products.sort(
          (a, b) =>
            (b.discountPrice || b.originalPrice) -
            (a.discountPrice || a.originalPrice)
        );
        break;
      case "rating":
        products.sort((a, b) => (b.rating || 0) - (a.rating || 0));
        break;
      case "newest":
      default:
        products.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }
    return products;
  }, [activeSales, filters]);

  const handleFilterChange = (newFilters) => {
    setFilters(newFilters);
  };

  const handleReset = () => {
    setFilters({
      categories: [],
      minPrice: "",
      maxPrice: "",
      rating: 0,
      sortBy: "newest",
    });
  };

  if (isLoading) return <Loader />;

  if (error) {
    return (
      <>
        <Header activeHeading={4} categories={categories} />
        <main className="flex-1 mx-auto w-full max-w-[1600px] px-2 sm:px-3 lg:px-10 py-4 sm:py-8">
          <div className="text-center text-red-500 bg-red-50 p-6 rounded-lg">
            <p className="font-semibold">Something went wrong</p>
            <p className="text-sm">{error}</p>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Head>
        <title>🔥 Flash Sale – Huge Discounts!</title>
        <meta
          name="description"
          content="Don't miss out on our best deals! Limited time offers."
        />
      </Head>

      <div className="flex flex-col min-h-screen">
        <Header activeHeading={4} categories={categories} />

        <main className="flex-1 mx-auto w-full max-w-[1600px] px-2 sm:px-3 lg:px-10 py-4 sm:py-8">
          {/* ---- New subtle sale banner (replaces giant heading) ---- */}
          <div className="mb-4 sm:mb-6">
            <div className="flex items-center justify-between bg-gradient-to-r from-red-500 via-orange-500 to-yellow-500 rounded-xl px-4 py-3 sm:px-6 sm:py-4 text-white shadow-lg">
              <div className="flex items-center gap-3">
                <span className="text-2xl sm:text-3xl">🔥</span>
                <div>
                  <h2 className="text-base sm:text-xl font-bold leading-tight">
                    Flash Sale
                  </h2>
                  <p className="text-sm md:text-xs sm:text-sm text-white/80 hidden xs:block">
                    Limited time deals – shop before they’re gone!
                  </p>
                </div>
              </div>
              <div className="text-right">
                <span className="text-sm md:text-xs sm:text-sm font-medium bg-white/20 backdrop-blur-sm px-3 py-1.5 md:py-1 rounded-full">
                  {activeSales.length} deals
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col md:flex-row gap-4 sm:gap-6">
            {/* Desktop Sidebar */}
            <div className="hidden md:flex flex-shrink-0 h-full border-r border-gray-200 bg-white z-10">              <ProductFilterSidebar
                categories={categories}
                onFilterChange={handleFilterChange}
                isMobile={false}
              />
            </div>

            {/* Main Content */}
            <div className="flex-1">
              {/* Top bar – minimised for mobile */}
              <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 mb-2 sm:mb-4">
                <div className="flex items-center gap-2 sm:gap-3">
                  <button
                    onClick={() => setShowMobileFilter(true)}
                    className="md:hidden flex items-center gap-1 bg-white text-sm md:text-xs px-2.5 py-1.5 md:py-1.5 rounded-lg shadow-sm border border-gray-200 text-gray-700 hover:border-blue-400 transition"
                  >
                    <FaFilter size={10} /> Filter
                  </button>

                  {!isLoading && (
                    <p className="text-[11px] sm:text-sm text-gray-500">
                      <span className="hidden xs:inline">Showing </span>
                      <span className="font-medium text-gray-700">
                        {filteredSales.length}
                      </span>
                      <span className="hidden xs:inline">
                        {" "}
                        of{" "}
                        <span className="font-medium text-gray-700">
                          {activeSales.length}
                        </span>{" "}
                        deals
                      </span>
                      <span className="xs:hidden"> / {activeSales.length}</span>
                    </p>
                  )}
                </div>

                <span className="hidden sm:inline text-[10px] sm:text-xs text-gray-400 bg-white border border-gray-200 px-2 py-1.5 md:py-1 rounded-full">
                  Sort: {filters.sortBy.replace("_", " ")}
                </span>
              </div>

              {filteredSales.length === 0 ? (
                <div className="text-center py-12 bg-white rounded-lg">
                  <p className="text-gray-500">No active sales match your filters.</p>
                  <button
                    onClick={handleReset}
                    className="mt-4 text-blue-600 underline"
                  >
                    Clear all filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-2 sm:gap-3 md:gap-6">
                  {filteredSales.map((product) => (
                    <ProductCard
                      key={product._id}
                      product={product}
                      isSale
                      saleEndDate={product.saleEnd}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Mobile Filter Modal */}
          {showMobileFilter && (
            <ProductFilterSidebar
              categories={categories}
              onFilterChange={handleFilterChange}
              isMobile={true}
              onClose={() => setShowMobileFilter(false)}
            />
          )}
        </main>

        <Footer />
      </div>
    </>
  );
};

// Fetch categories on the server
export async function getServerSideProps() {
  const baseURL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

  

  try {
    const { data } = await axios.get(`${baseURL}/api/categories`);
    return {
      props: {
        categories: data?.categories ?? [],
      },
    };
  } catch (err) {
    console.error("Failed to load categories:", err.message);
    return {
      props: { categories: [] },
    };
  }
}

export default SaleProductsPage;