import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { useDispatch, useSelector } from "react-redux";
import { useAuth } from "@clerk/nextjs";
import { Home, Compass, Plus, Bell, User } from "lucide-react";
import { fetchUnreadNotificationsCount } from "@/redux/slices/socialSlice";

const HIDDEN_PREFIXES = [
  "/vendor",
  "/checkout",
  "/user/login",
  "/user/register",
  "/admin",
  "/order",
];

const MobileBottomNav = () => {
  const router = useRouter();
  const dispatch = useDispatch();
  const { isSignedIn } = useAuth();
  const { unreadNotifications } = useSelector((state) => state.social || {});
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted && isSignedIn) {
      dispatch(fetchUnreadNotificationsCount());
    }
  }, [mounted, isSignedIn, dispatch]);

  const pathname = router.pathname || "";
  if (HIDDEN_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return null;
  }

  const isHome = pathname === "/";
  const isSocial = pathname.startsWith("/social") && pathname !== "/social/create" && !pathname.startsWith("/social/profile");
  const isNotifications = pathname === "/user/notifications";
  const isProfile = pathname === "/social/profile" || pathname === "/user/profile";

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-gray-200 pb-[env(safe-area-inset-bottom)] shadow-[0_-2px_10px_rgba(0,0,0,0.04)]"
    >
      <div className="flex items-center justify-around h-14 px-2">
        <Link
          href="/"
          className={`flex flex-col items-center justify-center min-w-[52px] min-h-[44px] text-[10px] font-medium transition-colors ${
            isHome ? "text-emerald-600" : "text-gray-600 hover:text-gray-900"
          }`}
        >
          <Home size={20} strokeWidth={isHome ? 2.4 : 1.9} />
          <span className="mt-0.5">Home</span>
        </Link>

        <Link
          href="/social"
          className={`flex flex-col items-center justify-center min-w-[52px] min-h-[44px] text-[10px] font-medium transition-colors ${
            isSocial ? "text-emerald-600" : "text-gray-600 hover:text-gray-900"
          }`}
        >
          <Compass size={20} strokeWidth={isSocial ? 2.4 : 1.9} />
          <span className="mt-0.5">Social</span>
        </Link>

        <Link
          href="/social/create"
          aria-label="Create post"
          className="flex items-center justify-center -mt-4 w-12 h-12 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg border-4 border-white transition-transform active:scale-95"
        >
          <Plus size={24} strokeWidth={2.5} />
        </Link>

        <Link
          href={isSignedIn ? "/user/notifications" : "/user/login"}
          className={`relative flex flex-col items-center justify-center min-w-[52px] min-h-[44px] text-[10px] font-medium transition-colors ${
            isNotifications ? "text-emerald-600" : "text-gray-600 hover:text-gray-900"
          }`}
        >
          <div className="relative">
            <Bell size={20} strokeWidth={isNotifications ? 2.4 : 1.9} />
            {mounted && unreadNotifications > 0 && (
              <span className="absolute -top-1.5 -right-2 bg-red-600 text-white text-[9px] font-bold rounded-full min-w-[16px] h-4 px-1 flex items-center justify-center">
                {unreadNotifications > 99 ? "99+" : unreadNotifications}
              </span>
            )}
          </div>
          <span className="mt-0.5">Alerts</span>
        </Link>

        <Link
          href={isSignedIn ? "/social/profile" : "/user/login"}
          className={`flex flex-col items-center justify-center min-w-[52px] min-h-[44px] text-[10px] font-medium transition-colors ${
            isProfile ? "text-emerald-600" : "text-gray-600 hover:text-gray-900"
          }`}
        >
          <User size={20} strokeWidth={isProfile ? 2.4 : 1.9} />
          <span className="mt-0.5">Profile</span>
        </Link>
      </div>
    </nav>
  );
};

export default MobileBottomNav;
