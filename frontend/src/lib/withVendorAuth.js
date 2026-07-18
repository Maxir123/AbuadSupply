import { useRouter } from "next/router";
import { useEffect, useState, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import axios from "@/utils/axiosInstance";
import { fetchVendorProfile } from "@/redux/slices/vendorSlice";
import { useAuth } from "@clerk/nextjs";

const withVendorAuth = (Wrapped) => {
  const WrappedName = Wrapped.displayName || Wrapped.name || "Component";

  const WithVendorAuth = (props) => {
    const router = useRouter();
    const dispatch = useDispatch();
    const { vendorInfo } = useSelector((state) => state.vendors);
    const { isLoaded, isSignedIn, getToken } = useAuth();
    const [checking, setChecking] = useState(true);
    const hasChecked = useRef(false);

    useEffect(() => {
      // Wait until Clerk is fully loaded
      if (!isLoaded) return;
      if (hasChecked.current) return;

      // If user is not signed in to Clerk, immediately redirect
      if (!isSignedIn) {
        setChecking(false);
        router.replace("/vendor/login?reason=expired");
        return;
      }

      hasChecked.current = true;
      let alive = true;

      const verifySession = async () => {
        try {
          const clerkToken = await getToken();
          
          if (!vendorInfo?.email) {
            await dispatch(fetchVendorProfile(clerkToken)).unwrap();
          } else {
            // Soft-verify the cookie with the server (once) just to be sure it hasn't expired
            await axios.get("/api/vendors/profile", { 
              withCredentials: true,
              headers: clerkToken ? { Authorization: `Bearer ${clerkToken}` } : {}
            });
          }
          if (alive) setChecking(false);
        } catch (error) {
          if (alive) {
            setChecking(false);
            const errorMessage = typeof error === 'string' 
              ? error 
              : error?.response?.data?.error || error?.message;

            if (errorMessage === "Vendor not found or session expired.") {
              router.replace("/vendor/register?reason=not-vendor");
            } else {
              router.replace("/vendor/login?reason=expired");
            }
          }
        }
      };

      verifySession();

      return () => { alive = false; };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isLoaded, isSignedIn, getToken, dispatch, router]);

    if (!isLoaded || checking) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      );
    }
    
    if (!vendorInfo?.email) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 text-gray-800">
          <p className="text-lg font-semibold">Loading profile data...</p>
          <p className="text-sm text-gray-500 mt-2">If this persists, try refreshing.</p>
        </div>
      );
    }
    
    return <Wrapped {...props} />;
  };

  WithVendorAuth.displayName = `withVendorAuth(${WrappedName})`;
  return WithVendorAuth;
};

export default withVendorAuth;
