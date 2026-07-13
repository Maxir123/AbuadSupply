import DashboardHeader from "@/components/vendor/layout/DashboardHeader";
import DashboardSideBar from "@/components/vendor/layout/DashboardSideBar";
import AllCoupons from '@/components/vendor/AllCoupons';
import withVendorAuth from "@/lib/withVendorAuth";

const VendorProducts = () => {
  return (
    <div className="flex flex-col h-screen">
      <DashboardHeader active={10} />

      <div className="flex flex-1 overflow-hidden bg-gray-100">
        {/* Sidebar - hidden on mobile, visible on 800px and above */}
        <DashboardSideBar active={10} />

        {/* Main content - takes full width when sidebar is hidden */}
        <div className="flex-1 overflow-y-auto">
          <AllCoupons />
        </div>
      </div>
    </div>
  );
};

export default withVendorAuth(VendorProducts);