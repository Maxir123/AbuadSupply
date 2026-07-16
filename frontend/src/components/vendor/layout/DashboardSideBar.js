import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useDispatch, useSelector } from "react-redux";
import { logoutVendor } from "@/redux/slices/vendorSlice";
import { useRouter } from "next/router";
import { toast } from "react-toastify";
import {
  LayoutDashboard, Package, ShoppingBag, BarChart2, Gift, Crown,
  Banknote, Landmark, Settings, MessageSquare, Undo2, Gavel, LogOut,
  TrendingUp, PlusCircle, Plus, Zap, ChevronDown, ChevronRight,
  Lock, Clock, XCircle, BadgeCheck
} from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

const NAV_GROUPS = [
  {
    title: "Core",
    items: [
      { id: 1, href: "/vendor/dashboard", icon: LayoutDashboard, label: "Dashboard", requiresActive: false },
      { id: 9, href: "/vendor/inbox", icon: MessageSquare, label: "Inbox", requiresActive: false },
      { id: 11, href: "/vendor/analytics", icon: BarChart2, label: "Analytics", requiresActive: true },
    ]
  },
  {
    title: "Products & Sales",
    items: [
      { id: 3, href: "/vendor/products", icon: Package, label: "Products", requiresActive: true },
      { id: 4, href: "/vendor/create-product", icon: Plus, label: "Create Product", requiresActive: true },
      { id: 2, href: "/vendor/orders", icon: ShoppingBag, label: "Orders", requiresActive: true },
      { id: 5, href: "/vendor/sales", icon: TrendingUp, label: "Sales", requiresActive: true },
      { id: 6, href: "/vendor/create-flash-sale", icon: PlusCircle, label: "Create Sale", requiresActive: true },
      { id: 10, href: "/vendor/coupons", icon: Gift, label: "Coupons", requiresActive: true },
      { id: 16, href: "/vendor/promotions", icon: Zap, label: "Promotions", requiresActive: true },
    ]
  },
  {
    title: "Finance",
    items: [
      { id: 7, href: "/vendor/withdraw", icon: Banknote, label: "Withdraw Money", requiresActive: true },
      { id: 8, href: "/vendor/bank-info", icon: Landmark, label: "Bank", requiresActive: false },
      { id: 12, href: "/vendor/returns", icon: Undo2, label: "Returns", requiresActive: true },
      { id: 13, href: "/vendor/disputes", icon: Gavel, label: "Disputes", requiresActive: true },
    ]
  },
  {
    title: "Account",
    items: [
      { id: 14, href: "/vendor/settings", icon: Settings, label: "Settings", requiresActive: false },
      { id: 15, href: "/vendor/subscription", icon: Crown, label: "Subscription", requiresActive: false },
    ]
  }
];

const StatusPill = ({ approvalStatus }) => {
  if (approvalStatus === "approved") {
    return <span className="flex items-center gap-0.5 text-[8px] sm:text-[10px] font-semibold text-green-700 bg-green-100 border border-green-200 px-1.5 sm:px-2.5 py-0.5 rounded-full"><BadgeCheck size={10} className="sm:w-4 sm:h-4" /> Active</span>;
  }
  if (approvalStatus === "pending") {
    return <span className="flex items-center gap-0.5 text-[8px] sm:text-[10px] font-semibold text-yellow-700 bg-yellow-100 border border-yellow-200 px-1.5 sm:px-2.5 py-0.5 rounded-full"><Clock size={9} className="sm:w-3 sm:h-3" /> Pending</span>;
  }
  if (approvalStatus === "rejected") {
    return <span className="flex items-center gap-0.5 text-[8px] sm:text-[10px] font-semibold text-red-700 bg-red-100 border border-red-200 px-1.5 sm:px-2.5 py-0.5 rounded-full"><XCircle size={9} className="sm:w-3 sm:h-3" /> Rejected</span>;
  }
  return null;
};

