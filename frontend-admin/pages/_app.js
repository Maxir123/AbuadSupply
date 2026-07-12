import React, { useEffect, useRef } from 'react';
import { Provider, useDispatch, useSelector } from 'react-redux';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import '../styles/globals.css';
import { wrapper } from '@/redux/store';
import { ThemeProvider } from "@/components/theme-provider";
import { useAuth } from "@clerk/nextjs";

import { ClerkProvider } from "@clerk/nextjs";
import { fetchCurrentAdmin, clearAdminUser } from "@/redux/adminSlice";

/**
 * AdminAuthSync — watches the Clerk session and auto-populates Redux
 * with the admin's profile from /api/admin/me after every Clerk login.
 *
 * Key difference from user auth:
 * - Admin accounts are PRE-CREATED in MongoDB (not auto-created)
 * - If fetchCurrentAdmin fails (Clerk user is not an admin), Redux stays empty
 *   and the withAdminAuth HOC redirects them away from protected admin pages
 */
function AdminAuthSync() {
  const { isSignedIn, isLoaded } = useAuth();
  const dispatch = useDispatch();
  const { adminInfo } = useSelector((state) => state.admin);
  const syncedRef = useRef(false);

  useEffect(() => {
    if (!isLoaded) return;

    if (isSignedIn && !syncedRef.current) {
      dispatch(fetchCurrentAdmin());
      syncedRef.current = true;
    }

    if (!isSignedIn && syncedRef.current) {
      dispatch(clearAdminUser());
      if (typeof window !== 'undefined') {
        localStorage.removeItem('adminInfo');
      }
      syncedRef.current = false;
    }
  }, [isSignedIn, isLoaded, dispatch]);

  return null;
}

function MyApp({ Component, pageProps }) {
  const { store } = wrapper.useWrappedStore(pageProps);

  return (
    <ClerkProvider 
      {...pageProps}
      appearance={{
        variables: {
          colorPrimary: "#f97316",
          colorText: "#1f2937",
          colorBackground: "#ffffff",
          colorSuccess: "#22c55e",
        },
        elements: {
          card: "bg-white shadow-xl rounded-xl",
          formButtonPrimary: "bg-orange-500 hover:bg-orange-600 text-white font-bold",
          footerActionLink: "text-green-600 hover:text-green-700 font-semibold",
        }
      }}
    >
      <Provider store={store}>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <AdminAuthSync />
          <Component {...pageProps} />
          <ToastContainer />
        </ThemeProvider>
      </Provider>
    </ClerkProvider>
  );
}

export default MyApp;
