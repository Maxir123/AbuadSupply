import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { useSelector } from "react-redux";
import VendorRegister from "@/components/vendor/VendorRegister";
import Loader from "@/components/vendor/layout/Loader";
import Head from "next/head";

const VendorRegisterPage = () => {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const { vendorInfo } = useSelector((state) => state.vendors);

  useEffect(() => {
    if (vendorInfo && vendorInfo._id) {
      router.replace("/vendor/dashboard");
    } else {
      setLoading(false);
    }
  }, [vendorInfo, router]);

  if (loading) {
    return <Loader />;
  }

  return (
    <>
      <Head>
        <title>Vendor Registration</title>
        <meta name="description" content="Register as a vendor on AbuadSupply." />
      </Head>
      <div className="min-h-screen bg-gray-50 p-0.5">
        <VendorRegister />
      </div>
    </>
  );
};

export default VendorRegisterPage;