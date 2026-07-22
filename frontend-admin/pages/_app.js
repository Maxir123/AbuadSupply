import React, { useEffect, useRef } from 'react';
import { Provider, useDispatch, useSelector } from 'react-redux';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import '../styles/globals.css';
import { wrapper } from '@/redux/store';
import { ThemeProvider, useTheme } from "next-themes";
import { useRouter } from 'next/router';
import { ClerkProvider, useAuth } from "@clerk/nextjs";
import { dark } from "@clerk/themes";

import { fetchCurrentAdmin, clearAdminUser, setAdminLoading } from "@/redux/adminSlice";
import ErrorBoundary from "@/components/common/ErrorBoundary";

/**
 * AdminAuthSync — watches the Clerk session and auto-populates Redux
 * with the admin's profile from /api/admin/me after every Clerk login.
 */
function AdminAuthSync() {
  const { isSignedIn, isLoaded } = useAuth();
  const dispatch = useDispatch();
  const { adminInfo } = useSelector((state) => state.admin);
  const syncedRef = useRef(false);

  useEffect(() => {
    if (!isLoaded) return;

    if (isSignedIn && !syncedRef.current) {
      const syncAdmin = async () => {
        try {
          dispatch(setAdminLoading(true)); // PREVENT RACE CONDITION
          const clerkToken = await window.Clerk.session.getToken();
          dispatch(fetchCurrentAdmin(clerkToken));
          syncedRef.current = true;
        } catch (error) {
          console.error("Failed to get Clerk token for admin sync", error);
        }
      };
      syncAdmin();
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

/**
 * Wraps Clerk in ThemeProvider so Clerk's baseTheme matches the app's theme
 */
const publicPages = ['/auth/login', '/auth/register'];

function AuthGuard({ children }) {
  const { isLoaded, isSignedIn } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoaded && !isSignedIn && !publicPages.includes(router.pathname)) {
      router.replace('/auth/login?next=' + encodeURIComponent(router.asPath));
    }
  }, [isLoaded, isSignedIn, router.pathname, router.asPath]);

  if (!isLoaded) return null;

  if (publicPages.includes(router.pathname)) {
    return <>{children}</>;
  }

  if (!isSignedIn) {
    return null; // Return null while redirecting
  }

  return <>{children}</>;
}

function ClerkThemeWrapper({ children, pageProps }) {
  const { resolvedTheme } = useTheme();

  return (
    <ClerkProvider 
      {...pageProps}
      appearance={{
        baseTheme: resolvedTheme === "dark" ? dark : undefined,
        layout: {
          logoImageUrl: '/logo.png',
          applicationName: 'AbuadSupply Admin'
        },
        variables: {
          colorPrimary: "#f97316", // Orange for primary actions
          colorSuccess: "#22c55e", // Green for success/links
        },
        elements: {
          formButtonPrimary: "bg-orange-500 hover:bg-orange-600 text-white font-bold",
          footerActionLink: "text-green-600 hover:text-green-700 font-semibold",
        }
      }}
    >
      <AdminAuthSync />
      <AuthGuard>{children}</AuthGuard>
    </ClerkProvider>
  );
}

function MyApp({ Component, pageProps }) {
  const { store } = wrapper.useWrappedStore(pageProps);

  return (
    <Provider store={store}>
      <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
        <ClerkThemeWrapper pageProps={pageProps}>
          <ErrorBoundary>
            <Component {...pageProps} />
            <ToastContainer />
          </ErrorBoundary>
        </ClerkThemeWrapper>
      </ThemeProvider>
    </Provider>
  );
}

export default MyApp;
