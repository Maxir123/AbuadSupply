import { SignIn, useAuth, SignOutButton } from "@clerk/nextjs";
import Head from "next/head";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import { AlertCircle, Store } from "lucide-react";
import { useSelector } from "react-redux";
import Link from "next/link";

const VendorLoginPage = () => {
  const router = useRouter();
  const [showExpired, setShowExpired] = useState(false);
  const { isSignedIn, isLoaded } = useAuth();
  const { userInfo } = useSelector((state) => state.user);

  useEffect(() => {
    if (router.query.reason === "expired") {
      setShowExpired(true);
      // Clean up the URL to prevent the alert from showing on refresh
      router.replace("/vendor/login", undefined, { shallow: true });
    }
  }, [router.query, router]);

  // If we are signed in, have userInfo, and they are NOT a vendor
  const isApprovedVendor = userInfo?.vendorStatus === "approved" || userInfo?.role === "vendor";
  const showNotVendorMessage = isLoaded && isSignedIn && userInfo && !isApprovedVendor;

  return (
    <>
      <Head>
        <title>Vendor Sign In</title>
        <meta name="description" content="Sign in to your vendor dashboard." />
      </Head>
      <div className="min-h-dvh flex flex-col items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 px-3 sm:px-4 py-6">
        
        {showExpired && (
          <div className="w-full max-w-sm sm:max-w-md mb-4 p-4 rounded-lg bg-orange-50 border border-orange-200 flex items-start gap-3 shadow-sm animate-in fade-in slide-in-from-top-2">
            <AlertCircle className="w-5 h-5 text-orange-500 mt-0.5 shrink-0" />
            <div>
              <h3 className="text-sm font-bold text-orange-800">Session Expired</h3>
              <p className="text-sm md:text-xs text-orange-700 mt-1">
                For your security, your session has expired. Please log in again to continue.
              </p>
            </div>
          </div>
        )}

        <div className="w-full max-w-sm sm:max-w-md">
          {showNotVendorMessage ? (
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 text-center">
              <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Store className="w-6 h-6 text-orange-600" />
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">Not a Vendor Yet</h3>
              <p className="text-sm text-gray-600 mb-6 leading-relaxed">
                {userInfo?.vendorApplicationStatus && ["pending_verification", "under_review", "pending_payment"].includes(userInfo.vendorApplicationStatus) 
                  ? "You have already applied to become a vendor. Please wait while our team reviews your application, or sign out to use a different account."
                  : "This account isn't registered as a vendor yet. Apply to become one, or sign out and sign in with the account you applied with."}
              </p>
              <div className="flex flex-col gap-3">
                {(!userInfo?.vendorApplicationStatus || !["pending_verification", "under_review", "pending_payment"].includes(userInfo.vendorApplicationStatus)) && (
                  <Link href="/vendor/register">
                    <button className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-2.5 rounded-lg transition shadow-sm">
                      Apply to become a Vendor
                    </button>
                  </Link>
                )}
                <SignOutButton redirectUrl="/vendor/login">
                  <button className="w-full bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-700 font-semibold py-2.5 rounded-lg transition">
                    Sign out
                  </button>
                </SignOutButton>
              </div>
            </div>
          ) : (
            <SignIn routing="hash" fallbackRedirectUrl="/vendor/dashboard" />
          )}
        </div>
      </div>
    </>
  );
};

export default VendorLoginPage;