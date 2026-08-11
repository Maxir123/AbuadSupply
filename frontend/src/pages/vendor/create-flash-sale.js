import DashboardHeader from "@/components/vendor/layout/DashboardHeader";
import DashboardSideBar from "@/components/vendor/layout/DashboardSideBar";
import CreateFlashSale from "@/components/vendor/CreateFlashSale";
import withVendorAuth from "@/lib/withVendorAuth";

const VendorCreateFlashSale = () => {
  return (
    <div className="flex flex-col h-dvh bg-gray-50 overflow-hidden">
      {/* Header */}
      <div className="flex-shrink-0 z-10 bg-white border-b border-gray-200">
        <DashboardHeader active={6} />
      </div>

      {/* Main Body */}
      <div className="flex flex-1 min-h-0 relative">
        {/* Sidebar – hidden on mobile, visible on md+ */}
        <div className="hidden md:flex flex-shrink-0 h-full border-r border-gray-200 bg-white z-10">
          <DashboardSideBar active={6} />
        </div>

        {/* Content Scroll Area */}
        <main className="flex-1 min-h-0 overscroll-contain overflow-y-auto overflow-x-hidden bg-gray-50" style={{ WebkitOverflowScrolling: 'touch' }}>
          <div className="w-full pt-6 pb-24 lg:pb-6 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
            <CreateFlashSale />
          </div>
        </main>
      </div>
    </div>
  );
};

export default withVendorAuth(VendorCreateFlashSale);