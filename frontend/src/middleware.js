import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

// Routes that require sign-in
const isProtectedUserRoute = createRouteMatcher([
  "/user/profile(.*)",
  "/user/orders(.*)",
  "/user/inbox(.*)",
  "/user/wallet(.*)",
  "/user/notifications(.*)",
  "/user/returns(.*)",
  "/user/disputes(.*)",
  "/user/track-order(.*)",
  "/checkout(.*)",
  "/place-order(.*)",
]);

// Vendor routes require sign-in
const isVendorRoute = createRouteMatcher([
  "/vendor/dashboard(.*)",
  "/vendor/orders(.*)",
  "/vendor/products(.*)",
  "/vendor/create-product(.*)",
  "/vendor/settings(.*)",
  "/vendor/analytics(.*)",
  "/vendor/returns(.*)",
  "/vendor/disputes(.*)",
  "/vendor/inbox(.*)",
  "/vendor/withdraw(.*)",
]);

export default clerkMiddleware(async (auth, req) => {
  const url = req.nextUrl.clone();
  const pathname = url.pathname;

  // Check if this is a protected route
  if (isProtectedUserRoute(req) || isVendorRoute(req)) {
    const { userId } = await auth();
    if (!userId) {
      // Redirect to login preserving intended destination
      const loginUrl = isVendorRoute(req)
        ? new URL(`/vendor/login?next=${encodeURIComponent(pathname)}`, req.url)
        : new URL(`/user/login?next=${encodeURIComponent(pathname)}`, req.url);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};
