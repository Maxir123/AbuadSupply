import React, { useState, useEffect } from 'react';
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
  MapPin, Lock, Bell, Star, Users, Menu
} from "lucide-react";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";

const NAV_GROUPS = [
  {
    title: 'My Profile',
    items: [
      { id: 'account', label: 'Account Information', link: '/user/profile', icon: User },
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
      { id: 'returns', label: 'Returns', link: '/user/returns', icon: RefreshCcw },
      { id: 'disputes', label: 'Disputes', link: '/user/disputes', icon: Gavel },
      { id: 'notifications', label: 'Notifications', link: '/user/notifications', icon: Bell },
    ],
  },
  {
    title: 'Rewards & Referrals',
    items: [
      { id: 'loyalty', label: 'My Loyalty', link: '/user/loyalty', icon: Star },
      { id: 'referrals', label: 'Referrals', link: '/user/referrals', icon: Users },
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

  // Close sheet on route change automatically
  useEffect(() => {
    setSheetOpen(false);
  }, [router.asPath]);

  // Initialize open groups – expand groups that contain active item or are early groups
  useEffect(() => {
    const initialGroups = {};
    NAV_GROUPS.forEach((group, index) => {
      const hasActive = group.items.some(item => item.id === active);
      initialGroups[index] = hasActive || index < 2 || searchTerm !== "";
    });
    setOpenGroups(initialGroups);
  }, [active, searchTerm]);

  const toggleGroup = (index) => {
    setOpenGroups(prev => ({ ...prev, [index]: !prev[index] }));
  };

  const logoutHandler = async () => {
    await signOut();
    toast.success('Logged out successfully');
    router.push('/user/login');
  };

  const filteredGroups = NAV_GROUPS.map(group => ({
    ...group,
    items: group.items.filter(item => item.label.toLowerCase().includes(searchTerm.toLowerCase()))
  })).filter(group => group.items.length > 0);

  // ─── Inner component for sidebar content (shared between desktop and mobile) ───
  const SidebarInnerContent = ({ isMobileView }) => {
    const textVisibilityClass = isMobileView ? "block" : "hidden 800px:block";

    return (
      <div className={`flex flex-col h-full ${isMobileView ? 'w-full bg-white pt-6' : ''}`}>
        {/* User profile summary */}
        <div className={`p-5 border-b border-gray-100/80 mb-2 ${isMobileView ? '' : 'flex justify-center 800px:justify-start'}`}>
          <div className="flex items-center gap-3">
            {userInfo?.avatar?.url ? (
              <Image
                src={userInfo.avatar.url}
                alt="avatar"
                width={40}
                height={40}
                className="w-10 h-10 rounded-full object-cover border-2 border-gray-200 flex-shrink-0"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-500 to-indigo-500 flex items-center justify-center text-white font-bold text-sm shadow-md flex-shrink-0">
                {userInfo?.name?.[0]?.toUpperCase() || userInfo?.email?.[0]?.toUpperCase() || "U"}
              </div>
            )}
            <div className={`${textVisibilityClass} min-w-0`}>
              <h3 className="font-semibold text-gray-800 text-sm truncate">
                {userInfo?.name || "User Account"}
              </h3>
              <span className="text-[10px] text-gray-500 truncate block">
                {userInfo?.email || 'account@example.com'}
              </span>
            </div>
          </div>
        </div>

        {/* Search */}
        <div className={`px-4 py-2 ${textVisibilityClass}`}>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              type="text"
              placeholder="Search..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 h-9 text-sm bg-gray-50/50 border-gray-200 rounded-lg focus-visible:ring-1 focus-visible:ring-blue-500 transition-all"
            />
          </div>
        </div>

        {/* Navigation items */}
        <div className="flex-grow overflow-y-auto px-3 py-2 space-y-4 no-scrollbar">
          {filteredGroups.length > 0 ? (
            filteredGroups.map((group, groupIndex) => (
              <Collapsible
                key={group.title}
                open={openGroups[groupIndex] || isMobileView}
                onOpenChange={() => toggleGroup(groupIndex)}
                className="space-y-1"
              >
                <CollapsibleTrigger className={`flex items-center justify-between w-full px-2 py-2 text-xs font-semibold text-gray-400 uppercase tracking-wider hover:text-gray-600 transition-colors ${!isMobileView && 'justify-center 800px:justify-between'}`}>
                  <span className={textVisibilityClass}>{group.title}</span>
                  <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${textVisibilityClass} ${(openGroups[groupIndex] || isMobileView) ? 'rotate-180' : ''}`} />
                </CollapsibleTrigger>
                
                <CollapsibleContent className="space-y-1 mt-1">
                  {group.items.map((item) => {
                    const isActive = active === item.id;
                    const IconComponent = item.icon;

                    return (
                      <Link
                        key={item.id}
                        href={item.link}
                        onClick={() => { if (isMobileView) setSheetOpen(false) }}
                        className={`
                          relative flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group
                          ${!isMobileView && 'justify-center 800px:justify-start'}
                          ${isActive
                            ? "bg-blue-50 text-blue-700 shadow-sm font-semibold"
                            : "text-gray-600 hover:bg-gray-100/80 hover:text-gray-900 font-medium"
                          }
                        `}
                      >
                        {isActive && (
                          <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-blue-600 rounded-r-full" />
                        )}
                        <IconComponent
                          size={20}
                          className={`flex-shrink-0 transition-colors ${isActive ? "text-blue-600" : "text-gray-500 group-hover:text-gray-700"}`}
                        />
                        <span className={`
                          text-[14px] tracking-wide ${textVisibilityClass}
                          ${isActive ? "text-blue-700" : "text-gray-600 group-hover:text-gray-900"}
                        `}>
                          {item.label}
                        </span>
                      </Link>
                    );
                  })}
                </CollapsibleContent>
              </Collapsible>
            ))
          ) : (
            <div className="text-center py-4 text-xs text-gray-400">No matches found</div>
          )}
        </div>

        {/* Logout */}
        <div className={`p-4 border-t border-gray-100/80 mt-auto ${!isMobileView && 'flex justify-center 800px:justify-start'}`}>
          <button
            onClick={logoutHandler}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-gray-50 hover:bg-red-50 text-gray-600 hover:text-red-600 transition-all duration-200 group ${!isMobileView && 'justify-center 800px:justify-start'}`}
          >
            <LogOut size={20} className="text-gray-500 group-hover:text-red-500 transition-colors flex-shrink-0" />
            <span className={`text-[14px] font-medium ${textVisibilityClass}`}>Logout</span>
          </button>
        </div>
      </div>
    );
  };

  // ─── Main render ──────────────────────────────────────────────────────────────
  return (
    <>
      {/* Desktop Sidebar – permanently visible on 800px+ */}
      <div className="hidden 800px:flex w-[80px] 800px:w-[260px] h-[94vh] bg-white/90 backdrop-blur-md shadow-xl rounded-r-2xl sticky top-0 left-0 z-10 flex-col border-r border-gray-100/50 transition-all duration-300">
        <SidebarInnerContent isMobileView={false} />
      </div>

      {/* Mobile Floating Menu Button & Sheet (bottom‑right) */}
      {mounted && createPortal(
        <div className="800px:hidden fixed bottom-4 right-4 z-50">
          <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
            <SheetTrigger asChild>
              <button className="flex items-center justify-center w-10 h-10 bg-blue-600 text-white rounded-full shadow-lg hover:bg-blue-700 transition-all hover:scale-105 active:scale-95 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2">
                <Menu size={18} />
              </button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[300px] p-0 flex flex-col bg-white border-r-0">
              <SheetTitle className="sr-only">Profile Menu</SheetTitle>
              <SidebarInnerContent isMobileView={true} />
            </SheetContent>
          </Sheet>
        </div>,
        document.body
      )}
    </>
  );
};

export default ProfileSideBar;