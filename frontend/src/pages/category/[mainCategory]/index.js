import React from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { capitalizeWords } from "@/lib/utils";
import Breadcrumbs from "@/components/common/Breadcrumbs";
import ProductCard from "@/components/product/ProductCard";

import Head from "next/head";
import axios from "axios";

const CategoryPage = ({ categories, products }) => {
  const router = useRouter();
  const { mainCategory } = router.query;

  return (
    <>
      <Head>
        <title>{capitalizeWords(mainCategory || "Category")} | HornCart</title>
        <meta
          name="description"
          content={`Explore products in the ${
            mainCategory ? mainCategory.replace(/-/g, " ") : "Unknown Category"
          } category`}
        />
      </Head>

      <div className="min-h-screen flex flex-col">
        <Header categories={categories} />

        <main className="flex-grow py-4 sm:py-8 container mx-auto px-3 sm:px-4">
          
          {/* Breadcrumbs – smaller on mobile */}
          <div className="text-xs sm:text-sm mb-3 sm:mb-6">
            <Breadcrumbs items={[{ label: mainCategory }]} />
          </div>

          <h1 className="text-lg sm:text-2xl font-bold text-gray-800 mb-4 sm:mb-6 text-center">
            {capitalizeWords(mainCategory || "Unknown Category")}
          </h1>

          {products?.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3 md:gap-4 lg:gap-6">
              {products.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          ) : (
            <p className="text-center text-sm sm:text-base text-gray-500 py-10">
              No products available in this category.
            </p>
          )}
        </main>

        <Footer />
      </div>
    </>
  );
};

export async function getServerSideProps(context) {
  const baseURL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

  
  const { mainCategory } = context.query;

  try {
    const [categoriesRes, productsRes] = await Promise.all([
      axios.get(`${baseURL}/api/categories`).catch((err) => {
        console.error("Categories Error:", err);
        return null;
      }),
      axios.get(`${baseURL}/api/products/ranked?category=${mainCategory}&limit=50`)
        .catch((err) => {
          console.error("Products Error:", err);
          return null;
        }),
    ]);

    return {
      props: {
        categories: categoriesRes?.data?.categories || [],
        products: productsRes?.data?.products || [],
      },
    };
  } catch (error) {
    console.error("Error fetching data:", error.message);

    return {
      props: {
        categories: [],
        products: [],
      },
    };
  }
}

export default CategoryPage;