import DashboardHeader from "@/components/vendor/layout/DashboardHeader";
import DashboardSideBar from "@/components/vendor/layout/DashboardSideBar";
import VendorInboxMessages from '@/components/vendor/VendorInboxMessages';
import withVendorAuth from "@/lib/withVendorAuth";

const VendorInbox = () => {
  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <DashboardHeader active={9} />

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar – hidden on mobile, visible on md+ */}
        <div className="hidden md:block">
          <DashboardSideBar active={10} />
        </div>
        <div className="flex-1 overflow-y-auto px-3 sm:px-4 py-4 sm:py-6 md:py-8">
          <VendorInboxMessages />
        </div>
      </div>
    </div>
  );
};

export default withVendorAuth(VendorInbox);