import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

// Routes that require sign-in
const protectedRoutes = [
  /^\/user\/profile/,
  /^\/user\/orders/,
  /^\/user\/inbox/,
  /^\/user\/wallet/,
  /^\/user\/notifications/,
  /^\/user\/disputes/,
  /^\/user\/track-order/,
  /^\/checkout/,
  /^\/place-order/
];
const isProtectedUserRoute = (req) => protectedRoutes.some(regex => regex.test(req.nextUrl.pathname));

// Vendor routes are protected by their own custom cookie-based auth in withVendorAuth
// They should NOT be gated by Clerk.

export default clerkMiddleware(async (auth, req) => {
  const url = req.nextUrl.clone();
  const pathname = url.pathname;

  // Check if this is a protected user route
  if (isProtectedUserRoute(req)) {
    const { userId } = await auth();
    if (!userId) {
      // Redirect to login preserving intended destination
      const loginUrl = new URL(`/user/login?next=${encodeURIComponent(pathname)}`, req.url);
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
