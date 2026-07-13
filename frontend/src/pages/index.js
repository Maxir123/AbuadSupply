import 'tailwindcss/tailwind.css';
import React from 'react';
import axios from 'axios';
import dynamic from 'next/dynamic';
import FeatureBar from '@/components/routes/FeatureBar';
import CategoryShowcaseGrid from '@/components/home/CategoryShowcaseGrid';
import RankedCarousel from '@/components/home/RankedCarousel';

// ✅ FIXED dynamic imports (force default export)
const DashboardSections = dynamic(() =>
  import('@/components/routes/Categories').then((mod) => mod.default)
);

const HeaderPromo = dynamic(() =>
  import('@/components/layout/HeaderPromo').then((mod) => mod.default)
);

const Header = dynamic(() =>
  import('@/components/layout/Header').then((mod) => mod.default)
);

const HeroPage = dynamic(
  () => import('@/components/routes/HeroPage').then((mod) => mod.default),
  { ssr: false }
);

const SponsoredDeals = dynamic(
  () => import('@/components/routes/SponsoredDeals').then((mod) => mod.default),
  { ssr: false }
);

const SurpriseDealsBanner = dynamic(
  () => import('@/components/routes/SurpriseDealsBanner').then((mod) => mod.default),
  { ssr: false }
);

const CategoryBlock = dynamic(
  () => import('@/components/routes/CategoryBlock').then((mod) => mod.default),
  { ssr: false }
);

const SignUpForm = dynamic(
  () => import('@/components/routes/SignUpForm').then((mod) => mod.default),
  { ssr: false }
);

const Footer = dynamic(() =>
  import('@/components/layout/Footer').then((mod) => mod.default)
);

// ✅ safer helper
const getActiveSales = (sales = []) => {
  const now = new Date();
  return sales.filter((sale) => {
    const end = sale?.saleEnd ? new Date(sale.saleEnd) : null;
    return end && end >= now;
  });
};

const HomePage = ({
  products = [],
  categories = [],
  dealProduct,
  bestSellersProducts = [],
  newestProduct,
}) => {
  // Amazon-style dynamic categorization
  // 1. Identify categories that actually contain products
  const categoriesWithProducts = categories.map(cat => ({
    ...cat,
    productCount: products.filter(p => p.category?.toLowerCase() === cat.name?.toLowerCase()).length
  })).filter(cat => cat.productCount >= 4); // Only show categories with enough products to fill a block

  // 2. Sort by product count to display the most robust categories
  const topCategories = categoriesWithProducts
    .sort((a, b) => b.productCount - a.productCount)
    .slice(0, 5); // Keep the homepage clean by limiting to top 5 categories

  return (
    <div className="overflow-x-hidden">
      <HeaderPromo />

      <Header
        activeHeading={1}
        products={products}
        categories={categories}
      />

      <HeroPage />
      <FeatureBar />

      <div className="max-w-7xl mx-auto px-4 lg:px-8 w-full mt-8">
        
        {/* Category Showcase Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          <CategoryShowcaseGrid title="Elevate your Electronics" category="Electronics" />
          <CategoryShowcaseGrid title="Step into Fashion" category="Fashion" />
          <CategoryShowcaseGrid title="Home Essentials" category="Home" />
        </div>

        {/* Hot Deals */}
        <RankedCarousel section="deals" title="Hot Deals" icon="🔥" />

        {/* Promoted Products */}
        <RankedCarousel section="promoted" title="Sponsored Products" icon="⭐" />

        {/* Featured Vendors / Subscription Tier */}
        <RankedCarousel section="subscription" title="Featured Sellers" icon="💎" />

        {/* New Arrivals */}
        <RankedCarousel section="new" title="New Arrivals" icon="🆕" />

      </div>

      <SurpriseDealsBanner />

      <SignUpForm />
      <Footer />
    </div>
  );
};

export async function getServerSideProps() {
  const baseURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

  try {
    const [productsRes, categoriesRes, salesRes] = await Promise.all([
      axios.get(`${baseURL}/api/products`).catch(() => null),
      axios.get(`${baseURL}/api/categories`).catch(() => null),
      axios.get(`${baseURL}/api/sales`).catch(() => null),
    ]);

    const products = productsRes?.data?.products || [];
    const categories = categoriesRes?.data?.categories || [];
    const sales = salesRes?.data?.sales || [];

    const activeSales = getActiveSales(sales);
    const dealProduct = activeSales[0] || null;

    const bestSellersProducts = [...products]
      .sort((a, b) =>
        (b?.rating || 0) * (b?.numReviews || 0) -
        (a?.rating || 0) * (a?.numReviews || 0)
      )
      .slice(0, 10);

    const newestProduct =
      [...products].sort(
        (a, b) => new Date(b?.createdAt || 0) - new Date(a?.createdAt || 0)
      )[0] || null;

    return {
      props: {
        products,
        categories,
        dealProduct,
        bestSellersProducts,
        newestProduct,
      },
    };
  } catch (error) {
    return {
      props: {
        products: [],
        categories: [],
        dealProduct: null,
        bestSellersProducts: [],
        newestProduct: null,
      },
    };
  }
}

export default HomePage;