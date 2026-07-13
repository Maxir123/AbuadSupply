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

        <div className="flex flex-1 overflow-hidden bg-gray-100">
          {/* Sidebar - hidden on mobile, visible on 800px and above */}
          <DashboardSideBar active={16} />

          {/* Main content - takes full width when sidebar hidden */}
          <div className="flex-1 overflow-y-auto">
            <VendorPromotions />
          </div>
        </div>
      </div>
    </>
  );
};

export default withVendorAuth(PromotionsPage);
