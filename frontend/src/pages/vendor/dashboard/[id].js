import React, { useState, useEffect } from "react";
import axios from "axios";
import { FaTimes, FaSearch, FaFilter } from "react-icons/fa";
import Image from "next/image";

import { fetchSubcategories, fetchSubSubcategories } from "@/redux/slices/categorySlice";
import { useDispatch, useSelector } from "react-redux";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import ProductCard from "@/components/product/ProductCard";

const VendorProfile = ({ vendor, vendorProducts, brands, categories }) => {
  const dispatch = useDispatch();
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [mainCategory, setMainCategory] = useState("");
  const [subCategory, setSubCategory] = useState("");
  const [subSubCategory, setSubSubCategory] = useState("");
  const [selectedBrand, setSelectedBrand] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const { subcategories, subSubcategories } = useSelector((state) => state.categories);
  const [vendorInfo, setVendorInfo] = useState(null);

  useEffect(() => {
    if (!vendor) return;
    setVendorInfo(vendor);
    try { localStorage.setItem("vendorInfo", JSON.stringify(vendor)); } catch {}
  }, [vendor]);

  useEffect(() => {
    if (mainCategory) {
      dispatch(fetchSubcategories(mainCategory));
      dispatch(fetchSubcategories(""));
    }
    setSubCategory("");
    setSubSubCategory("");
  }, [dispatch, mainCategory]);

  useEffect(() => {
    if (subCategory) {
      dispatch(fetchSubSubcategories(subCategory));
    } else {
      dispatch(fetchSubSubcategories(""));
    }
    setSubSubCategory("");
  }, [dispatch, subCategory]);

  useEffect(() => {
    let filtered = [...vendorProducts];
    if (mainCategory) {
      filtered = filtered.filter((product) => product.mainCategory === mainCategory);
    }
    if (subCategory) {
      filtered = filtered.filter((product) => product.subCategory === subCategory);
    }
    if (subSubCategory) {
      filtered = filtered.filter((product) => product.subSubCategory === subSubCategory);
    }
    if (selectedBrand) {
      filtered = filtered.filter((product) => (product.brand || "No brand") === selectedBrand);
    }
    if (searchQuery) {
      const lowerCaseQuery = searchQuery.toLowerCase();
      filtered = filtered.filter((sale) => sale.name.toLowerCase().includes(lowerCaseQuery));
    }
    setFilteredProducts(filtered);
  }, [
    mainCategory,
    subCategory,
    subSubCategory,
    selectedBrand,
    vendorProducts,
    searchQuery,
  ]);

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
  };

  const handleResetFilters = () => {
    setMainCategory("");
    setSubCategory("");
    setSubSubCategory("");
    setSelectedBrand("");
    setFilteredProducts(vendorProducts);
    setSearchQuery("");
  };

  return (
    <>
      <Header categories={categories} />
      <div className="container mx-auto px-2 sm:px-4 py-3 sm:py-6">
        {/* ── Hero Section – compact on mobile ── */}
        <div className="bg-[#416B80] text-white p-6 sm:p-10 rounded-lg text-center">
          <div className="flex justify-center items-center mb-3 sm:mb-4">
            {vendorInfo?.avatar?.url && (
              <Image
                src={vendorInfo.avatar.url}
                alt={`${vendorInfo?.name || "Vendor"} Avatar`}
                width={56}
                height={56}
                className="rounded-full object-cover sm:w-20 sm:h-20"
                sizes="(max-width: 640px) 56px, 80px"
              />
            )}
          </div>
          <h1 className="text-xl sm:text-3xl font-bold">{vendorInfo?.name} Store</h1>
          <p className="text-sm md:text-xs sm:text-base mt-1 sm:mt-2 text-white/80">
            {vendorInfo?.description || "No description available"}
          </p>
        </div>

        {/* ── Search & Clear – stacked on mobile ── */}
        <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4 p-3 sm:p-4 bg-white shadow mt-4 rounded-lg">
          <div className="relative w-full sm:w-2/3 max-w-lg">
            <FaSearch className="absolute top-1/2 left-3 transform -translate-y-1/2 text-gray-400 text-sm sm:text-base" />
            <input
              type="text"
              placeholder="Search products..."
              className="w-full pl-9 sm:pl-10 pr-3 py-1.5 md:py-1.5 sm:py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 sm:text-base text-base md:text-sm"
              value={searchQuery}
              onChange={handleSearchChange}
            />
          </div>
          <button
            className="w-full sm:w-auto bg-blue-500 hover:bg-blue-600 text-white px-4 py-1.5 md:py-1.5 sm:py-2 rounded-lg flex items-center justify-center gap-2 text-sm sm:text-base transition"
            onClick={handleResetFilters}
          >
            <FaTimes className="text-sm" />
            <span>Clear Filters</span>
          </button>
        </div>

        {/* ── Filter Section – compact grid on mobile ── */}
        <div className="bg-white p-4 sm:p-6 rounded-lg shadow mb-4 sm:mb-6">
          <div className="flex items-center gap-2 mb-3 sm:mb-4">
            <FaFilter className="text-blue-500 text-sm sm:text-base" />
            <h2 className="text-base sm:text-lg font-semibold">Filter Products</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="flex flex-col">
              <label className="block text-gray-700 text-sm md:text-xs sm:text-sm">Main Category</label>
              <select
                className="w-full mt-1 p-1.5 sm:p-2 border border-gray-300 rounded sm:text-base text-base md:text-sm"
                value={mainCategory}
                onChange={(e) => setMainCategory(e.target.value)}
              >
                <option value="">Select Main Category</option>
                {categories.map((cat) => (
                  <option key={cat._id} value={cat.slug}>{cat.name}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-col">
              <label className="block text-gray-700 text-sm md:text-xs sm:text-sm">Sub Category</label>
              <select
                className="w-full mt-1 p-1.5 sm:p-2 border border-gray-300 rounded sm:text-base text-base md:text-sm"
                value={subCategory}
                onChange={(e) => setSubCategory(e.target.value)}
                disabled={!mainCategory}
              >
                <option value="">Select Sub Category</option>
                {subcategories.map((sub) => (
                  <option key={sub._id} value={sub.slug}>{sub.name}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-col">
              <label className="block text-gray-700 text-sm md:text-xs sm:text-sm">Sub-Sub Category</label>
              <select
                className="w-full mt-1 p-1.5 sm:p-2 border border-gray-300 rounded sm:text-base text-base md:text-sm"
                value={subSubCategory}
                onChange={(e) => setSubSubCategory(e.target.value)}
                disabled={!subCategory}
              >
                <option value="">Select Sub-Sub Category</option>
                {subSubcategories.map((subSub) => (
                  <option key={subSub._id} value={subSub.slug}>{subSub.name}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-col">
              <label className="block text-gray-700 text-sm md:text-xs sm:text-sm">Brand</label>
              <select
                className="w-full mt-1 p-1.5 sm:p-2 border border-gray-300 rounded sm:text-base text-base md:text-sm"
                value={selectedBrand}
                onChange={(e) => setSelectedBrand(e.target.value)}
              >
                <option value="">Select Brand</option>
                {brands.map((brand) => (
                  <option key={brand._id} value={brand.name}>{brand.name}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* ── Product Grid – responsive ── */}
        <div className="py-4 sm:py-8">
          {filteredProducts.length ? (
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3 md:gap-4 lg:gap-6 auto-rows-fr">
              {filteredProducts.map((product) => (
                <div key={product._id} className="h-full">
                  <ProductCard product={product} />
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-gray-500 text-sm sm:text-base py-10">
              No products available in this category yet.
            </p>
          )}
        </div>
      </div>
      <Footer />
    </>
  );
};

export const getServerSideProps = async (context) => {
  const baseURL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

  const { id: vendorId } = context.query;
  

  const fetchData = async (url) => {
    try {
      const response = await axios.get(url);
      return response.data;
    } catch (error) {
      console.error(`Error fetching data from ${url}:`, error.message);
      return null;
    }
  };

  const [vendorRes, vendorProductsRes, brandsRes, categoriesRes] = await Promise.all([
    fetchData(`/api/vendors/${vendorId}`),
    fetchData(`/api/products/${vendorId}/products`),
    fetchData(`/api/brands`),
    fetchData(`/api/categories`),
  ]);

  return {
    props: {
      vendor: vendorRes?.vendor || [],
      vendorProducts: vendorProductsRes?.products || [],
      brands: brandsRes?.brands || [],
      categories: categoriesRes?.categories || [],
    },
  };
};

export default VendorProfile;