import DashboardHeader from "@/components/vendor/layout/DashboardHeader";
import DashboardSideBar from "@/components/vendor/layout/DashboardSideBar";
import CreateProduct from "@/components/vendor/CreateProduct";
import withVendorAuth from "@/lib/withVendorAuth";

const VendorCreateProductPage = () => {
  return (
     <div className="flex flex-col h-dvh bg-gray-50">
      <div className="flex-shrink-0">
        <DashboardHeader active={4} />
        </div>
      <div className="flex flex-1 min-h-0 overflow-hidden">

        {/* Sidebar – hidden on mobile, visible on md+ */}
        <div className="hidden md:flex flex-shrink-0 h-full border-r border-gray-200 bg-white z-10">          <DashboardSideBar active={4} />
        </div>
        <div className="flex-1 min-h-0 overscroll-contain overflow-y-auto px-3 sm:px-4 pt-4 sm:pt-6 md:pt-8 pb-24 lg:pb-8" style={{ WebkitOverflowScrolling: 'touch' }}>
          <CreateProduct />
        </div>
      </div>
    </div>
  );
};

export default withVendorAuth(VendorCreateProductPage);