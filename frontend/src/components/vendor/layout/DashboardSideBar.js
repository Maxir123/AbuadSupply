import React, { useState, useEffect } from "react";
import {
  Gift,
  Package,
  ShoppingBag,
  BarChart2,
  LayoutDashboard,
  Gavel,
  BadgeCheck,
  Landmark,
  Banknote,
  Settings,
  MessageSquare,
  Undo2,
  LogOut,
  TrendingUp,
  PlusCircle,
  Plus,
  Crown,
  Lock,
  Clock,
  XCircle,
  ChevronDown,
  Zap
} from "lucide-react";
import Link from "next/link";
import { useDispatch, useSelector } from "react-redux";
import { logoutVendor } from "@/redux/slices/vendorSlice";
import { useRouter } from "next/router";
import { toast } from "react-toastify";
import Image from "next/image";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

// ─── Nav config ──────────────────────────────────────────────
const NAV_GROUPS = [
  {
    title: "Core",
    items: [
      { id: 1,  href: "/vendor/dashboard",        icon: LayoutDashboard,       label: "Dashboard",      requiresActive: false },
      { id: 9,  href: "/vendor/inbox",            icon: MessageSquare,         label: "Inbox",          requiresActive: false },
      { id: 11, href: "/vendor/analytics",        icon: BarChart2,             label: "Analytics",      requiresActive: true  },
    ]
  },
  {
    title: "Products & Sales",
    items: [
      { id: 3,  href: "/vendor/products",         icon: Package,               label: "Products",       requiresActive: true  },
      { id: 4,  href: "/vendor/create-product",   icon: Plus,                  label: "Create Product", requiresActive: true  },
      { id: 2,  href: "/vendor/orders",           icon: ShoppingBag,           label: "Orders",         requiresActive: true  },
      { id: 5,  href: "/vendor/sales",            icon: TrendingUp,            label: "Sales",          requiresActive: true  },
      { id: 6,  href: "/vendor/create-flash-sale",icon: PlusCircle,            label: "Create Sale",    requiresActive: true  },
      { id: 10, href: "/vendor/coupons",          icon: Gift,                  label: "Coupons",        requiresActive: true  },
      { id: 16, href: "/vendor/promotions",       icon: Zap,                   label: "Promotions",     requiresActive: true  },
    ]
  },
  {
    title: "Finance & Operations",
    items: [
      { id: 7,  href: "/vendor/withdraw",         icon: Banknote,              label: "Withdraw Money", requiresActive: true  },
      { id: 8,  href: "/vendor/bank-info",        icon: Landmark,              label: "Bank",           requiresActive: false },
      { id: 12, href: "/vendor/returns",          icon: Undo2,                 label: "Returns",        requiresActive: true  },
      { id: 13, href: "/vendor/disputes",         icon: Gavel,                 label: "Disputes",       requiresActive: true  },
    ]
  },
  {
    title: "Account",
    items: [
      { id: 14, href: "/vendor/settings",         icon: Settings,              label: "Settings",       requiresActive: false },
      { id: 15, href: "/vendor/subscription",     icon: Crown,                 label: "Subscription",   requiresActive: false },
    ]
  }
];

const StatusPill = ({ approvalStatus }) => {
  if (approvalStatus === "approved") {
    return (
      <span className="flex items-center gap-1 text-[10px] font-semibold text-green-700 bg-green-100 border border-green-200 px-2 py-0.5 rounded-full mt-1 w-max">
        <BadgeCheck size={10} /> Active Seller
      </span>
    );
  }
  if (approvalStatus === "pending") {
    return (
      <span className="flex items-center gap-1 text-[10px] font-semibold text-yellow-700 bg-yellow-100 border border-yellow-200 px-2 py-0.5 rounded-full mt-1 w-max">
        <Clock size={9} /> Pending Review
      </span>
    );
  }
  if (approvalStatus === "rejected") {
    return (
      <span className="flex items-center gap-1 text-[10px] font-semibold text-red-700 bg-red-100 border border-red-200 px-2 py-0.5 rounded-full mt-1 w-max">
        <XCircle size={9} /> Rejected
      </span>
    );
  }
  return null;
};

