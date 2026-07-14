import { SignIn } from "@clerk/nextjs";
import Head from "next/head";

const VendorLoginPage = () => {
  return (
    <>
      <Head>
        <title>Vendor Sign In</title>
        <meta name="description" content="Sign in to your vendor dashboard." />
      </Head>
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 px-3 sm:px-4 py-6">
        <div className="w-full max-w-sm sm:max-w-md">
          <SignIn routing="hash" fallbackRedirectUrl="/vendor/dashboard" />
        </div>
      </div>
    </>
  );
};

export default VendorLoginPage;