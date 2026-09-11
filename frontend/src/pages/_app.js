
import React, { useEffect, useRef } from "react";
import { Provider, useDispatch, useSelector } from "react-redux";
import { wrapper } from "../redux/store";
import { ToastContainer } from "react-toastify";
import { SessionProvider } from "next-auth/react";
import Head from "next/head";
import { useRouter } from "next/router";
import "react-toastify/dist/ReactToastify.css";
import "../styles/globals.css";
import { Inter } from "next/font/google";
import { useAuth, useUser } from "@clerk/nextjs";
import { Analytics } from "@vercel/analytics/react";

import { fetchSiteSettings } from "@/redux/slices/siteSettingsSlice";
import { fetchCurrentUser, clearUser } from "@/redux/slices/userSlice";
import MaintenancePage from "@/maintenance";
import Loader from "@/components/vendor/layout/Loader";
import ErrorBoundary from "@/components/common/ErrorBoundary";

const inter = Inter({ subsets: ["latin"], display: "swap" });

/**
 * AuthSync — watches the Clerk session and auto-populates Redux with the
 * full platform profile (name, role, vendorStatus, etc.) from /api/users/me.
 * Runs silently in the background after every Clerk sign-in.
 */
function AuthSync() {
  const { isSignedIn, isLoaded, getToken } = useAuth();
  const { user: clerkUser } = useUser();
  const dispatch = useDispatch();
  const { userInfo } = useSelector((state) => state.user);
  const syncedRef = useRef(false);

  useEffect(() => {
    if (!isLoaded) return;

    if (isSignedIn && !syncedRef.current) {
      syncedRef.current = true;
      // Fetch the full platform profile from backend
      getToken().then((token) => {
        dispatch(fetchCurrentUser(token));
      }).catch(err => {
        syncedRef.current = false;
        console.error("Failed to get token", err);
      });
    }

    if (!isSignedIn && syncedRef.current) {
      // User signed out — clear Redux state and localStorage
      dispatch(clearUser());
      if (typeof window !== "undefined") {
        localStorage.removeItem("userInfo");
      }
      syncedRef.current = false;
    }
  }, [isSignedIn, isLoaded, dispatch]);

  return null; // Renders nothing — side-effects only
}

function InnerApp({ Component, pageProps }) {
  const dispatch = useDispatch();
  const router = useRouter();

const { siteSettings: settings, isLoading: loading, error } = useSelector(
  (state) => state.settings
);

  useEffect(() => {
    dispatch(fetchSiteSettings());
  }, [dispatch]);


  const isMaintenance = !!settings?.advanced?.maintenanceMode;

  // If maintenance mode is ON and we’re not already on /maintenance,show the MaintenancePage
  if (isMaintenance && router.pathname !== "/maintenance") {
    return <MaintenancePage />;
  }

  return <Component {...pageProps} />;
}

import { ClerkProvider } from "@clerk/nextjs";

function MyApp({ Component, ...rest }) {
  const { store, props } = wrapper.useWrappedStore(rest);
  const { pageProps, router } = props;
  const isVendorRoute = router.pathname.startsWith("/vendor");

  return (
    <Provider store={store}>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=0" />
      </Head>
      <div className={inter.className}>
        <ClerkProvider 
          {...pageProps}
          appearance={{
            layout: {
              logoImageUrl: '/logo.png',
              applicationName: 'AbuadSupply'
            },
            variables: {
              colorPrimary: "#f97316", // Orange for primary actions
              colorText: "#1f2937",    // Dark gray text
              colorBackground: "#ffffff", // White background
              colorSuccess: "#22c55e", // Green for success/links
            },
            elements: {
              formButtonPrimary: "bg-orange-500 hover:bg-orange-600 text-white font-bold",
              footerActionLink: "text-green-600 hover:text-green-700 font-semibold",
            }
          }}
        >
          {isVendorRoute ? (
            <ErrorBoundary>
              <AuthSync />
              <InnerApp Component={Component} pageProps={pageProps} />
              <ToastContainer toastClassName="bg-white text-gray-900 shadow-xl rounded-lg border border-gray-100" />
            </ErrorBoundary>
          ) : (
            <SessionProvider session={pageProps.session}>
              <ErrorBoundary>
                <AuthSync />
                <InnerApp Component={Component} pageProps={pageProps} />
                <ToastContainer toastClassName="bg-white text-gray-900 shadow-xl rounded-lg border border-gray-100" />
              </ErrorBoundary>
            </SessionProvider>
          )}
        </ClerkProvider>
        <Analytics />
      </div>
    </Provider>
  );
}

export default MyApp;

