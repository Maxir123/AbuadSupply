import AllOrdersTable from "@/components/vendor/AllOrdersTable";
import DashboardHeader from "@/components/vendor/layout/DashboardHeader";
import DashboardSideBar from "@/components/vendor/layout/DashboardSideBar";
import withVendorAuth from "@/lib/withVendorAuth";

const VendorAllOrders = () => {
  return (
    <div className="flex flex-col h-screen">
      <DashboardHeader active={2} />

      <div className="flex flex-1 overflow-hidden bg-gray-100">
        {/* Sidebar - hidden on mobile, visible on 800px and above */}
        <DashboardSideBar active={2} />

        {/* Main content - takes full width when sidebar hidden */}
        <div className="flex-1 overflow-y-auto">
          <AllOrdersTable />
        </div>
      </div>
    </div>
  );
};

export default withVendorAuth(VendorAllOrders);