const DashboardSideBar = ({ active, isMobile = false }) => {
  const router = useRouter();
  const dispatch = useDispatch();
  const { vendorInfo } = useSelector((state) => state.vendors);
  const approvalStatus = vendorInfo?.status || "pending";
  const isApproved = approvalStatus === "approved";
  const canSell = isApproved && !vendorInfo?.isBlocked;
  const [openGroups, setOpenGroups] = useState({});

  useEffect(() => {
    const initialGroups = {};
    NAV_GROUPS.forEach((group, index) => {
      const hasActive = group.items.some(item => item.id === active);
      initialGroups[index] = isMobile || hasActive || index < 2;
    });
    setOpenGroups(initialGroups);
  }, [active, isMobile]);

  const toggleGroup = (index) => setOpenGroups(prev => ({ ...prev, [index]: !prev[index] }));

  const handleVendorLogout = async () => {
    try {
      const result = await dispatch(logoutVendor());
      if (result.type === "vendor/logoutVendor/fulfilled") {
        toast.success("Logged out!");
        router.push("/vendor/login");
      } else toast.error("Failed to log out.");
    } catch { toast.error("Unexpected error."); }
  };

  const textVisibilityClass = isMobile ? "block" : "hidden 800px:block";

  // Sidebar container – allow scrolling on both mobile and desktop
  const sidebarClass = isMobile
    ? "w-full h-full bg-white flex flex-col overflow-hidden"
    : "hidden 800px:flex w-[60px] 800px:w-[220px] h-[94vh] bg-white/90 backdrop-blur-md shadow-xl rounded-r-2xl sticky top-0 left-0 z-10 flex-col border-r border-gray-100/50 transition-all duration-300 overflow-hidden";

  return (
    <div className={sidebarClass}>
      {/* ── Profile – fixed top ── */}
      <div className={`p-2 sm:p-4 border-b border-gray-100/80 flex-shrink-0 ${isMobile ? '' : 'flex justify-center 800px:justify-start'}`}>
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Avatar */}
          {vendorInfo?.avatar?.url ? (
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full border border-gray-200 flex-shrink-0 overflow-hidden bg-gray-100">
              <img
                src={vendorInfo.avatar.url}
                alt={vendorInfo?.name || "Vendor"}
                className="w-full h-full object-cover"
                onError={(e) => { e.currentTarget.style.display = 'none'; }}
              />
            </div>
          ) : (
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-gradient-to-tr from-blue-500 to-indigo-500 flex items-center justify-center text-white font-bold text-xs sm:text-sm shadow-md flex-shrink-0">
              {vendorInfo?.name?.[0]?.toUpperCase() || "V"}
            </div>
          )}
          <div className={`${textVisibilityClass} min-w-0`}>
            <h3 className="font-semibold text-gray-800 text-[11px] sm:text-sm truncate">{vendorInfo?.name || "Vendor"}</h3>
            <StatusPill approvalStatus={approvalStatus} />
          </div>
        </div>
      </div>

      {/* ── Navigation – scrollable area ── */}
      <div className="flex-grow overflow-y-auto px-2 sm:px-3 py-1 sm:py-2 space-y-3 sm:space-y-4 no-scrollbar hover:overflow-y-auto">
        {NAV_GROUPS.map((group, groupIndex) => (
          <Collapsible key={group.title} open={openGroups[groupIndex]} onOpenChange={() => toggleGroup(groupIndex)} className="space-y-0.5 sm:space-y-1">
            <CollapsibleTrigger className={`flex items-center justify-between w-full px-1.5 sm:px-2 py-1 sm:py-2 text-[9px] sm:text-xs font-semibold text-gray-400 uppercase tracking-wider hover:text-gray-600 transition-colors ${!isMobile && 'justify-center 800px:justify-between'}`}>
              <span className={textVisibilityClass}>{group.title}</span>
              <ChevronDown className={`w-3 h-3 sm:w-4 sm:h-4 transition-transform duration-200 ${textVisibilityClass} ${openGroups[groupIndex] ? 'rotate-180' : ''}`} />
            </CollapsibleTrigger>
            <CollapsibleContent className="space-y-0.5 sm:space-y-1">
              {group.items.map((item) => {
                const isActive = active === item.id;
                const isLocked = item.requiresActive && !canSell;
                const Icon = item.icon;
                if (isLocked) {
                  return (
                    <div key={item.id} className={`relative flex items-center gap-2 sm:gap-3 px-2 sm:px-3 py-1.5 sm:py-2.5 rounded-lg sm:rounded-xl text-gray-300 cursor-not-allowed select-none ${!isMobile && 'justify-center 800px:justify-start'}`}>
                      <Icon size={16} className="sm:w-5 sm:h-5 text-gray-300 flex-shrink-0" />
                      <span className={`text-[11px] sm:text-[14px] font-medium ${textVisibilityClass} text-gray-300`}>{item.label}</span>
                      <Lock size={10} className="sm:w-3 sm:h-3 ml-auto text-gray-300" />
                    </div>
                  );
                }
                return (
                  <Link key={item.id} href={item.href} className={`relative flex items-center gap-2 sm:gap-3 px-2 sm:px-3 py-1.5 sm:py-2.5 rounded-lg sm:rounded-xl transition-all duration-200 group ${!isMobile && 'justify-center 800px:justify-start'} ${isActive ? "bg-blue-50 text-blue-700 shadow-sm font-semibold" : "text-gray-600 hover:bg-gray-100/80 hover:text-gray-900 font-medium"}`}>
                    {isActive && <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 sm:h-6 bg-blue-600 rounded-r-full" />}
                    <Icon size={16} className={`sm:w-5 sm:h-5 flex-shrink-0 transition-colors ${isActive ? "text-blue-600" : "text-gray-500 group-hover:text-gray-700"}`} />
                    <span className={`text-[11px] sm:text-[14px] tracking-wide ${textVisibilityClass} ${isActive ? "text-blue-700" : "text-gray-600 group-hover:text-gray-900"}`}>{item.label}</span>
                  </Link>
                );
              })}
            </CollapsibleContent>
          </Collapsible>
        ))}
      </div>

      {/* ── Logout – fixed bottom ── */}
      <div className={`p-2 sm:p-4 border-t border-gray-100/80 flex-shrink-0 ${!isMobile && 'flex justify-center 800px:justify-start'}`}>
        <button onClick={handleVendorLogout} className={`w-full flex items-center gap-2 sm:gap-3 px-3 sm:px-4 py-2 sm:py-3 rounded-lg sm:rounded-xl bg-gray-50 hover:bg-red-50 text-gray-600 hover:text-red-600 transition-all duration-200 group ${!isMobile && 'justify-center 800px:justify-start'}`}>
          <LogOut size={16} className="sm:w-5 sm:h-5 text-gray-500 group-hover:text-red-500 transition-colors flex-shrink-0" />
          <span className={`text-[11px] sm:text-[14px] font-medium ${textVisibilityClass}`}>Logout</span>
        </button>
      </div>
    </div>
  );
};

export default DashboardSideBar;