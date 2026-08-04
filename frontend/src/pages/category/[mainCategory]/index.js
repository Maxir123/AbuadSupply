import React from "react";
import { useRouter } from "next/router";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { capitalizeWords } from "@/lib/utils";
import Breadcrumbs from "@/components/common/Breadcrumbs";
import FilteredProductGrid from "@/components/product/FilteredProductGrid";
import Head from "next/head";
import axios from "axios";

const CategoryPage = ({ categories }) => {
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

      <div className="min-h-screen flex flex-col bg-gray-50">
        <Header categories={categories} />

        <main className="flex-grow py-4 sm:py-8 container mx-auto px-3 sm:px-4 max-w-[1600px]">
          {/* Breadcrumbs – smaller on mobile */}
          <div className="text-sm md:text-xs sm:text-sm mb-3 sm:mb-6">
            <Breadcrumbs items={[{ label: mainCategory }]} />
          </div>

          <h1 className="text-lg sm:text-2xl font-bold text-gray-800 mb-4 sm:mb-6 text-center">
            {capitalizeWords(mainCategory || "Unknown Category")}
          </h1>

          <FilteredProductGrid 
            categories={categories} 
            baseFilters={{ category: mainCategory }} 
          />
        </main>

        <Footer />
      </div>
    </>
  );
};

export async function getServerSideProps(context) {
  const baseURL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

  try {
    const { data } = await axios.get(`${baseURL}/api/categories`);
    return {
      props: {
        categories: data?.categories || [],
      },
    };
  } catch (error) {
    console.error("Error fetching categories:", error.message);
    return {
      props: {
        categories: [],
      },
    };
  }
}

export default CategoryPage;