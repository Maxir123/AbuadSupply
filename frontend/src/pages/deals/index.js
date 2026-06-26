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
    priceRange: { min: 0, max: Infinity },
    rating: 0,
    sortBy: "newest",
  });

  useEffect(() => {
    dispatch(getAllSales());
  }, [dispatch]);

  // Active sales only (non‑expired)
  const activeSales = useMemo(() => getActiveSales(sales), [sales]);

  // Filter & sort active sales
  const filteredSales = useMemo(() => {
    let products = [...activeSales];

    // Filter by categories
    if (filters.categories.length > 0) {
      products = products.filter(p => filters.categories.includes(p.mainCategory));
    }

    // Filter by price range (use discountPrice or fallback to originalPrice)
    products = products.filter(p => {
      const price = p.discountPrice || p.originalPrice;
      return price >= filters.priceRange.min && price <= filters.priceRange.max;
    });

    // Filter by rating
    if (filters.rating > 0) {
      products = products.filter(p => (p.rating || 0) >= filters.rating);
    }

    // Sort
    switch (filters.sortBy) {
      case "price_asc":
        products.sort((a, b) => (a.discountPrice || a.originalPrice) - (b.discountPrice || b.originalPrice));
        break;
      case "price_desc":
        products.sort((a, b) => (b.discountPrice || b.originalPrice) - (a.discountPrice || a.originalPrice));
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

  if (isLoading) return <Loader />;

  if (error) {
    return (
      <>
        <Header activeHeading={4} categories={categories} />
        <main className="flex-1 mx-auto w-full max-w-[1600px] px-4 my-8">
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
        <meta name="description" content="Don't miss out on our best deals! Limited time offers." />
      </Head>

      <div className="flex flex-col min-h-screen">
        <Header activeHeading={4} categories={categories} />

        <main className="flex-1 mx-auto w-full max-w-[1600px] px-3 sm:px-4 lg:px-10 my-8">
          <div className="text-center mb-6">
            <h1 className="text-4xl font-bold tracking-tight text-gray-900">
              🔥 Flash Sale 🔥
            </h1>
          </div>

          <div className="flex flex-col md:flex-row gap-6">
            {/* Desktop Sidebar */}
            <div className="hidden md:block">
              <ProductFilterSidebar
                products={activeSales}
                onFilterChange={handleFilterChange}
                isMobile={false}
              />
            </div>

            {/* Main Content */}
            <div className="flex-1">
              {/* Mobile Filter Button & Results Count */}
              <div className="flex justify-between items-center mb-4 md:hidden">
                <button
                  onClick={() => setShowMobileFilter(true)}
                  className="flex items-center gap-2 bg-white px-4 py-2 rounded-lg shadow-sm border"
                >
                  <FaFilter /> Filter
                </button>
                <span className="text-sm text-gray-500">{filteredSales.length} deals</span>
              </div>

              {/* Desktop results count */}
              <div className="hidden md:block mb-4 text-gray-500 text-sm">
                Showing {filteredSales.length} of {activeSales.length} active deals
              </div>

              {filteredSales.length === 0 ? (
                <div className="text-center py-12 bg-white rounded-lg">
                  <p className="text-gray-500">No active sales match your filters.</p>
                  <button
                    onClick={() => setFilters({
                      categories: [],
                      priceRange: { min: 0, max: Infinity },
                      rating: 0,
                      sortBy: "newest",
                    })}
                    className="mt-4 text-blue-600 underline"
                  >
                    Clear all filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-6">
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
              products={activeSales}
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
  const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

  try {
    const { data } = await axios.get(`${API_BASE}/api/categories`);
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