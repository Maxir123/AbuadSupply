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
       <div className="flex flex-col h-screen bg-gray-50">
        <div className="flex-shrink-0">
        <DashboardHeader active={16} /></div>

        <div className="flex flex-1 min-h-0 overflow-hidden">

          {/* Sidebar – hidden on mobile, visible on md+ */}
          <div className="hidden md:flex flex-shrink-0">
            <DashboardSideBar active={16} /> {/* ← changed from 10 to 16 */}
          </div>
          <div className="flex-1 overflow-y-auto p-0.5 sm:p-2 md:p-4 lg:p-6">
            <VendorPromotions />
          </div>
        </div>
      </div>
    </>
  );
};

export default withVendorAuth(PromotionsPage);