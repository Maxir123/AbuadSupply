import React from 'react';
import Head from 'next/head';
import DashboardHeader from '@/components/vendor/layout/DashboardHeader';
import DashboardSideBar from '@/components/vendor/layout/DashboardSideBar';
import VendorPromotions from '@/components/vendor/VendorPromotions';
import withVendorAuth from '@/lib/withVendorAuth';

const PromotionsPage = () => {
  return (
    <>
      <Head>
        <title>Promotions - Vendor Dashboard | Abuad Supply</title>
      </Head>
      <div className="flex flex-col h-screen">
        <DashboardHeader active={16} />

              <div className="flex flex-1 overflow-hidden">
        {/* Sidebar – hidden on mobile, visible on md+ */}
        <div className="hidden md:block">
          <DashboardSideBar active={10} />
        </div>
        <div className="flex-1 overflow-y-auto px-3 sm:px-4 py-4 sm:py-6 md:py-8">
          <VendorPromotions />
        </div>
      </div>
      </div>
    </>
  );
};

export default withVendorAuth(PromotionsPage);
