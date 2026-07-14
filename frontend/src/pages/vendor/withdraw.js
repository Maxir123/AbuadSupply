import DashboardHeader from "@/components/vendor/layout/DashboardHeader";
import DashboardSideBar from "@/components/vendor/layout/DashboardSideBar";
import VendorWithdraw from "@/components/vendor/VendorWithdraw";
import withVendorAuth from "@/lib/withVendorAuth";
import Head from "next/head";

const VendorWithdrawPage = () => {
  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <DashboardHeader active={7} />
      <div className="flex flex-1 overflow-hidden">
        <div className="hidden md:block">
          <DashboardSideBar active={7} />
        </div>
        <div className="flex-1 overflow-y-auto px-1 sm:px-2 md:px-3 py-1 sm:py-2">
          <VendorWithdraw />
        </div>
      </div>
    </div>
  );
};

export default withVendorAuth(VendorWithdrawPage);