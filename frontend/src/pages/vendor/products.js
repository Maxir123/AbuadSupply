import DashboardHeader from "@/components/vendor/layout/DashboardHeader";
import DashboardSideBar from "@/components/vendor/layout/DashboardSideBar";
import AllProducts from '@/components/vendor/AllProducts';
import withVendorAuth from "@/lib/withVendorAuth";

import { useEffect } from "react";
import { useRouter } from "next/router";
import { toast } from "react-toastify";
import axiosInstance from "@/utils/axiosInstance";

const VendorProducts = () => {
  const router = useRouter();

  useEffect(() => {
    const verifyBoost = async () => {
      const { reference } = router.query;
      if (reference) {
        try {
          const { data } = await axiosInstance.get(`/api/paystack/verify-boost-payment?reference=${reference}`);
          if (data.success) {
            toast.success("Boost payment verified and activated successfully!");
            // Remove reference from URL so it doesn't verify again on refresh
            window.location.href = '/vendor/products';
          }
        } catch (error) {
          console.error("Boost verification failed:", error);
          if (error.response?.data?.error === 'Not a boost payment') {
             // Ignore, might be a different payment type redirected here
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
     <div className="flex flex-col h-dvh bg-gray-50">
      <div className="flex-shrink-0">
        <DashboardHeader active={3} /></div>

      <div className="flex flex-1 min-h-0 overflow-hidden">

        {/* Sidebar – hidden on mobile, visible on md+ */}
        <div className="hidden md:flex flex-shrink-0 h-full border-r border-gray-200 bg-white z-10">          <DashboardSideBar active={3} />
        </div>
        <div className="flex-1 min-h-0 overscroll-contain overflow-y-auto px-3 sm:px-4 py-4 sm:py-6 md:py-8 pb-24 md:pb-8" style={{ WebkitOverflowScrolling: 'touch' }}>
          <AllProducts />
        </div>
      </div>
    </div>
  );
};

export default withVendorAuth(VendorProducts);