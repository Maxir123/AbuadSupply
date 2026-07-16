import DashboardHeader from "@/components/vendor/layout/DashboardHeader";
import DashboardSideBar from "@/components/vendor/layout/DashboardSideBar";
import DashboardHero from "@/components/vendor/layout/DashboardHero";
import withVendorAuth from "@/lib/withVendorAuth";

const VendorDashboard = () => {
  return (
     <div className="flex flex-col h-screen bg-gray-50">
      <div className="flex-shrink-0">
        <DashboardHeader active={1} /></div>

      <div className="flex flex-1 min-h-0 overflow-hidden">

        {/* Sidebar – hidden on mobile, visible on md+ */}
        <div className="hidden md:flex flex-shrink-0">
          <DashboardSideBar active={1} />
        </div>
        <div className="flex-1 overflow-y-auto px-3 sm:px-4 py-4 sm:py-6 md:py-8">
          <DashboardHero />
        </div>
      </div>
    </div>
  );
};

export default withVendorAuth(VendorDashboard);