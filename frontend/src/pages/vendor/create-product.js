import DashboardHeader from "@/components/vendor/layout/DashboardHeader";
import DashboardSideBar from "@/components/vendor/layout/DashboardSideBar";
import CreateProduct from "@/components/vendor/CreateProduct";
import withVendorAuth from "@/lib/withVendorAuth";

const VendorCreateProductPage = () => {
  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      {/* Sticky Header */}
      <div className="sticky top-0 z-50">
        <DashboardHeader active={4} />
      </div>

      <div className="flex flex-1 w-full max-w-[100vw]">
        {/* Sticky Sidebar */}
        <div className="hidden md:flex flex-shrink-0 sticky top-[64px] h-[calc(100vh-64px)] border-r border-gray-200 bg-white z-10">
          <DashboardSideBar active={4} />
        </div>

        {/* Main Content (Scrolls naturally with the page window) */}
        <div className="flex-1 px-3 sm:px-4 pt-4 sm:pt-6 md:pt-8 pb-24 lg:pb-8">
          <CreateProduct />
        </div>
      </div>
    </div>
  );
};

export default withVendorAuth(VendorCreateProductPage);