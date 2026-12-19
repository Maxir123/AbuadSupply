import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import { useAuth } from "@clerk/nextjs";
import Image from "next/image";

import { 
  User, ChevronDown, MessageSquare, LogOut, Search,
  CreditCard, Navigation, Gavel, Wallet, RefreshCcw, ShoppingBag, 
  MapPin, Lock, Bell, Star, Users, Menu, Store
} from "lucide-react";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";

// ─── Centralized Navigation Configuration ─────────────────────────────────────
const NAV_GROUPS = [
  {
    title: 'My Profile',
    items: [
      { id: 'account', label: 'Account Information', link: '/user/profile', icon: User },
      { id: 'social-profile', label: 'My Social Profile', link: '/social/profile', icon: Users },
      { id: 'address', label: 'Delivery Address', link: '/user/address', icon: MapPin },
      { id: 'password', label: 'Change Password', link: '/user/change-password', icon: Lock },
    ],
  },
  {
    title: 'My Orders',
    items: [
      { id: 'orders-list', label: 'Orders', link: '/user/orders', icon: ShoppingBag },
      { id: 'track', label: 'Track Orders', link: '/user/orders/track-order', icon: Navigation },
    ],
  },
  {
    title: 'Support & Reviews',
    items: [
      { id: 'reviews-list', label: 'Pending Reviews', link: '/user/reviews', icon: MessageSquare },

      { id: 'disputes', label: 'Disputes', link: '/user/disputes', icon: Gavel },
      { id: 'notifications', label: 'Notifications', link: '/user/notifications', icon: Bell },
    ],
  },
  {
    title: 'Payments',
    items: [
      { id: 'payment-methods', label: 'Payment Methods', link: '/user/payment-method', icon: CreditCard },
      { id: 'wallet', label: 'My Wallet', link: '/user/wallet', icon: Wallet },
    ],
  },
];

