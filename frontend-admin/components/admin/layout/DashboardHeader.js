import React, { useEffect } from "react";
import Link from "next/link";
import { useDispatch, useSelector } from "react-redux";
import { useRouter } from "next/router";
import { toast } from "react-toastify";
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
  logoutAdmin,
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
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import DashboardSideBar from "./DashboardSidebar";

import { useAuth } from "@clerk/nextjs";

const DashboardHeader = () => {
  const dispatch = useDispatch();
  const router = useRouter();
  const { setTheme, theme } = useTheme();
  const { signOut } = useAuth();

  const { adminInfo, notificationCount, notifications } = useSelector(
    (state) => state.admin
  );

  useEffect(() => {
    dispatch(fetchAdminNotificationCount());
  }, [dispatch]);

  const handleAdminLogout = async () => {
    try {
      await signOut();
      toast.success("Logged out");
      router.push("/auth/login");
    } catch {
      toast.error("Logout failed");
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
    <header className="sticky top-0 z-40 w-full bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b border-border">
      <div className="flex h-10 sm:h-11 items-center px-1.5 sm:px-2 gap-1 justify-between">
        {/* Left */}
        <div className="flex items-center gap-1">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="h-6 w-6 md:hidden shrink-0 p-0">
                <Menu className="h-3.5 w-3.5" />
                <span className="sr-only">Menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="p-0 w-56">
              <DashboardSideBar active={null} />
            </SheetContent>
          </Sheet>

          {/* Search – tiny */}
          <div className="hidden sm:flex items-center">
            <Button variant="outline" className="h-6 text-[8px] px-1.5 justify-start text-muted-foreground border-gray-200 rounded-lg">
              <Search className="mr-0.5 h-2.5 w-2.5" />
              Search...
              <kbd className="ml-1 inline-flex h-4 select-none items-center gap-0.5 rounded border bg-muted px-1 font-mono text-[6px] font-medium text-muted-foreground">
                ⌘K
              </kbd>
            </Button>
          </div>
        </div>

        {/* Right */}
        <div className="flex items-center gap-0.5">
          {/* Theme Toggle */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            className="h-6 w-6 text-muted-foreground p-0"
          >
            <Sun className="h-3.5 w-3.5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
            <Moon className="absolute h-3.5 w-3.5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
            <span className="sr-only">Toggle theme</span>
          </Button>

          {/* Notifications */}
          <DropdownMenu onOpenChange={handleNotificationsOpen}>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="relative h-6 w-6 text-muted-foreground p-0">
                <Bell className="h-3.5 w-3.5" />
                {notificationCount > 0 && (
                  <span className="absolute top-0.5 right-0.5 flex h-1.5 w-1.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-destructive opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-destructive"></span>
                  </span>
                )}
                <span className="sr-only">Notifications</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64">
              <DropdownMenuLabel className="text-[9px]">Notifications</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <div className="max-h-64 overflow-y-auto">
                {notifications?.length > 0 ? (
                  notifications.map((n) => (
                    <DropdownMenuItem key={n._id} className="flex flex-col items-start gap-0.5 p-1.5">
                      <div className="flex justify-between w-full">
                        <span className="text-[8px] font-medium">{n.title || "Alert"}</span>
                        <span className="text-[6px] text-muted-foreground">now</span>
                      </div>
                      <span className="text-[8px] text-muted-foreground">{n.message}</span>
                    </DropdownMenuItem>
                  ))
                ) : (
                  <div className="p-2 text-center text-[8px] text-muted-foreground">
                    No notifications
                  </div>
                )}
              </div>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* User Profile */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="relative h-6 w-6 rounded-full p-0 ml-0.5">
                <Avatar className="h-6 w-6">
                  <AvatarImage src={adminInfo?.avatar?.url} alt={adminInfo?.name || "Admin"} />
                  <AvatarFallback className="bg-primary/10 text-[8px] text-primary">AD</AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-48" align="end" forceMount>
              <DropdownMenuLabel className="font-normal p-1.5">
                <div className="flex flex-col space-y-0.5">
                  <p className="text-[9px] font-medium leading-none">{adminInfo?.name || "Admin"}</p>
                  <p className="text-[7px] leading-none text-muted-foreground">
                    {adminInfo?.email || "admin@abuadsupply.com"}
                  </p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => router.push("/settings")} className="text-[8px] px-1.5 py-1">
                <Settings className="mr-1 h-3 w-3" />
                <span>Settings</span>
              </DropdownMenuItem>
              <DropdownMenuItem className="text-[8px] px-1.5 py-1">
                <User className="mr-1 h-3 w-3" />
                <span>Profile</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleAdminLogout} className="text-[8px] px-1.5 py-1 text-destructive focus:bg-destructive/10 focus:text-destructive">
                <LogOut className="mr-1 h-3 w-3" />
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