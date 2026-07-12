// lib/withAdminAuth.js
import React, { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { useSelector } from "react-redux";
import { useAuth } from "@clerk/nextjs";
import hoistNonReactStatics from "hoist-non-react-statics";

const withAdminAuth = (Wrapped) => {
  const WrappedName = Wrapped.displayName || Wrapped.name || "Component";

  const WithAdminAuth = (props) => {
    const router = useRouter();
    const { isSignedIn, isLoaded } = useAuth();
    const { adminInfo, isLoading } = useSelector((state) => state.admin);
    const [isClient, setIsClient] = useState(false);

    useEffect(() => {
      setIsClient(true);
    }, []);

    useEffect(() => {
      if (!isClient || !isLoaded) return;

      // Not signed in at all — redirect to Clerk login
      if (!isSignedIn) {
        router.replace("/auth/login?reason=required");
        return;
      }

      // Signed in via Clerk but adminInfo failed to load (not an admin account)
      // Wait for loading to finish before deciding
      if (!isLoading && !adminInfo) {
        // Clear any stale storage
        try { localStorage.removeItem("adminInfo"); } catch {}
        router.replace("/auth/login?reason=not-admin");
      }
    }, [isClient, isLoaded, isSignedIn, adminInfo, isLoading, router]);

    if (!isClient || !isLoaded) {
      return <div className="p-6 text-center text-gray-500">Verifying session…</div>;
    }

    if (!isSignedIn || (!adminInfo && !isLoading)) return null;

    if (isLoading && !adminInfo) {
      return <div className="p-6 text-center text-gray-500">Loading admin profile…</div>;
    }

    return <Wrapped {...props} />;
  };

  WithAdminAuth.displayName = `withAdminAuth(${WrappedName})`;
  hoistNonReactStatics(WithAdminAuth, Wrapped);
  return WithAdminAuth;
};

export default withAdminAuth;