const ProfileSideBar = ({ active }) => {
  const router = useRouter();
  const { userInfo } = useSelector((state) => state.user);
  const { signOut } = useAuth();

  const [searchTerm, setSearchTerm] = useState('');
  const [openGroups, setOpenGroups] = useState({});
  const [sheetOpen, setSheetOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setSheetOpen(false);
  }, [router.asPath]);

  const isVendor = userInfo?.vendorStatus === "approved" || userInfo?.role === "vendor";

  const dynamicNavGroups = React.useMemo(() => {
    const groups = [...NAV_GROUPS];
    if (isVendor) {
      groups.push({
        title: 'Vendor Account',
        items: [
          { id: 'vendor-dashboard', label: 'Vendor Dashboard', link: '/vendor/dashboard', icon: Store },
        ],
      });
    }
    return groups;
  }, [isVendor]);

  // ─── Smart Auto-Expand Logic ────────────────────────────────────────────────
  useEffect(() => {
    setOpenGroups((prev) => {
      const nextState = { ...prev };

      dynamicNavGroups.forEach((group, index) => {
        const hasActiveItem = group.items.some(
          (item) => item.id === active || router.pathname.startsWith(item.link)
        );

        if (searchTerm !== "") {
          const hasSearchMatch = group.items.some((item) =>
            item.label.toLowerCase().includes(searchTerm.toLowerCase())
          );
          if (hasSearchMatch) nextState[index] = true;
        } else if (hasActiveItem) {
          nextState[index] = true;
        } else if (prev[index] === undefined) {
          nextState[index] = index < 2;
        }
      });

      return nextState;
    });
  }, [active, router.pathname, searchTerm, dynamicNavGroups]);

  const toggleGroup = useCallback((index) => {
    setOpenGroups((prev) => ({ ...prev, [index]: !prev[index] }));
  }, []);

  const logoutHandler = async () => {
    try {
      await signOut();
      toast.success('Logged out successfully');
      router.push('/user/login');
    } catch (error) {
      toast.error('Failed to log out. Please try again.');
    }
  };

  const filteredGroups = dynamicNavGroups.map((group) => ({
    ...group,
    items: group.items.filter((item) =>
      item.label.toLowerCase().includes(searchTerm.toLowerCase())
    ),
  })).filter((group) => group.items.length > 0);

  // ─── FIX: Changed from a React Component to a direct Render Function ────────
  // This prevents React from destroying and recreating the DOM on state changes,
  // keeping the scrollbar position exactly where you left it!
  const renderSidebarContent = (isMobileView) => {
    const textVisibilityClass = isMobileView ? "block" : "hidden lg:block";

    return (
      <div className="flex flex-col h-full w-full overflow-hidden bg-white select-none">
        {/* Profile Header */}
        <div className={`p-4 lg:p-5 border-b border-gray-100 shrink-0 ${!isMobileView && 'flex justify-center lg:justify-start'}`}>
          <div className="flex items-center gap-3">
            {userInfo?.avatar?.url ? (
              <Image
                src={userInfo.avatar.url}
                alt="User avatar"
                width={40}
                height={40}
                className="w-9 h-9 lg:w-10 lg:h-10 rounded-full object-cover border-2 border-gray-200 shrink-0"
              />
            ) : (
              <div className="w-9 h-9 lg:w-10 lg:h-10 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white font-bold text-sm shadow-sm shrink-0">
                {userInfo?.name?.[0]?.toUpperCase() || userInfo?.email?.[0]?.toUpperCase() || "U"}
              </div>
            )}
            
            <div className={`${textVisibilityClass} min-w-0`}>
              <h3 className="font-bold text-slate-800 text-sm truncate">
                {userInfo?.name || "User Account"}
              </h3>
              <span className="text-[11px] text-slate-400 truncate block font-normal">
                {userInfo?.email || 'account@example.com'}
              </span>
            </div>
          </div>
        </div>

        {/* Search Bar */}
        <div className={`px-3 py-2 shrink-0 ${textVisibilityClass}`}>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-5 md:h-4 w-5 md:w-4 pointer-events-none" />
            <Input
              type="text"
              placeholder="Search menu..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 h-8.5 text-sm md:text-xs bg-gray-50 border-gray-200 rounded-xl focus-visible:ring-1 focus-visible:ring-blue-500 transition-all placeholder:text-gray-400"
            />
          </div>
        </div>

        {/* Scrollable Accordion Area */}
        <div className="flex-1 overscroll-contain min-h-0 overflow-y-auto px-2 lg:px-3 py-2 space-y-3 lg:space-y-4 no-scrollbar" style={{ WebkitOverflowScrolling: 'touch' }}>
          {filteredGroups.length > 0 ? (
            filteredGroups.map((group, groupIndex) => {
              const isOpen = openGroups[groupIndex] || isMobileView;

              return (
                <Collapsible
                  key={group.title}
                  open={isOpen}
                  onOpenChange={() => toggleGroup(groupIndex)}
                  className="space-y-1"
                >
                  <CollapsibleTrigger 
                    className={`flex items-center justify-between w-full px-2 py-1.5 text-[11px] font-extrabold text-slate-400 uppercase tracking-wider hover:text-slate-600 transition-colors ${!isMobileView && 'justify-center lg:justify-between'}`}
                  >
                    <span className={textVisibilityClass}>{group.title}</span>
                    <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${textVisibilityClass} ${isOpen ? 'rotate-180 text-slate-600' : ''}`} />
                  </CollapsibleTrigger>
                  
                  <CollapsibleContent className="space-y-1 mt-1">
                    {group.items.map((item) => {
                      let isActive = active === item.id || router.pathname === item.link;
                      
                      if (!isActive) {
                        if (item.link === '/user/orders') {
                          // Highlight "Orders" for order details (/user/orders/[id]) but not for track-order
                          isActive = router.pathname.startsWith('/user/orders') && 
                                     !router.pathname.includes('track-order') &&
                                     !router.pathname.includes('refund-orders');
                        } else if (item.link !== '/user') {
                          // Generic fallback for others
                          isActive = router.pathname.startsWith(item.link);
                        }
                      }

                      const IconComponent = item.icon;

                      return (
                        <Link
                          key={item.id}
                          href={item.link}
                          onClick={() => { if (isMobileView) setSheetOpen(false); }}
                          className={`
                            relative flex items-center gap-3 px-2.5 py-2 rounded-xl transition-all duration-150 group
                            ${!isMobileView && 'justify-center lg:justify-start'}
                            ${isActive
                              ? "bg-blue-50 text-blue-700 shadow-2xs font-bold"
                              : "text-slate-600 hover:bg-gray-50 hover:text-slate-900 font-medium"
                            }
                          `}
                        >
                          {isActive && (
                            <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-blue-600 rounded-r-full" />
                          )}
                          <IconComponent
                            size={18}
                            className={`shrink-0 transition-colors ${isActive ? "text-blue-600" : "text-slate-400 group-hover:text-slate-600"}`}
                          />
                          <span className={`text-xs lg:text-sm tracking-tight truncate ${textVisibilityClass} ${isActive ? "text-blue-700 font-bold" : "text-slate-600 group-hover:text-slate-900"}`}>
                            {item.label}
                          </span>
                        </Link>
                      );
                    })}
                  </CollapsibleContent>
                </Collapsible>
              );
            })
          ) : (
            <div className="text-center py-6 text-sm md:text-xs text-slate-400 font-medium">
              No matching sections found
            </div>
          )}
        </div>

        {/* Footer / Logout Button */}
        <div className={`mt-auto p-3 lg:p-4 border-t border-gray-100 shrink-0 ${!isMobileView && 'flex justify-center lg:justify-start'}`}>
          <button
            onClick={logoutHandler}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl bg-gray-50 hover:bg-red-50 text-slate-600 hover:text-red-600 transition-all duration-150 group ${!isMobileView && 'justify-center lg:justify-start'}`}
          >
            <LogOut size={18} className="text-slate-400 group-hover:text-red-500 transition-colors shrink-0" />
            <span className={`text-xs lg:text-sm font-bold ${textVisibilityClass}`}>Logout</span>
          </button>
        </div>
      </div>
    );
  };

  // ─── Render Structure ─────────────────────────────────────────────────────────
  return (
    <>
      {/* Desktop Sidebar Shell */}
      <aside className="hidden md:flex w-full h-full bg-white flex-col transition-all duration-300 overflow-hidden">
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Floating Trigger & Sheet */}
      {mounted && createPortal(
        <div className="md:hidden fixed bottom-5 right-5 z-50">
          <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
            <SheetTrigger asChild>
              <button 
                className="flex items-center justify-center w-12 h-12 bg-blue-600 text-white rounded-full shadow-lg hover:bg-blue-700 transition-transform active:scale-95 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                aria-label="Open navigation menu"
              >
                <Menu size={20} />
              </button>
            </SheetTrigger>
            
            <SheetContent side="right" className="w-[240px] p-0 flex flex-col bg-white border-l-0">
              <SheetTitle className="sr-only">User Account Navigation</SheetTitle>
              {renderSidebarContent(true)}
            </SheetContent>
          </Sheet>
        </div>,
        document.body
      )}
    </>
  );
};

export default ProfileSideBar;