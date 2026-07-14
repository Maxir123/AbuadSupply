import DashboardHeader from "@/components/vendor/layout/DashboardHeader";
import DashboardSideBar from "@/components/vendor/layout/DashboardSideBar";
import VendorBankInfo from "@/components/vendor/VendorBankInfo";
import withVendorAuth from "@/lib/withVendorAuth";
import Head from "next/head";

const BankInfoPage = () => {
  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <Head>
        <title>Bank Information | Vendor Dashboard</title>
      </Head>
      <DashboardHeader active={8} />
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar – hidden on mobile, visible on md+ */}
        <div className="hidden md:block">
          <DashboardSideBar active={8} />
        </div>
        {/* Main content – takes full width on mobile, with compact padding */}
        <div className="flex-1 overflow-y-auto px-3 sm:px-4 py-4 sm:py-6 md:py-8 flex justify-center">
          <div className="w-full max-w-4xl">
            <VendorBankInfo />
          </div>
        </div>
      </div>
    </div>
  );
};

export default withVendorAuth(BankInfoPage);