// src/lib/withUserAuth.js
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useAuth } from "@clerk/nextjs";

const withUserAuth = (WrappedComponent) => {
  const WrappedName =
    WrappedComponent.displayName || WrappedComponent.name || "Component";

  const WithUserAuth = (props) => {
    const router = useRouter();
    const { isSignedIn, isLoaded } = useAuth();
    const { userInfo } = useSelector((state) => state.user);
    const [isClient, setIsClient] = useState(false);

    // avoid hydration mismatch
    useEffect(() => {
      setIsClient(true);
    }, []);

    useEffect(() => {
      if (!isClient || !isLoaded) return;

      // Redirect to login if Clerk says user is NOT signed in
      if (!isSignedIn) {
        router.replace("/user/login");
      }
    }, [isClient, isLoaded, isSignedIn, router]);

    if (!isClient || !isLoaded) return null;

    // Only render if Clerk confirms the user is signed in
    // (userInfo will populate shortly after AuthSync fires)
    return isSignedIn ? <WrappedComponent {...props} /> : null;
  };

  WithUserAuth.displayName = `withUserAuth(${WrappedName})`;
  return WithUserAuth;
};

export default withUserAuth;
