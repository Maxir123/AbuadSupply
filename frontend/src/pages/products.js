import { useEffect, useState, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import Head from "next/head";
import dynamic from "next/dynamic";
import axios from "axios";
import { FaFilter } from "react-icons/fa";

import ProductCard from "@/components/product/ProductCard";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import Loader from "@/components/vendor/layout/Loader";
import ProductFilterSidebar from "@/components/product/ProductFilterSidebar";
import { getAllProducts } from "@/redux/slices/productSlice";

const HeaderPromo = dynamic(() => import("@/components/layout/HeaderPromo"), { ssr: false });

const ProductsPage = ({ categories }) => {
  const dispatch = useDispatch();
  const { allProducts, isLoading, error } = useSelector((state) => state.products);
  const [showMobileFilter, setShowMobileFilter] = useState(false);
  const [filters, setFilters] = useState({
    categories: [],
    priceRange: { min: 0, max: Infinity },
    rating: 0,
    sortBy: "newest",
  });

  useEffect(() => {
    dispatch(getAllProducts());
  }, [dispatch]);

  // Filter & sort products
  const filteredProducts = useMemo(() => {
    let products = [...allProducts];

    // Filter by categories
    if (filters.categories.length > 0) {
      products = products.filter(p => filters.categories.includes(p.mainCategory));
    }

    // Filter by price range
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
  }, [allProducts, filters]);

  const handleFilterChange = (newFilters) => {
    setFilters(newFilters);
  };

  return (
    <>
      <Head>
        <title>Products | Nigerian Marketplace</title>
        <meta name="description" content="Browse our complete product catalog with filters" />
      </Head>

      <div className="overflow-x-hidden">
        <HeaderPromo />
        <Header activeHeading={2} categories={categories} />

        <main className="mx-auto w-full max-w-[1600px] px-3 sm:px-4 lg:px-10 my-8">
          <div className="flex flex-col md:flex-row gap-6">
            {/* Desktop Sidebar */}
            <div className="hidden md:block">
              <ProductFilterSidebar
                products={allProducts || []}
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
                <span className="text-sm text-gray-500">{filteredProducts.length} products</span>
              </div>

              {/* Desktop results count */}
              <div className="hidden md:block mb-4 text-gray-500 text-sm">
                Showing {filteredProducts.length} of {allProducts?.length || 0} products
              </div>

              {/* Products Grid */}
              {isLoading ? (
                <Loader />
              ) : error ? (
                <p className="text-red-500">Error: {error}</p>
              ) : filteredProducts.length === 0 ? (
                <div className="text-center py-12 bg-white rounded-lg">
                  <p className="text-gray-500">No products match your filters.</p>
                  <button
                    onClick={() => setFilters({ categories: [], priceRange: { min: 0, max: Infinity }, rating: 0, sortBy: "newest" })}
                    className="mt-4 text-blue-600 underline"
                  >
                    Clear all filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-6">
                  {filteredProducts.map((product) => (
                    <ProductCard key={product._id} product={product} />
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Mobile Filter Modal */}
          {showMobileFilter && (
            <ProductFilterSidebar
              products={allProducts || []}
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

export async function getServerSideProps() {
  const baseURL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
  try {
    const categoriesRes = await axios.get(`${baseURL}/api/categories`);
    return { props: { categories: categoriesRes?.data?.categories || [] } };
  } catch {
    return { props: { categories: [] } };
  }
}

export default ProductsPage;