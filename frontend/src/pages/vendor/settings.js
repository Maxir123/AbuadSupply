import DashboardHeader from "@/components/vendor/layout/DashboardHeader";
import DashboardSideBar from "@/components/vendor/layout/DashboardSideBar";
import VendorSettings from '@/components/vendor/VendorSettings';
import withVendorAuth from "@/lib/withVendorAuth";

const VendorSettingsPage = () => {
  return (
    <div className="flex flex-col h-screen">
      <DashboardHeader active={12} />

      <div className="flex flex-1 overflow-hidden bg-gray-100">
        <DashboardSideBar active={12} />

        <div className="flex-1 overflow-y-auto">
          <VendorSettings />
        </div>
      </div>
    </div>
  );
};

export default withVendorAuth(VendorSettingsPage);

