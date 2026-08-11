import DashboardHeader from "@/components/vendor/layout/DashboardHeader";
import DashboardSideBar from "@/components/vendor/layout/DashboardSideBar";
import VendorWithdraw from "@/components/vendor/VendorWithdraw";
import withVendorAuth from "@/lib/withVendorAuth";
import Head from "next/head";

const VendorWithdrawPage = () => {
  return (
     <div className="flex flex-col h-dvh bg-gray-50">
      <div className="flex-shrink-0">
        <DashboardHeader active={7} /></div>
      <div className="flex flex-1 min-h-0 overflow-hidden">

        <div className="hidden md:flex flex-shrink-0 h-full border-r border-gray-200 bg-white z-10">          <DashboardSideBar active={7} />
        </div>
        <div className="flex-1 min-h-0 overscroll-contain overflow-y-auto px-2 md:px-1 sm:px-2 md:px-3 py-1.5 md:py-1 sm:py-2 pb-24 md:pb-8" style={{ WebkitOverflowScrolling: 'touch' }}>
          <VendorWithdraw />
        </div>
      </div>
    </div>
  );
};

export default withVendorAuth(VendorWithdrawPage);