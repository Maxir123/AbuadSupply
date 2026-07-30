import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useDispatch, useSelector } from "react-redux";
import { useRouter } from "next/router";
import InlineAlert from "@/components/common/InlineAlert";
import { useTheme } from "next-themes";
import {
  Bell,
  Search,
  Menu,
  Sun,
  Moon,
  LogOut,
  User,
  Settings
} from "lucide-react";
import {
  fetchAdminNotificationCount,
  fetchAdminNotifications,
  markNotificationAsRead,
  clearAdminUser,
  deleteAdminNotification,
} from "@/redux/adminSlice";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";

import DashboardSideBar from "./DashboardSidebar";

const DashboardHeader = () => {
  const dispatch = useDispatch();
  const router = useRouter();
  const { setTheme, theme } = useTheme();

  const { adminInfo, notificationCount, notifications } = useSelector(
    (state) => state.admin
  );
  const [alert, setAlert] = useState(null);

  useEffect(() => {
    dispatch(fetchAdminNotificationCount());
  }, [dispatch]);

  const handleAdminLogout = async () => {
    try {
      dispatch(clearAdminUser());
      if (typeof window !== "undefined" && window.Clerk) {
        await window.Clerk.signOut({ redirectUrl: '/auth/login' });
      } else {
        router.push('/auth/login');
      }
      setAlert({ type: "success", message: "Logged out" });
    } catch (error) {
      setAlert({ type: "error", message: "Logout failed" });
    }
  };

  const handleNotificationsOpen = async (isOpen) => {
    if (isOpen) {
      const result = await dispatch(fetchAdminNotifications());
      const unread = result?.payload?.filter((n) => !n.isRead) || [];
      await Promise.all(
        unread.map((n) => dispatch(markNotificationAsRead(n._id)))
      );
      dispatch(fetchAdminNotificationCount());
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b border-border select-none">
      {alert && (
        <div className="absolute top-full left-0 right-0 z-50">
          <InlineAlert type={alert.type} message={alert.message} onClose={() => setAlert(null)} />
        </div>
      )}
      <div className="flex h-12 md:h-14 items-center px-3 sm:px-4 md:px-6 gap-2 justify-between">
        {/* Left */}
        <div className="flex items-center gap-2">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden h-9 w-9 shrink-0 p-0 text-foreground">
                <Menu className="h-5 w-5" />
                <span className="sr-only">Toggle Menu</span>
              </Button>
            </SheetTrigger>
            
            {/* ── Fixed: Added bg-card, widened to 280px, and added accessibility Title ── */}
            <SheetContent side="left" className="p-0 w-[280px] sm:w-[300px] border-r bg-card">
              <SheetTitle className="sr-only">Admin Navigation Menu</SheetTitle>
              
              {/* ── Fixed: Passed isMobile={true} so the sidebar shows up! ── */}
              <DashboardSideBar active={null} isMobile={true} />
            </SheetContent>
          </Sheet>

          {/* Search – grows on larger screens */}
          <div className="hidden sm:flex items-center">
            <Button variant="outline" className="h-8 md:h-9 text-xs md:text-sm px-2.5 md:px-3 justify-start text-muted-foreground border-border bg-muted/40 hover:bg-muted rounded-lg">
              <Search className="mr-2 h-3.5 w-3.5 md:h-4 md:w-4" />
              <span>Search...</span>
              <kbd className="ml-2 inline-flex h-5 select-none items-center gap-0.5 rounded border border-border bg-background px-1 font-mono text-[10px] font-medium text-muted-foreground">
                ⌘K
              </kbd>
            </Button>
          </div>
        </div>

        {/* Right */}
        <div className="flex items-center gap-1 sm:gap-1.5">
          {/* Theme Toggle */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            className="h-8 w-8 md:h-9 md:w-9 text-muted-foreground hover:text-foreground p-0 rounded-full"
          >
            <Sun className="h-4 w-4 md:h-5 md:w-5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
            <Moon className="absolute h-4 w-4 md:h-5 md:w-5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
            <span className="sr-only">Toggle theme</span>
          </Button>

          {/* Notifications */}
          <DropdownMenu onOpenChange={handleNotificationsOpen}>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="relative h-8 w-8 md:h-9 md:w-9 text-muted-foreground hover:text-foreground p-0 rounded-full">
                <Bell className="h-4 w-4 md:h-5 md:w-5" />
                {notificationCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-destructive opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-destructive"></span>
                  </span>
                )}
                <span className="sr-only">Notifications</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-72 sm:w-80">
              <DropdownMenuLabel className="text-xs sm:text-sm font-semibold">Notifications</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <div className="max-h-72 overflow-y-auto">
                {notifications?.length > 0 ? (
                  notifications.map((n) => (
                    <DropdownMenuItem key={n._id} className="flex flex-col items-start gap-1 p-2.5 cursor-pointer">
                      <div className="flex justify-between w-full">
                        <span className="text-xs sm:text-sm font-medium leading-none">{n.title || "Alert"}</span>
                        <span className="text-[10px] text-muted-foreground">now</span>
                      </div>
                      <span className="text-xs text-muted-foreground line-clamp-2">{n.message}</span>
                    </DropdownMenuItem>
                  ))
                ) : (
                  <div className="p-4 text-center text-xs text-muted-foreground">
                    No new notifications
                  </div>
                )}
              </div>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* User Profile */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="relative h-8 w-8 md:h-9 md:w-9 rounded-full p-0 ml-1">
                <Avatar className="h-8 w-8 md:h-9 md:w-9 border border-border">
                  <AvatarImage src={adminInfo?.avatar?.url} alt={adminInfo?.name || "Admin"} />
                  <AvatarFallback className="bg-primary/10 text-xs sm:text-sm font-bold text-primary">AD</AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="end" forceMount>
              <DropdownMenuLabel className="font-normal p-2">
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-semibold leading-none">{adminInfo?.name || "Admin"}</p>
                  <p className="text-xs leading-none text-muted-foreground truncate">
                    {adminInfo?.email || "admin@abuadsupply.com"}
                  </p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => router.push("/settings")} className="text-xs sm:text-sm py-2 cursor-pointer">
                <Settings className="mr-2 h-4 w-4" />
                <span>Settings</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => router.push("/profile")} className="text-xs sm:text-sm py-2 cursor-pointer">
                <User className="mr-2 h-4 w-4" />
                <span>Profile</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleAdminLogout} className="text-xs sm:text-sm py-2 text-destructive focus:bg-destructive/10 focus:text-destructive cursor-pointer">
                <LogOut className="mr-2 h-4 w-4" />
                <span>Log out</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
};

export default DashboardHeader;