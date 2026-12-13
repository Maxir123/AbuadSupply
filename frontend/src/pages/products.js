import Head from "next/head";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import FilteredProductGrid from "@/components/product/FilteredProductGrid";
import axios from "axios";

const ProductsPage = ({ categories = [] }) => {
  return (
    <>
      <Head>
        <title>Products | ABUAD Marketplace</title>
        <meta
          name="description"
          content="Browse products across Nigeria — ranked by sales velocity, ratings and reviews."
        />
      </Head>

      <div className="overflow-x-hidden min-h-screen bg-gray-50 flex flex-col">
        <Header activeHeading={2} categories={categories} />

        <main className="mx-auto w-full max-w-[1600px] px-2 sm:px-3 lg:px-10 py-4 sm:py-8 flex-1">
          <FilteredProductGrid categories={categories} />
        </main>

        <Footer />
      </div>
    </>
  );
};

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