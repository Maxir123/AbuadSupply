import DashboardHeader from "@/components/vendor/layout/DashboardHeader";
import DashboardSideBar from "@/components/vendor/layout/DashboardSideBar";
import AllCoupons from '@/components/vendor/AllCoupons';
import withVendorAuth from "@/lib/withVendorAuth";
import Head from "next/head";

const VendorCouponsPage = () => {
  return (
    <div className="flex flex-col h-dvh bg-gray-50">
      {/* Header - no sticky, no flex-shrink */}

        <div className="flex-shrink-0">
        <DashboardHeader active={10} />
      </div>
      
      {/* Main layout - takes remaining space */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Sidebar */}
        <div className="hidden md:flex flex-shrink-0 h-full border-r border-gray-200 bg-white z-10">          <DashboardSideBar active={10} />
        </div>
        
        {/* Content - scrolls independently */}
        <div className="flex-1 min-h-0 overscroll-contain overflow-y-auto overflow-x-hidden pb-24 md:pb-8" style={{ WebkitOverflowScrolling: 'touch' }}>
          <div className="px-3 sm:px-4 py-4 sm:py-6 md:py-8">
            <AllCoupons />
          </div>
        </div>
      </div>
    </div>
  );
};
export default withVendorAuth(VendorCouponsPage);