import { SignIn } from "@clerk/nextjs";
import Head from "next/head";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import { AlertCircle } from "lucide-react";

const VendorLoginPage = () => {
  const router = useRouter();
  const [showExpired, setShowExpired] = useState(false);

  useEffect(() => {
    if (router.query.reason === "expired") {
      setShowExpired(true);
      // Clean up the URL to prevent the alert from showing on refresh
      router.replace("/vendor/login", undefined, { shallow: true });
    }
  }, [router.query]);

  return (
    <>
      <Head>
        <title>Vendor Sign In</title>
        <meta name="description" content="Sign in to your vendor dashboard." />
      </Head>
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 px-3 sm:px-4 py-6">
        
        {showExpired && (
          <div className="w-full max-w-sm sm:max-w-md mb-4 p-4 rounded-lg bg-orange-50 border border-orange-200 flex items-start gap-3 shadow-sm animate-in fade-in slide-in-from-top-2">
            <AlertCircle className="w-5 h-5 text-orange-500 mt-0.5 shrink-0" />
            <div>
              <h3 className="text-sm font-bold text-orange-800">Session Expired</h3>
              <p className="text-xs text-orange-700 mt-1">
                For your security, your session has expired. Please log in again to continue.
              </p>
            </div>
          </div>
        )}

        <div className="w-full max-w-sm sm:max-w-md">
          <SignIn routing="hash" fallbackRedirectUrl="/vendor/dashboard" />
        </div>
      </div>
    </>
  );
};

export default VendorLoginPage;