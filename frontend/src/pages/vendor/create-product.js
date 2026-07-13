import DashboardHeader from "@/components/vendor/layout/DashboardHeader";
import DashboardSideBar from "@/components/vendor/layout/DashboardSideBar";
import CreateProduct from "@/components/vendor/CreateProduct";
import withVendorAuth from "@/lib/withVendorAuth";

const VendorCreateProductPage = () => {
  return (
    <div className="flex flex-col h-screen">
      <DashboardHeader active={4} />

      <div className="flex flex-1 overflow-hidden bg-gray-100">
        {/* Sidebar - hidden on mobile, visible on 800px and above */}
        <DashboardSideBar active={4} />

        {/* Main content - takes full width when sidebar hidden */}
        <div className="flex-1 overflow-y-auto">
          <CreateProduct />
        </div>
      </div>
    </div>
  );
};

export default withVendorAuth(VendorCreateProductPage);