import React from "react";
import ProductCard from "@/components/product/ProductCard";
import Footer from "@/components/layout/Footer";
import Header from "@/components/layout/Header";
import Breadcrumbs from "@/components/common/Breadcrumbs";
import { capitalizeWords } from "@/lib/utils";

import Head from "next/head";
import axios from "axios";


const SubSubCategoryPage = ({ categories, products, mainCategory, subCategory, subSubCategory }) => {
  return (
    <>
      <Head>
        <title>{capitalizeWords(subSubCategory || "Products")} | Sahanso</title>
        <meta
          name="description"
          content={`Browse high-quality products in ${capitalizeWords(subSubCategory || "this category")}, part of ${capitalizeWords(subCategory || "")}.`}
        />
      </Head>

      <div className="min-h-screen flex flex-col">
        <Header categories={categories} />
        <div className="flex-grow py-4 sm:py-8 container mx-auto px-3 sm:px-4">
          {/* Breadcrumbs – smaller on mobile */}
          <div className="text-sm md:text-xs sm:text-sm mb-3 sm:mb-6">
            <Breadcrumbs
              items={[
                { label: mainCategory, href: `/category/${mainCategory}` },
                { label: subCategory, href: `/category/${mainCategory}/${subCategory}` },
                { label: subSubCategory }
              ]}
            />
          </div>

          <h1 className="text-lg sm:text-2xl font-bold text-gray-800 mb-4 sm:mb-6 text-center">
            {capitalizeWords(subSubCategory || "Unknown Sub-Subcategory")}
          </h1>

          {products.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3 md:gap-4 lg:gap-6">
              {products.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          ) : (
            <p className="text-center text-gray-500 text-sm sm:text-base py-10">
              No products available in this category yet.
            </p>
          )}
        </div>
        <Footer />
      </div>
    </>
  );
};

export async function getServerSideProps(context) {
  const baseURL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

  
  const { mainCategory, subCategory, subSubCategory } = context.params;

  try {
    const [categoriesRes, subSubcategoriesRes, productsRes] = await Promise.all([
      axios.get(`${baseURL}/api/categories`).catch(err => { console.error("Categories Error:", err); return null; }),
      axios.get(`${baseURL}/api/sub-subcategories?subCategorySlug=${subCategory}`).catch(err => { console.error("Sub Sub-Categories Error:", err); return null; }),
      axios.get(`${baseURL}/api/products?subCategory=${subCategory}&subSubCategory=${subSubCategory}`).catch(err => { console.error("Products Error:", err); return null; }),
    ]);

    return {
      props: {
        categories: categoriesRes?.data?.categories || [],
        subSubcategories: subSubcategoriesRes?.data?.subSubcategories || [],
        products: productsRes?.data?.products || [],
        mainCategory: mainCategory || null,
        subCategory: subCategory || null,
        subSubCategory: subSubCategory || null,
      },
    };
  } catch (error) {
    console.error("Error fetching data:", error.message);
    return {
      props: {
        categories: [],
        subSubcategories: [],
        products: [],
        mainCategory: null,
        subCategory: null,
        subSubCategory: null,
      },
    };
  }
}

export default SubSubCategoryPage;