const DashboardSideBar = ({ active, isMobile = false }) => {
  const router = useRouter();
  const dispatch = useDispatch();
  const { vendorInfo } = useSelector((state) => state.vendors);

  const approvalStatus = vendorInfo?.status || "pending";
  const isApproved     = approvalStatus === "approved";
  const canSell        = isApproved && !vendorInfo?.isBlocked;

  // Track expanded groups. If mobile, default all to true. On desktop, default to true or active group.
  const [openGroups, setOpenGroups] = useState({});

  useEffect(() => {
    const initialGroups = {};
    NAV_GROUPS.forEach((group, index) => {
      // Open if it's mobile, or if the group contains the active item, or just open the first two groups by default
      const hasActive = group.items.some(item => item.id === active);
      initialGroups[index] = isMobile || hasActive || index < 2;
    });
    setOpenGroups(initialGroups);
  }, [active, isMobile]);

  const toggleGroup = (index) => {
    setOpenGroups(prev => ({ ...prev, [index]: !prev[index] }));
  };

  const handleVendorLogout = async () => {
    try {
      const result = await dispatch(logoutVendor());
      if (result.type === "vendor/logoutVendor/fulfilled") {
        toast.success("You have logged out successfully!");
        router.push("/vendor/login");
      } else {
        toast.error("Failed to log out. Please try again.");
      }
    } catch (error) {
      toast.error("An unexpected error occurred during logout.");
    }
  };

  // Classes for hidden text unless mobile
  const textVisibilityClass = isMobile ? "block" : "hidden 800px:block";
  const sidebarContainerClass = isMobile 
    ? "w-full h-full bg-white flex flex-col" 
    : "hidden 800px:flex w-[80px] 800px:w-[260px] h-[94vh] bg-white/90 backdrop-blur-md shadow-xl rounded-r-2xl sticky top-0 left-0 z-10 flex-col border-r border-gray-100/50 transition-all duration-300";

  return (
    <div className={sidebarContainerClass}>
      {/* ── Vendor profile summary ── */}
      <div className={`p-5 border-b border-gray-100/80 mb-2 ${isMobile ? '' : 'flex justify-center 800px:justify-start'}`}>
        <div className="flex items-center gap-3">
          {vendorInfo?.avatar?.url ? (
            <Image
              src={vendorInfo.avatar.url}
              alt="avatar"
              width={40}
              height={40}
              className="w-10 h-10 rounded-full object-cover border-2 border-gray-200 flex-shrink-0"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-500 to-indigo-500 flex items-center justify-center text-white font-bold text-sm shadow-md flex-shrink-0">
              {vendorInfo?.name?.[0]?.toUpperCase() || "V"}
            </div>
          )}
          <div className={`${textVisibilityClass} min-w-0`}>
            <h3 className="font-semibold text-gray-800 text-sm truncate">
              {vendorInfo?.name || "Vendor"}
            </h3>
            <StatusPill approvalStatus={approvalStatus} />
          </div>
        </div>
      </div>

      {/* ── Nav items ── */}
      <div className="flex-grow overflow-y-auto px-3 py-2 space-y-4 no-scrollbar">
        {NAV_GROUPS.map((group, groupIndex) => (
          <Collapsible
            key={group.title}
            open={openGroups[groupIndex]}
            onOpenChange={() => toggleGroup(groupIndex)}
            className="space-y-1"
          >
            <CollapsibleTrigger className={`flex items-center justify-between w-full px-2 py-2 text-xs font-semibold text-gray-400 uppercase tracking-wider hover:text-gray-600 transition-colors ${!isMobile && 'justify-center 800px:justify-between'}`}>
              <span className={textVisibilityClass}>{group.title}</span>
              <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${textVisibilityClass} ${openGroups[groupIndex] ? 'rotate-180' : ''}`} />
            </CollapsibleTrigger>
            
            <CollapsibleContent className="space-y-1 mt-1">
              {group.items.map((item) => {
                const isActive   = active === item.id;
                const isLocked   = item.requiresActive && !canSell;
                const IconComponent = item.icon;

                if (isLocked) {
                  return (
                    <div
                      key={item.id}
                      title={
                        approvalStatus !== "approved"
                          ? "Available after approval"
                          : "Activate subscription to access"
                      }
                      className={`relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-gray-300 cursor-not-allowed select-none ${!isMobile && 'justify-center 800px:justify-start'}`}
                    >
                      <IconComponent size={20} className="text-gray-300 flex-shrink-0" />
                      <span className={`text-[14px] font-medium ${textVisibilityClass} text-gray-300`}>
                        {item.label}
                      </span>
                      <Lock size={12} className={`ml-auto text-gray-300 ${textVisibilityClass}`} />
                    </div>
                  );
                }

                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    className={`
                      relative flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group
                      ${!isMobile && 'justify-center 800px:justify-start'}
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
        ))}
      </div>

      {/* ── Logout ── */}
      <div className={`p-4 border-t border-gray-100/80 mt-auto ${!isMobile && 'flex justify-center 800px:justify-start'}`}>
        <button
          onClick={handleVendorLogout}
          className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-gray-50 hover:bg-red-50 text-gray-600 hover:text-red-600 transition-all duration-200 group ${!isMobile && 'justify-center 800px:justify-start'}`}
        >
          <LogOut size={20} className="text-gray-500 group-hover:text-red-500 transition-colors flex-shrink-0" />
          <span className={`text-[14px] font-medium ${textVisibilityClass}`}>Logout</span>
        </button>
      </div>
    </div>
  );
};

export default DashboardSideBar;
