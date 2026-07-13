import DashboardHeader from "@/components/vendor/layout/DashboardHeader";
import DashboardSideBar from "@/components/vendor/layout/DashboardSideBar";
import VendorInboxMessages from '@/components/vendor/VendorInboxMessages';
import withVendorAuth from "@/lib/withVendorAuth";

const VendorInbox = () => {
  return (
    <div className="flex flex-col h-screen">
      <DashboardHeader active={9} />

      <div className="flex flex-1 overflow-hidden bg-gray-100">
        {/* Sidebar - hidden on mobile, visible on 800px and above */}
        <DashboardSideBar active={9} />

        {/* Main content - takes full width when sidebar hidden */}
        <div className="flex-1 overflow-y-auto">
          <VendorInboxMessages />
        </div>
      </div>
    </div>
  );
};

export default withVendorAuth(VendorInbox);