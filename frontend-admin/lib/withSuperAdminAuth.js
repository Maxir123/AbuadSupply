/**
 * withSuperAdminAuth.js
 *
 * HOC for superadmin-only pages. Mirrors withAdminAuth.js exactly, then adds
 * one extra check: if adminInfo has resolved but role !== "superadmin", redirect
 * to /dashboard.
 *
 * Loading state is handled carefully to avoid the profile-loading race:
 *   - While Clerk is initializing (!isLoaded) — render loading state, no redirect.
 *   - While adminInfo hasn't resolved yet (isLoading || !adminInfo) — render loading
 *     state, no redirect. This prevents a premature kick-to-dashboard before the
 *     admin profile fetch completes.
 *   - Only once isLoaded && !isLoading && adminInfo is confirmed to have resolved
 *     do we evaluate the role and redirect if needed.
 */
import React, { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { useSelector } from "react-redux";
import { useAuth } from "@clerk/nextjs";
import hoistNonReactStatics from "hoist-non-react-statics";

const withSuperAdminAuth = (Wrapped) => {
  const WrappedName = Wrapped.displayName || Wrapped.name || "Component";

  const WithSuperAdminAuth = (props) => {
    const router = useRouter();
    const { isSignedIn, isLoaded } = useAuth();
    // Read from admin slice — adminInfo.role is what we check
    const { adminInfo, isProfileLoaded } = useSelector((state) => state.admin);
    const [isClient, setIsClient] = useState(false);

    // Hydration guard — never run auth logic on the server
    useEffect(() => {
      setIsClient(true);
    }, []);

    useEffect(() => {
      if (!isClient || !isLoaded) return; // Still initializing — wait

      // Not signed in at all
      if (!isSignedIn) {
        router.replace("/auth/login?reason=required");
        return;
      }

      // Signed in but adminInfo is still loading — wait before deciding anything.
      // This is the race-condition fix: do not redirect until we know the outcome.
      if (!isProfileLoaded) return;

      // adminInfo has resolved to null — not an admin at all
      if (!adminInfo) {
        console.log("[withSuperAdminAuth] TRIGGERING NOT-ADMIN REDIRECT:", { isProfileLoaded, adminInfo, isSignedIn, isLoaded });
        try { localStorage.removeItem("adminInfo"); } catch {}
        router.replace("/auth/login?reason=not-admin");
        return;
      }

      // adminInfo resolved but role is not superadmin — redirect to regular dashboard
      if (adminInfo.role !== "superadmin") {
        router.replace("/dashboard");
      }
    }, [isClient, isLoaded, isSignedIn, adminInfo, isProfileLoaded, router]);

    // ── Render guards ──────────────────────────────────────────────────────────

    // SSR / Clerk not yet initialised
    if (!isClient || !isLoaded) {
      return <div className="p-6 text-center text-gray-500">Verifying session…</div>;
    }

    // Not signed in
    if (!isSignedIn) return null;

    // adminInfo is loading (profile fetch in flight)
    if (!isProfileLoaded && !adminInfo) {
      return <div className="p-6 text-center text-gray-500">Loading admin profile…</div>;
    }

    // adminInfo resolved to null (not an admin)
    if (!adminInfo) return null;

    // adminInfo resolved but wrong role — redirect is in-flight, show nothing
    if (adminInfo.role !== "superadmin") {
      return <div className="p-6 text-center text-gray-500">Redirecting…</div>;
    }

    // All checks passed — render the protected page
    return <Wrapped {...props} />;
  };

  WithSuperAdminAuth.displayName = `withSuperAdminAuth(${WrappedName})`;
  hoistNonReactStatics(WithSuperAdminAuth, Wrapped);
  return WithSuperAdminAuth;
};

export default withSuperAdminAuth;
