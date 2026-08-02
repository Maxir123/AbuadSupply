import 'tailwindcss/tailwind.css';
import React from 'react';
import axios from 'axios';
import dynamic from 'next/dynamic';
import FeatureBar from '@/components/routes/FeatureBar';
import CategoryShowcaseGrid from '@/components/home/CategoryShowcaseGrid';
import RankedCarousel from '@/components/home/RankedCarousel';
import MobileHome from '@/components/home/MobileHome';

// ✅ Dynamic imports (only loading what is actively used on the page)
const Header = dynamic(() =>
  import('@/components/layout/Header').then((mod) => mod.default)
);

const SalesCarousel = dynamic(() =>
  import('@/components/home/SalesCarousel').then((mod) => mod.default)
);

const HeroPage = dynamic(
  () => import('@/components/routes/HeroPage').then((mod) => mod.default)
);

const SurpriseDealsBanner = dynamic(
  () => import('@/components/routes/SurpriseDealsBanner').then((mod) => mod.default)
);

const SignUpForm = dynamic(
  () => import('@/components/routes/SignUpForm').then((mod) => mod.default),
  { ssr: false }
);

const Footer = dynamic(() =>
  import('@/components/layout/Footer').then((mod) => mod.default)
);

// ✅ Safer date helper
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
  // Amazon-style dynamic categorization (Ready for future use if you want to map topCategories)
  const categoriesWithProducts = categories
    .map((cat) => ({
      ...cat,
      productCount: products.filter(
        (p) => p.category?.toLowerCase() === cat.name?.toLowerCase()
      ).length,
    }))
    .filter((cat) => cat.productCount >= 4);

  const topCategories = categoriesWithProducts
    .sort((a, b) => b.productCount - a.productCount)
    .slice(0, 5);

  return (
    <div className="overflow-x-hidden">
      
      {/* =======================
          MOBILE VIEW
      ======================= */}
      <div className="block md:hidden">
        <MobileHome 
          products={products}
          categories={categories}
          dealProduct={dealProduct}
          bestSellersProducts={bestSellersProducts}
          newestProduct={newestProduct}
        />
      </div>

      {/* =======================
          DESKTOP VIEW
      ======================= */}
      <Header
        activeHeading={1}
        products={products}
        categories={categories}
        isHomePage={true}
      />

      <div className="hidden md:block">
        {/* 1. Above the Fold Hook */}
        <HeroPage />
        <FeatureBar />

        {/* Main Content Container with uniform vertical spacing */}
        <div className="max-w-7xl mx-auto px-4 lg:px-8 w-full mt-8 space-y-12">
          
          {/* 2. Immediate Urgency / High-Intent Hook */}
          <SalesCarousel section="deals" title="Hot Deals" icon="🔥" />

          {/* 3. Goal-Oriented Navigation (Visual Breaker to prevent carousel fatigue) */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <CategoryShowcaseGrid title="Elevate your Electronics" category="Electronics" />
            <CategoryShowcaseGrid title="Step into Fashion" category="Fashion" />
            <CategoryShowcaseGrid title="Home Essentials" category="Home" />
            <CategoryShowcaseGrid title="Foods & Snacks" category="Food" />
          </div>
          {/* 4. Monetization & High-Impact Breaker */}
          <RankedCarousel section="promoted" title="Sponsored Products" icon="⭐" />
          <SurpriseDealsBanner />

          {/* 5. Fresh Content & Vendor Social Proof */}
          <RankedCarousel section="new" title="New Arrivals" icon="🆕" />
          <RankedCarousel section="subscription" title="Featured Sellers" icon="💎" />

        </div>

        {/* 6. Lead Generation & Exit */}
        <div className="mt-16">
          <SignUpForm />
        </div>
        <Footer />
      </div>
    </div>
  );
};

export async function getServerSideProps() {
  const baseURL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

  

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