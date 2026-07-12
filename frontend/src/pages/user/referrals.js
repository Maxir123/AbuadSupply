import ProfileSideBar from "@/components/user/layout/ProfileSideBar";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import withUserAuth from "@/lib/withUserAuth";
import Head from "next/head";
import ReferralsDashboard from "@/components/user/referrals";

const ReferralsPage = () => {
  return (
    <>
      <Head>
        <title>Referrals | AbuadSupply</title>
      </Head>
      <div className="flex flex-col min-h-screen bg-gray-50">
        <Header />
        
        <div className="flex-grow container mx-auto px-4 py-8 flex flex-col md:flex-row gap-6">
          {/* Sidebar */}
          <div className="w-full md:w-[280px] flex-shrink-0">
            <ProfileSideBar active={7} /> 
          </div>

          {/* Main Content */}
          <div className="flex-1 bg-transparent">
            <ReferralsDashboard />
          </div>
        </div>

        <Footer />
      </div>
    </>
  );
};

export default withUserAuth(ReferralsPage);
