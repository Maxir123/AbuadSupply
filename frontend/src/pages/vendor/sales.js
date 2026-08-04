// /pages/vendor/sales.js
import DashboardHeader from "@/components/vendor/layout/DashboardHeader";
import DashboardSideBar from "@/components/vendor/layout/DashboardSideBar";
import AllSaleProducts from '@/components/vendor/AllSaleProducts';
import withVendorAuth from "@/lib/withVendorAuth";

const VendorAllSaleProducts = () => {
  return (
    <div className="flex flex-col h-dvh w-full bg-gray-50 overflow-hidden">
      {/* Top Header */}
      <div className="flex-shrink-0 z-10">
        <DashboardHeader active={5} />
      </div>

      {/* Main Body */}
      <div className="flex flex-1 min-h-0 overflow-hidden relative">
        {/* Sidebar – hidden on mobile, visible on md+ */}
        <div className="hidden md:block w-64 flex-shrink-0 h-full overflow-y-auto border-r border-gray-200 bg-white">
          <DashboardSideBar active={5} />
        </div>

        {/* Content Area */}
        <main className="flex-1 min-h-0 overscroll-contain h-full overflow-y-auto px-3 sm:px-4 py-4 sm:py-6 md:py-8 bg-gray-50/50" style={{ WebkitOverflowScrolling: 'touch' }}>
          <AllSaleProducts />
        </main>
      </div>
    </div>
  );
};

export default withVendorAuth(VendorAllSaleProducts);