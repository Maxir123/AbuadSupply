import React, { useEffect } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { toast } from 'react-toastify';
import axiosInstance from '@/utils/axiosInstance';
import DashboardHeader from '@/components/vendor/layout/DashboardHeader';
import DashboardSideBar from '@/components/vendor/layout/DashboardSideBar';
import VendorPromotions from '@/components/vendor/VendorPromotions';
import withVendorAuth from '@/lib/withVendorAuth';

const PromotionsPage = () => {
  const router = useRouter();

  useEffect(() => {
    const verifyBoost = async () => {
      const { reference } = router.query;
      if (reference) {
        try {
          const { data } = await axiosInstance.get(`/api/paystack/verify-boost-payment?reference=${reference}`);
          if (data.success) {
            toast.success("Boost payment verified and activated successfully!");
            window.location.href = '/vendor/promotions';
          }
        } catch (error) {
          console.error("Boost verification failed:", error);
          if (error.response?.data?.error === 'Not a boost payment') {
             // Ignore
          } else {
             toast.error("Could not verify boost payment automatically.");
          }
        }
      }
    };
    if (router.isReady) {
      verifyBoost();
    }
  }, [router.isReady, router.query]);
  return (
    <>
      <Head>
        <title>Promotions - Vendor Dashboard | Abuad Supply</title>
      </Head>
       <div className="flex flex-col h-dvh bg-gray-50">
        <div className="flex-shrink-0">
        <DashboardHeader active={16} /></div>

        <div className="flex flex-1 min-h-0 overflow-hidden">

          {/* Sidebar – hidden on mobile, visible on md+ */}
          <div className="hidden md:flex flex-shrink-0 h-full border-r border-gray-200 bg-white z-10">            <DashboardSideBar active={16} /> {/* ← changed from 10 to 16 */}
          </div>
          <div className="flex-1 min-h-0 overscroll-contain overflow-y-auto p-0.5 sm:p-2 md:p-4 lg:p-6 pb-24 md:pb-8" style={{ WebkitOverflowScrolling: 'touch' }}>
            <VendorPromotions />
          </div>
        </div>
      </div>
    </>
  );
};

export default withVendorAuth(PromotionsPage);